#![allow(unsafe_code)]

use std::ffi::c_void;
use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, OnceLock};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::*;
use x11rb::connection::Connection;

use crate::state::cat_window_dims;
use crate::AppState;

const LAYER_OVERLAY: i32 = 3;
const EDGE_LEFT: i32 = 0;
const EDGE_RIGHT: i32 = 1;
const EDGE_TOP: i32 = 2;
const EDGE_BOTTOM: i32 = 3;
const KB_NONE: i32 = 0;
const KB_ON_DEMAND: i32 = 2;

struct LayerShellFns {
    _lib: libloading::Library,
    is_supported: unsafe extern "C" fn() -> i32,
    init_for_window: unsafe extern "C" fn(*mut c_void),
    set_layer: unsafe extern "C" fn(*mut c_void, i32),
    set_anchor: unsafe extern "C" fn(*mut c_void, i32, i32),
    set_margin: unsafe extern "C" fn(*mut c_void, i32, i32),
    set_exclusive_zone: unsafe extern "C" fn(*mut c_void, i32),
    set_keyboard_mode: unsafe extern "C" fn(*mut c_void, i32),
    set_namespace: unsafe extern "C" fn(*mut c_void, *const i8),
}

unsafe impl Send for LayerShellFns {}
unsafe impl Sync for LayerShellFns {}

static LAYER_SHELL: OnceLock<Option<LayerShellFns>> = OnceLock::new();

fn layer_shell() -> Option<&'static LayerShellFns> {
    LAYER_SHELL
        .get_or_init(|| unsafe {
            let wayland = std::env::var("WAYLAND_DISPLAY")
                .map(|v| !v.is_empty())
                .unwrap_or(false);
            if !wayland {
                return None;
            }
            let lib = libloading::Library::new("libgtk-layer-shell.so.0")
                .or_else(|_| libloading::Library::new("libgtk-layer-shell.so"))
                .ok()?;
            let is_supported = *lib
                .get::<unsafe extern "C" fn() -> i32>(b"gtk_layer_is_supported\0")
                .ok()?;
            if is_supported() == 0 {
                return None;
            }
            let init_for_window = *lib.get(b"gtk_layer_init_for_window\0").ok()?;
            let set_layer = *lib.get(b"gtk_layer_set_layer\0").ok()?;
            let set_anchor = *lib.get(b"gtk_layer_set_anchor\0").ok()?;
            let set_margin = *lib.get(b"gtk_layer_set_margin\0").ok()?;
            let set_exclusive_zone = *lib.get(b"gtk_layer_set_exclusive_zone\0").ok()?;
            let set_keyboard_mode = *lib.get(b"gtk_layer_set_keyboard_mode\0").ok()?;
            let set_namespace = *lib.get(b"gtk_layer_set_namespace\0").ok()?;
            Some(LayerShellFns {
                _lib: lib,
                is_supported,
                init_for_window,
                set_layer,
                set_anchor,
                set_margin,
                set_exclusive_zone,
                set_keyboard_mode,
                set_namespace,
            })
        })
        .as_ref()
}

pub fn is_layer_shell_active() -> bool {
    layer_shell().is_some()
}

fn gtk_win_ptr(win: &WebviewWindow) -> Option<*mut c_void> {
    let gw = win.gtk_window().ok()?;
    let w: &gtk::Window = gw.upcast_ref();
    let ptr: *mut gtk::ffi::GtkWindow = w.to_glib_none().0;
    Some(ptr as *mut c_void)
}

pub fn fix_wayland_dpi() {
    if let Some(screen) = gdk::Screen::default() {
        if screen.resolution() <= 0.0 {
            screen.set_resolution(96.0);
        }
    }
    if let Some(settings) = gtk::Settings::default() {
        if settings.gtk_xft_dpi() <= 0 {
            settings.set_gtk_xft_dpi(96 * 1024);
        }
    }
}

pub(crate) fn monitor_logical_bounds(win: &WebviewWindow) -> Option<(f64, f64)> {
    monitor_logical_origin_and_size(win).map(|(_, _, sw, sh)| (sw, sh))
}

pub(crate) fn monitor_logical_origin_and_size(win: &WebviewWindow) -> Option<(f64, f64, f64, f64)> {
    if let Ok(Some(mon)) = win.current_monitor().or_else(|_| win.primary_monitor()) {
        let sf = mon.scale_factor();
        return Some((
            mon.position().x as f64 / sf,
            mon.position().y as f64 / sf,
            mon.size().width as f64 / sf,
            mon.size().height as f64 / sf,
        ));
    }
    if let Some(mon) =
        gdk::Display::default().and_then(|d| d.primary_monitor().or_else(|| d.monitor(0)))
    {
        let geom = mon.geometry();
        return Some((
            geom.x() as f64,
            geom.y() as f64,
            geom.width() as f64,
            geom.height() as f64,
        ));
    }
    None
}

pub(crate) fn monitor_max_margins(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) -> (i32, i32) {
    let (cw, ch) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        cat_window_dims(&s.setting_str("size", "medium"))
    };
    match monitor_logical_bounds(win) {
        Some((sw, sh)) => (
            (sw - cw).max(0.0).round() as i32,
            (sh - ch).max(0.0).round() as i32,
        ),
        None => (1200, 650),
    }
}

pub(crate) fn apply_layer_margins_sync(win: &WebviewWindow, mr: i32, mb: i32) {
    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            unsafe {
                (ls.set_margin)(ptr, EDGE_RIGHT, mr);
                (ls.set_margin)(ptr, EDGE_BOTTOM, mb);
            }
        }
    }
}

fn clamp_margins_to_monitor(
    win: &WebviewWindow,
    state: &Arc<Mutex<AppState>>,
    persist: bool,
) -> (i32, i32, f64, f64) {
    let (cw, ch, mr, mb) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        let (w, h) = cat_window_dims(&s.setting_str("size", "medium"));
        (
            w,
            h,
            s.desktop.cat_margin_right,
            s.desktop.cat_margin_bottom,
        )
    };
    let (max_mr, max_mb) = monitor_max_margins(win, state);
    let cmr = mr.clamp(0, max_mr);
    let cmb = mb.clamp(0, max_mb);
    if cmr != mr || cmb != mb {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.desktop.cat_margin_right = cmr;
        s.desktop.cat_margin_bottom = cmb;
        if persist {
            s.save_store();
        }
    }
    (cmr, cmb, cw, ch)
}

pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    fix_wayland_dpi();
    let (mr, mb, cw, ch) = clamp_margins_to_monitor(win, state, true);

    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            if let Ok(gw) = win.gtk_window() {
                gw.set_size_request(cw as i32, ch as i32);
                gw.set_default_size(cw as i32, ch as i32);
            }
            unsafe {
                let _ = ls.is_supported;
                (ls.init_for_window)(ptr);
                (ls.set_layer)(ptr, LAYER_OVERLAY);
                (ls.set_exclusive_zone)(ptr, -1);
                (ls.set_keyboard_mode)(ptr, KB_NONE);
                let ns = b"openmoka-cat\0";
                (ls.set_namespace)(ptr, ns.as_ptr() as *const i8);
                (ls.set_anchor)(ptr, EDGE_RIGHT, 1);
                (ls.set_anchor)(ptr, EDGE_BOTTOM, 1);
                (ls.set_anchor)(ptr, EDGE_LEFT, 0);
                (ls.set_anchor)(ptr, EDGE_TOP, 0);
                (ls.set_margin)(ptr, EDGE_RIGHT, mr);
                (ls.set_margin)(ptr, EDGE_BOTTOM, mb);
            }
            crate::wayland_drag::init();
            return;
        }
    }

    move_cat_corner(win, state);
    let _ = win.set_size(LogicalSize::new(cw, ch));
}

pub fn move_cat_corner(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let (mr, mb, cw, ch) = clamp_margins_to_monitor(win, state, true);
    let keep_hitbox = is_layer_shell_active();
    let is_through = state.lock().unwrap_or_else(|e| e.into_inner()).is_through;
    if keep_hitbox {
        let wc = win.clone();
        let _ = win.run_on_main_thread(move || {
            if let Some(ls) = layer_shell() {
                if let Some(ptr) = gtk_win_ptr(&wc) {
                    if let Ok(gw) = wc.gtk_window() {
                        let w = cw.round() as i32;
                        let h = ch.round() as i32;
                        gw.set_size_request(w, h);
                        gw.set_default_size(w, h);
                        gw.resize(w, h);
                        apply_input_region(&gw, is_through, true, w, h);
                    }
                    unsafe {
                        (ls.set_margin)(ptr, EDGE_RIGHT, mr);
                        (ls.set_margin)(ptr, EDGE_BOTTOM, mb);
                    }
                }
            }
            let _ = wc.set_size(LogicalSize::new(cw, ch));
        });
        return;
    }
    let _ = win.set_size(LogicalSize::new(cw, ch));
    if let Ok(Some(mon)) = win.primary_monitor() {
        let sf = mon.scale_factor();
        let sw = mon.size().width as f64 / sf;
        let sh = mon.size().height as f64 / sf;
        let sx = mon.position().x as f64 / sf;
        let sy = mon.position().y as f64 / sf;
        let _ = win.set_position(LogicalPosition::new(
            sx + sw - cw - (mr as f64),
            sy + sh - ch - (mb as f64),
        ));
    }
}

pub fn resize_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

pub fn setup_walk_window(win: &WebviewWindow) {
    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            unsafe {
                (ls.init_for_window)(ptr);
                (ls.set_layer)(ptr, LAYER_OVERLAY);
                (ls.set_exclusive_zone)(ptr, -1);
                (ls.set_keyboard_mode)(ptr, KB_NONE);
                let ns = b"openmoka-walk\0";
                (ls.set_namespace)(ptr, ns.as_ptr() as *const i8);
                (ls.set_anchor)(ptr, EDGE_LEFT, 1);
                (ls.set_anchor)(ptr, EDGE_RIGHT, 1);
                (ls.set_anchor)(ptr, EDGE_TOP, 1);
                (ls.set_anchor)(ptr, EDGE_BOTTOM, 1);
            }
        }
    } else {
        let _ = win.set_fullscreen(true);
    }
    if let Ok(gw) = win.gtk_window() {
        gw.connect_map(|w| {
            if let Some(gdk_win) = w.window() {
                let empty = gdk::cairo::Region::create();
                gdk_win.input_shape_combine_region(&empty, 0, 0);
            }
        });
    }
}

pub fn set_through(win: &WebviewWindow, on: bool) {
    set_through_raw(win, on, is_layer_shell_active());
}

fn apply_input_region(
    gw: &gtk::ApplicationWindow,
    on: bool,
    keep_cat_hitbox: bool,
    target_w: i32,
    target_h: i32,
) {
    if let Some(gdk_win) = gw.window() {
        let alloc = gw.allocation();
        let w = if target_w > 0 {
            target_w
        } else {
            alloc.width()
        };
        let h = if target_h > 0 {
            target_h
        } else {
            alloc.height()
        };
        if on {
            if keep_cat_hitbox && w > 40 && h > 40 {
                // On Wayland layer-shell, keep a tight hitbox over the cat+clock so hover
                // can wake natively without relying on X11 query_pointer.
                let x = (w as f64 * 0.10) as i32;
                let y = (h as f64 * 0.24) as i32;
                let hw = (w as f64 * 0.84) as i32;
                let hh = (h as f64 * 0.74) as i32;
                let rect = gdk::cairo::RectangleInt::new(x, y, hw.max(1), hh.max(1));
                let region = gdk::cairo::Region::create_rectangle(&rect);
                gdk_win.input_shape_combine_region(&region, 0, 0);
                return;
            }
            let empty = gdk::cairo::Region::create();
            gdk_win.input_shape_combine_region(&empty, 0, 0);
        } else {
            let rect = gdk::cairo::RectangleInt::new(0, 0, w.max(1), h.max(1));
            let full = gdk::cairo::Region::create_rectangle(&rect);
            gdk_win.input_shape_combine_region(&full, 0, 0);
        }
    }
}

fn set_through_raw(win: &WebviewWindow, on: bool, keep_cat_hitbox: bool) {
    let win_c = win.clone();
    let _ = win.run_on_main_thread(move || {
        if let Ok(gw) = win_c.gtk_window() {
            apply_input_region(&gw, on, keep_cat_hitbox, 0, 0);
            if !keep_cat_hitbox {
                let _ = win_c.set_ignore_cursor_events(on);
            }
        }
    });
}

pub fn set_keyboard_focusable(win: &WebviewWindow, on: bool) {
    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            unsafe {
                (ls.set_keyboard_mode)(ptr, if on { KB_ON_DEMAND } else { KB_NONE });
            }
        }
    }
    if on {
        let _ = win.set_focus();
    }
}

pub fn expand_cat(win: &WebviewWindow) {
    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            if let Ok(gw) = win.gtk_window() {
                gw.set_size_request(-1, -1);
            }
            unsafe {
                (ls.set_anchor)(ptr, EDGE_LEFT, 1);
                (ls.set_anchor)(ptr, EDGE_RIGHT, 1);
                (ls.set_anchor)(ptr, EDGE_TOP, 1);
                (ls.set_anchor)(ptr, EDGE_BOTTOM, 1);
                (ls.set_margin)(ptr, EDGE_RIGHT, 0);
                (ls.set_margin)(ptr, EDGE_BOTTOM, 0);
                (ls.set_keyboard_mode)(ptr, KB_ON_DEMAND);
            }
            set_through_raw(win, false, false);
            return;
        }
    }
    let _ = win.set_fullscreen(true);
    set_through_raw(win, false, false);
}

pub fn compact_cat(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let (mr, mb, cw, ch) = clamp_margins_to_monitor(win, state, true);
    if let Some(ls) = layer_shell() {
        if let Some(ptr) = gtk_win_ptr(win) {
            if let Ok(gw) = win.gtk_window() {
                gw.set_size_request(cw as i32, ch as i32);
                gw.set_default_size(cw as i32, ch as i32);
            }
            unsafe {
                (ls.set_anchor)(ptr, EDGE_LEFT, 0);
                (ls.set_anchor)(ptr, EDGE_TOP, 0);
                (ls.set_anchor)(ptr, EDGE_RIGHT, 1);
                (ls.set_anchor)(ptr, EDGE_BOTTOM, 1);
                (ls.set_margin)(ptr, EDGE_RIGHT, mr);
                (ls.set_margin)(ptr, EDGE_BOTTOM, mb);
                (ls.set_keyboard_mode)(ptr, KB_NONE);
            }
            let _ = win.set_size(LogicalSize::new(cw, ch));
            return;
        }
    }
    let _ = win.set_fullscreen(false);
    let _ = win.set_size(LogicalSize::new(cw, ch));
}

pub fn drag_delta(win: &WebviewWindow, state: &Arc<Mutex<AppState>>, dx: i32, dy: i32) {
    if !is_layer_shell_active() || crate::wayland_drag::is_dragging_natively() {
        return;
    }
    let step_x = dx.clamp(-140, 140);
    let step_y = dy.clamp(-140, 140);
    {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.desktop.cat_margin_right -= step_x;
        s.desktop.cat_margin_bottom -= step_y;
    }
    let (nr, nb, _, _) = clamp_margins_to_monitor(win, state, false);
    let wc = win.clone();
    let _ = win.run_on_main_thread(move || {
        apply_layer_margins_sync(&wc, nr, nb);
    });
}

pub fn start_drag(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    if is_layer_shell_active() {
        crate::wayland_drag::start_drag(win, state);
        return;
    }
    let _ = win.start_dragging();
}

pub fn stop_drag(win: &WebviewWindow) {
    if is_layer_shell_active() {
        crate::wayland_drag::stop_drag(win);
    }
}

pub fn cat_screen_rect(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) -> (i32, i32, i32, i32) {
    let (cw, ch, mr, mb) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        let (w, h) = cat_window_dims(&s.setting_str("size", "medium"));
        (
            w as i32,
            h as i32,
            s.desktop.cat_margin_right,
            s.desktop.cat_margin_bottom,
        )
    };
    if is_layer_shell_active() {
        if let Some((sw, sh)) = monitor_logical_bounds(win) {
            return (
                sw.round() as i32 - cw - mr,
                sh.round() as i32 - ch - mb,
                cw,
                ch,
            );
        }
    }
    let sf = win
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| m.scale_factor())
        .unwrap_or(1.0);
    if let (Ok(pos), Ok(sz)) = (win.outer_position(), win.outer_size()) {
        return (
            (pos.x as f64 / sf).round() as i32,
            (pos.y as f64 / sf).round() as i32,
            (sz.width as f64 / sf).round() as i32,
            (sz.height as f64 / sf).round() as i32,
        );
    }
    (1100, 500, cw, ch)
}

pub fn active_window_rect() -> Option<(i32, i32, i32, i32)> {
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
        if let Ok(out) = std::process::Command::new("hyprctl")
            .args(["activewindow", "-j"])
            .output()
        {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                let at = v.get("at")?.as_array()?;
                let sz = v.get("size")?.as_array()?;
                return Some((
                    at.first()?.as_i64()? as i32,
                    at.get(1)?.as_i64()? as i32,
                    sz.first()?.as_i64()? as i32,
                    sz.get(1)?.as_i64()? as i32,
                ));
            }
        }
    }
    if std::env::var("SWAYSOCK").is_ok() {
        if let Ok(out) = std::process::Command::new("swaymsg")
            .args(["-t", "get_tree"])
            .output()
        {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                if let Some(rect) = sway_focused_rect(&v) {
                    return Some(rect);
                }
            }
        }
    }
    if let Ok(out) = std::process::Command::new("kdotool")
        .args(["getactivewindow", "getwindowgeometry"])
        .output()
    {
        if out.status.success() {
            if let Some(rect) = parse_kdotool_geom(&String::from_utf8_lossy(&out.stdout)) {
                return Some(rect);
            }
        }
    }
    x11_active_window_rect()
}

fn parse_kdotool_geom(text: &str) -> Option<(i32, i32, i32, i32)> {
    let mut x = None;
    let mut y = None;
    let mut w = None;
    let mut h = None;
    for line in text.lines() {
        let line = line.trim();
        if let Some(rest) = line.strip_prefix("Position:") {
            let coords = rest.split_whitespace().next()?;
            let (px, py) = coords.split_once(',')?;
            x = px.parse().ok();
            y = py.parse().ok();
        } else if let Some(rest) = line.strip_prefix("Geometry:") {
            let size = rest.split_whitespace().next()?;
            let (gw, gh) = size.split_once('x')?;
            w = gw.parse().ok();
            h = gh.parse().ok();
        }
    }
    Some((x?, y?, w?, h?))
}

fn x11_active_window_rect() -> Option<(i32, i32, i32, i32)> {
    use x11rb::protocol::xproto::{AtomEnum, ConnectionExt};
    let (conn, screen_num) = x11rb::connect(None).ok()?;
    let root = conn.setup().roots[screen_num].root;
    let act_atom = conn
        .intern_atom(false, b"_NET_ACTIVE_WINDOW")
        .ok()?
        .reply()
        .ok()?
        .atom;
    let prop = conn
        .get_property(false, root, act_atom, AtomEnum::WINDOW, 0, 1)
        .ok()?
        .reply()
        .ok()?;
    let win_id = prop.value32()?.next().filter(|&id| id != 0)?;
    let geom = conn.get_geometry(win_id).ok()?.reply().ok()?;
    let trans = conn
        .translate_coordinates(win_id, root, 0, 0)
        .ok()?
        .reply()
        .ok()?;
    Some((
        trans.dst_x as i32,
        trans.dst_y as i32,
        geom.width as i32,
        geom.height as i32,
    ))
}

fn sway_focused_rect(node: &serde_json::Value) -> Option<(i32, i32, i32, i32)> {
    if node
        .get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        let r = node.get("rect")?;
        return Some((
            r.get("x")?.as_i64()? as i32,
            r.get("y")?.as_i64()? as i32,
            r.get("width")?.as_i64()? as i32,
            r.get("height")?.as_i64()? as i32,
        ));
    }
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if let Some(res) = sway_focused_rect(child) {
                    return Some(res);
                }
            }
        }
    }
    None
}

pub fn is_active_window_fullscreen() -> bool {
    if let Some((_, _, fs)) = crate::wayland_drag::active_toplevel() {
        return fs;
    }
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
        if let Ok(out) = std::process::Command::new("hyprctl")
            .args(["activewindow", "-j"])
            .output()
        {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                return v.get("fullscreen").and_then(|x| x.as_u64()).unwrap_or(0) > 0
                    || v.get("fullscreen")
                        .and_then(|x| x.as_bool())
                        .unwrap_or(false);
            }
        }
    }
    if std::env::var("SWAYSOCK").is_ok() {
        if let Ok(out) = std::process::Command::new("swaymsg")
            .args(["-t", "get_tree"])
            .output()
        {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                return sway_find_focused_fullscreen(&v);
            }
        }
    }
    if std::env::var("NIRI_SOCKET").is_ok() {
        if let Ok(out) = std::process::Command::new("niri")
            .args(["msg", "-j", "focused-window"])
            .output()
        {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                if let Some(fs) = v.get("is_fullscreen").and_then(|x| x.as_bool()) {
                    return fs;
                }
            }
        }
    }
    if let Ok((conn, screen_num)) = x11rb::connect(None) {
        use x11rb::protocol::xproto::ConnectionExt;
        let root = conn.setup().roots[screen_num].root;
        if let (Ok(act_atom), Ok(state_atom), Ok(fs_atom)) = (
            conn.intern_atom(false, b"_NET_ACTIVE_WINDOW"),
            conn.intern_atom(false, b"_NET_WM_STATE"),
            conn.intern_atom(false, b"_NET_WM_STATE_FULLSCREEN"),
        ) {
            if let (Ok(act_r), Ok(st_r), Ok(fs_r)) =
                (act_atom.reply(), state_atom.reply(), fs_atom.reply())
            {
                if let Ok(prop) = conn.get_property(
                    false,
                    root,
                    act_r.atom,
                    x11rb::protocol::xproto::AtomEnum::WINDOW,
                    0,
                    1,
                ) {
                    if let Ok(rep) = prop.reply() {
                        if let Some(win_id) = rep.value32().and_then(|mut it| it.next()) {
                            if win_id != 0 {
                                if let Ok(wp) = conn.get_property(
                                    false,
                                    win_id,
                                    st_r.atom,
                                    x11rb::protocol::xproto::AtomEnum::ATOM,
                                    0,
                                    16,
                                ) {
                                    if let Ok(wrep) = wp.reply() {
                                        if let Some(mut atoms) = wrep.value32() {
                                            return atoms.any(|a| a == fs_r.atom);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    false
}

fn sway_find_focused_fullscreen(node: &serde_json::Value) -> bool {
    if node
        .get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        return node
            .get("fullscreen_mode")
            .and_then(|v| v.as_u64())
            .unwrap_or(0)
            > 0;
    }
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if sway_find_focused_fullscreen(child) {
                    return true;
                }
            }
        }
    }
    false
}

fn resolve_xdg_config_dir() -> Result<PathBuf, String> {
    if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
        if !xdg.is_empty() {
            return Ok(PathBuf::from(xdg));
        }
    }
    if let Some(home) = std::env::var_os("HOME") {
        if !home.is_empty() {
            return Ok(PathBuf::from(home).join(".config"));
        }
    }
    dirs::config_dir().ok_or_else(|| "Unable to determine XDG config directory".to_string())
}

fn escape_desktop_exec_arg(arg: &str) -> Result<String, String> {
    if arg.is_empty() || arg.bytes().any(|b| b == 0 || b == b'\n' || b == b'\r') {
        return Err("Executable path contains invalid control characters".into());
    }
    let mut out = String::with_capacity(arg.len() + 4);
    out.push('"');
    for ch in arg.chars() {
        match ch {
            '\\' | '"' | '`' | '$' => {
                out.push('\\');
                out.push(ch);
            }
            '%' => out.push_str("%%"),
            _ => out.push(ch),
        }
    }
    out.push('"');
    Ok(out)
}

pub fn format_desktop_entry(exe: &str) -> Result<String, String> {
    let quoted_exec = escape_desktop_exec_arg(exe)?;
    Ok(format!(
        "[Desktop Entry]\nType=Application\nName=OpenMoka\nExec={quoted_exec}\nTerminal=false\nX-GNOME-Autostart-enabled=true\n"
    ))
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    let dir = resolve_xdg_config_dir()?.join("autostart");
    let file = dir.join("openmoka.desktop");
    if enable {
        fs::create_dir_all(&dir).map_err(|e| format!("Failed creating autostart dir: {e}"))?;
        let exe = std::env::current_exe()
            .map_err(|e| format!("Failed resolving executable path: {e}"))?;
        let desktop = format_desktop_entry(&exe.to_string_lossy())?;
        let tmp = dir.join(format!(".openmoka.desktop.tmp.{}", std::process::id()));
        {
            use std::io::Write;
            let mut f = fs::File::create(&tmp)
                .map_err(|e| format!("Failed creating temp desktop file: {e}"))?;
            f.write_all(desktop.as_bytes())
                .and_then(|_| f.sync_all())
                .map_err(|e| format!("Failed writing desktop entry: {e}"))?;
        }
        fs::rename(&tmp, &file).map_err(|e| {
            let _ = fs::remove_file(&tmp);
            format!("Failed replacing autostart file: {e}")
        })?;
        Ok(())
    } else {
        match fs::remove_file(&file) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("Failed removing autostart file: {e}")),
        }
    }
}

#[cfg(test)]
mod autostart_tests {
    use super::*;

    #[test]
    fn desktop_entry_quotes_spaces_and_escapes_percent() {
        let entry = format_desktop_entry("/opt/My Apps/100% openmoka").unwrap();
        assert!(entry.contains("Exec=\"/opt/My Apps/100%% openmoka\"\n"));
    }

    #[test]
    fn desktop_entry_rejects_newlines() {
        assert!(format_desktop_entry("/usr/bin/openmoka\nBad=true").is_err());
    }
}
