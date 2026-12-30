use std::fs;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

use gtk::prelude::*;
use x11rb::connection::Connection;

use crate::layer_shell_linux;
use crate::state::cat_window_dims;
use crate::AppState;

/// Tight clickable box around the cat & clock when `through` is enabled on layer-shell:
/// `(x_frac, y_frac, w_frac, h_frac)` relative to window allocation.
const CAT_HITBOX_FRACS: (f64, f64, f64, f64) = (0.10, 0.24, 0.84, 0.74);

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct LogicalRect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlacementCapability {
    LayerShell,
    X11,
    LimitedWayland,
}

pub fn placement_capability() -> PlacementCapability {
    if is_layer_shell_active() {
        PlacementCapability::LayerShell
    } else if std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false)
    {
        PlacementCapability::LimitedWayland
    } else {
        PlacementCapability::X11
    }
}

pub fn is_layer_shell_active() -> bool {
    layer_shell_linux::is_active()
}

fn run_on_gtk_main<F: FnOnce() + Send + 'static>(win: &WebviewWindow, f: F) {
    if gtk::is_initialized_main_thread() {
        f();
    } else if let Err(err) = win.run_on_main_thread(f) {
        eprintln!("[platform_linux] run_on_main_thread failed: {err}");
    }
}

pub fn fix_wayland_dpi() {
    debug_assert!(gtk::is_initialized_main_thread());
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

pub fn monitor_logical_rect(win: &WebviewWindow) -> Option<LogicalRect> {
    if let Ok(Some(mon)) = win.current_monitor().or_else(|_| win.primary_monitor()) {
        let sf = mon.scale_factor().max(0.1);
        return Some(LogicalRect {
            x: mon.position().x as f64 / sf,
            y: mon.position().y as f64 / sf,
            w: mon.size().width as f64 / sf,
            h: mon.size().height as f64 / sf,
        });
    }
    if let Some(mon) =
        gdk::Display::default().and_then(|d| d.primary_monitor().or_else(|| d.monitor(0)))
    {
        let geom = mon.geometry();
        return Some(LogicalRect {
            x: geom.x() as f64,
            y: geom.y() as f64,
            w: geom.width() as f64,
            h: geom.height() as f64,
        });
    }
    None
}

pub(crate) fn monitor_logical_bounds(win: &WebviewWindow) -> Option<(f64, f64)> {
    monitor_logical_rect(win).map(|r| (r.w, r.h))
}

pub(crate) fn monitor_logical_origin_and_size(win: &WebviewWindow) -> Option<(f64, f64, f64, f64)> {
    monitor_logical_rect(win).map(|r| (r.x, r.y, r.w, r.h))
}

pub fn clamp_margins_in_bounds(
    mr: i32,
    mb: i32,
    mon_w: f64,
    mon_h: f64,
    cat_w: f64,
    cat_h: f64,
) -> (i32, i32) {
    let max_mr = (mon_w - cat_w).max(0.0).round() as i32;
    let max_mb = (mon_h - cat_h).max(0.0).round() as i32;
    (mr.clamp(0, max_mr), mb.clamp(0, max_mb))
}

pub fn anchored_bottom_right_rect(
    mon: LogicalRect,
    cat_w: f64,
    cat_h: f64,
    mr: i32,
    mb: i32,
) -> (i32, i32, i32, i32) {
    let cw = cat_w.round() as i32;
    let ch = cat_h.round() as i32;
    let x = (mon.x + mon.w).round() as i32 - cw - mr;
    let y = (mon.y + mon.h).round() as i32 - ch - mb;
    (x, y, cw, ch)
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
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window() {
            layer_shell_linux::set_margins(&gw, mr, mb);
        }
    });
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
    let (cmr, cmb) = match monitor_logical_bounds(win) {
        Some((sw, sh)) => clamp_margins_in_bounds(mr, mb, sw, sh, cw, ch),
        None => (mr.clamp(0, 1200), mb.clamp(0, 650)),
    };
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
    let cw_i = cw.round() as i32;
    let ch_i = ch.round() as i32;

    if let Ok(gw) = win.gtk_window() {
        let state_alloc = state.clone();
        gw.connect_size_allocate(move |w, alloc| {
            let is_through = state_alloc
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .is_through;
            apply_input_region(
                w,
                is_through,
                is_layer_shell_active(),
                alloc.width(),
                alloc.height(),
            );
        });

        if layer_shell_linux::setup_cat_layer(&gw, cw_i, ch_i, mr, mb) {
            crate::wayland_drag::init();
            return;
        }
    }

    if placement_capability() == PlacementCapability::LimitedWayland {
        eprintln!(
            "[platform_linux] wlr-layer-shell unavailable on this Wayland compositor; falling back to standard window placement"
        );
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
        run_on_gtk_main(win, move || {
            if let Ok(gw) = wc.gtk_window() {
                let w = cw.round() as i32;
                let h = ch.round() as i32;
                gw.set_size_request(w, h);
                gw.set_default_size(w, h);
                gw.resize(w, h);
                layer_shell_linux::set_margins(&gw, mr, mb);
                apply_input_region(&gw, is_through, true, w, h);
            }
            let _ = wc.set_size(LogicalSize::new(cw, ch));
        });
        return;
    }
    let _ = win.set_size(LogicalSize::new(cw, ch));
    if let Some(mon) = monitor_logical_rect(win) {
        let (x, y, _, _) = anchored_bottom_right_rect(mon, cw, ch, mr, mb);
        let _ = win.set_position(LogicalPosition::new(x as f64, y as f64));
    }
}

pub fn resize_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

pub fn setup_walk_window(win: &WebviewWindow) {
    if let Ok(gw) = win.gtk_window() {
        if !layer_shell_linux::setup_walk_layer(&gw) {
            let _ = win.set_fullscreen(true);
        }
        gw.connect_map(|w| {
            if let Some(gdk_win) = w.window() {
                let empty = gdk::cairo::Region::create();
                gdk_win.input_shape_combine_region(&empty, 0, 0);
            }
        });
    } else {
        let _ = win.set_fullscreen(true);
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
                let (fx, fy, fw, fh) = CAT_HITBOX_FRACS;
                let x = (w as f64 * fx) as i32;
                let y = (h as f64 * fy) as i32;
                let hw = (w as f64 * fw) as i32;
                let hh = (h as f64 * fh) as i32;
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
    run_on_gtk_main(win, move || {
        if let Ok(gw) = win_c.gtk_window() {
            apply_input_region(&gw, on, keep_cat_hitbox, 0, 0);
            if !keep_cat_hitbox {
                let _ = win_c.set_ignore_cursor_events(on);
            }
        }
    });
}

pub fn set_keyboard_focusable(win: &WebviewWindow, on: bool) {
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window() {
            layer_shell_linux::set_keyboard_mode(&gw, on);
        }
        if on {
            let _ = wc.set_focus();
        }
    });
}

pub fn expand_cat(win: &WebviewWindow) {
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window() {
            if layer_shell_linux::expand_layer(&gw) {
                set_through_raw(&wc, false, false);
                return;
            }
        }
        let _ = wc.set_fullscreen(true);
        set_through_raw(&wc, false, false);
    });
}

pub fn compact_cat(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let (mr, mb, cw, ch) = clamp_margins_to_monitor(win, state, true);
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window() {
            if layer_shell_linux::compact_layer(&gw, cw.round() as i32, ch.round() as i32, mr, mb) {
                let _ = wc.set_size(LogicalSize::new(cw, ch));
                return;
            }
        }
        let _ = wc.set_fullscreen(false);
        let _ = wc.set_size(LogicalSize::new(cw, ch));
    });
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
    apply_layer_margins_sync(win, nr, nb);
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
            w,
            h,
            s.desktop.cat_margin_right,
            s.desktop.cat_margin_bottom,
        )
    };
    if is_layer_shell_active() {
        if let Some(mon) = monitor_logical_rect(win) {
            return anchored_bottom_right_rect(mon, cw, ch, mr, mb);
        }
    }
    let sf = win
        .current_monitor()
        .or_else(|_| win.primary_monitor())
        .ok()
        .flatten()
        .map(|m| m.scale_factor().max(0.1))
        .unwrap_or(1.0);
    if let (Ok(pos), Ok(sz)) = (win.outer_position(), win.outer_size()) {
        return (
            (pos.x as f64 / sf).round() as i32,
            (pos.y as f64 / sf).round() as i32,
            (sz.width as f64 / sf).round() as i32,
            (sz.height as f64 / sf).round() as i32,
        );
    }
    (1100, 500, cw.round() as i32, ch.round() as i32)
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

#[cfg(test)]
mod geometry_tests {
    use super::*;

    #[test]
    fn clamp_margins_respects_monitor_and_cat_bounds() {
        assert_eq!(
            clamp_margins_in_bounds(-50, 9999, 1920.0, 1080.0, 240.0, 236.0),
            (0, 844)
        );
        // Tiny monitor smaller than cat stays clamped at 0 instead of negative.
        assert_eq!(
            clamp_margins_in_bounds(10, 10, 180.0, 180.0, 240.0, 236.0),
            (0, 0)
        );
    }

    #[test]
    fn anchored_rect_accounts_for_secondary_and_negative_monitor_origins() {
        let mon_right = LogicalRect {
            x: 1920.0,
            y: 120.0,
            w: 1280.0,
            h: 720.0,
        };
        assert_eq!(
            anchored_bottom_right_rect(mon_right, 240.0, 236.0, 24, 24),
            (2936, 580, 240, 236)
        );

        let mon_left = LogicalRect {
            x: -1920.0,
            y: 0.0,
            w: 1920.0,
            h: 1080.0,
        };
        assert_eq!(
            anchored_bottom_right_rect(mon_left, 300.0, 295.0, 24, 24),
            (-324, 761, 300, 295)
        );
    }
}
