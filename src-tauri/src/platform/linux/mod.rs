pub mod autostart;
mod geometry;
mod input_region;
mod layer_shell_ffi;
pub mod wayland_drag;
mod wayland_ffi;
mod wayland_toplevel;
pub mod window_query;

use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

use gtk::prelude::*;

use crate::state::{AppState, cat_window_dims};

pub use geometry::{
    LogicalRect, PlacementCapability, anchored_bottom_right_rect, clamp_margins_in_bounds,
    placement_capability,
};
pub(crate) use geometry::{
    monitor_logical_bounds, monitor_logical_origin_and_size, monitor_logical_rect,
    monitor_max_margins,
};
pub use input_region::set_through;
use input_region::{apply_input_region, set_through_raw};
pub use window_query::{active_window_rect, is_active_window_fullscreen};

pub fn is_layer_shell_active() -> bool {
    layer_shell_ffi::is_active()
}

pub(super) fn run_on_gtk_main<F: FnOnce() + Send + 'static>(win: &WebviewWindow, f: F) {
    if gtk::is_initialized_main_thread() {
        f();
    } else if let Err(err) = win.run_on_main_thread(f) {
        eprintln!("[platform/linux] run_on_main_thread failed: {err}");
    }
}

pub fn fix_wayland_dpi() {
    debug_assert!(gtk::is_initialized_main_thread());
    if let Some(screen) = gdk::Screen::default()
        && screen.resolution() <= 0.0
    {
        screen.set_resolution(96.0);
    }
    if let Some(settings) = gtk::Settings::default()
        && settings.gtk_xft_dpi() <= 0
    {
        settings.set_gtk_xft_dpi(96 * 1024);
    }
}

pub(crate) fn apply_layer_margins_sync(win: &WebviewWindow, mr: i32, mb: i32) {
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window() {
            layer_shell_ffi::set_margins(&gw, mr, mb);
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

        wayland_drag::init();
        if layer_shell_ffi::setup_cat_layer(&gw, cw_i, ch_i, mr, mb) {
            return;
        }
    }

    if placement_capability() == PlacementCapability::LimitedWayland {
        eprintln!(
            "[platform/linux] wlr-layer-shell unavailable; falling back to standard window placement"
        );
    }
    let _ = win.set_focusable(false);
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
                layer_shell_ffi::set_margins(&gw, mr, mb);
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

pub fn prepare_walk_overlay(
    walk_win: &WebviewWindow,
    cat_win: &WebviewWindow,
) -> (f64, f64, f64, f64) {
    let cat_rect = monitor_logical_rect(cat_win);
    if is_layer_shell_active() {
        let wc = walk_win.clone();
        let (tx, rx) = std::sync::mpsc::sync_channel(1);
        run_on_gtk_main(walk_win, move || {
            let result = (|| {
                let gw = wc.gtk_window().ok()?;
                let disp = gdk::Display::default()?;
                let mut chosen = None;
                for i in 0..disp.n_monitors() {
                    let Some(mon) = disp.monitor(i) else {
                        continue;
                    };
                    let g = mon.geometry();
                    let geom_matches = cat_rect
                        .map(|r| {
                            (r.x - g.x() as f64).abs() < 2.0
                                && (r.y - g.y() as f64).abs() < 2.0
                                && (r.w - g.width() as f64).abs() < 2.0
                                && (r.h - g.height() as f64).abs() < 2.0
                        })
                        .unwrap_or(i == 0);
                    if geom_matches {
                        chosen = Some(mon);
                        break;
                    }
                }
                let mon = chosen
                    .or_else(|| disp.primary_monitor())
                    .or_else(|| disp.monitor(0))?;
                layer_shell_ffi::set_monitor(&gw, &mon);
                let g = mon.geometry();
                Some(LogicalRect {
                    x: g.x() as f64,
                    y: g.y() as f64,
                    w: g.width() as f64,
                    h: g.height() as f64,
                })
            })();
            let _ = tx.send(result);
        });
        if let Ok(Some(rect)) = rx.recv_timeout(Duration::from_millis(600)) {
            return (rect.x, rect.y, rect.w, rect.h);
        }
    }
    cat_rect
        .map(|r| (r.x, r.y, r.w, r.h))
        .unwrap_or((0.0, 0.0, 1920.0, 1080.0))
}

pub fn show_walk_overlay(win: &WebviewWindow) {
    // `show()` only queues a window message. Wait until Tauri has processed it, then let
    // the compositor map and paint the layer-shell surface before the timeline starts.
    let _ = win.show();
    let deadline = Instant::now() + Duration::from_millis(600);
    while Instant::now() < deadline {
        if win.is_visible().unwrap_or(false) {
            break;
        }
        std::thread::sleep(Duration::from_millis(10));
    }
    std::thread::sleep(Duration::from_millis(40));
}

pub fn setup_walk_window(win: &WebviewWindow) {
    if let Ok(gw) = win.gtk_window() {
        if !layer_shell_ffi::setup_walk_layer(&gw) {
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

pub fn set_keyboard_focusable(win: &WebviewWindow, on: bool) {
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        let _ = wc.set_focusable(on);
        if let Ok(gw) = wc.gtk_window() {
            layer_shell_ffi::set_keyboard_mode(&gw, on);
            if !on {
                gw.set_focus(None::<&gtk::Widget>);
            }
        }
        if on {
            let _ = wc.set_focus();
        }
    });
}

pub fn expand_cat(win: &WebviewWindow) {
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window()
            && layer_shell_ffi::expand_layer(&gw)
        {
            set_through_raw(&wc, false, false);
            return;
        }
        let _ = wc.set_fullscreen(true);
        set_through_raw(&wc, false, false);
    });
}

pub fn compact_cat(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let (mr, mb, cw, ch) = clamp_margins_to_monitor(win, state, true);
    let wc = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = wc.gtk_window()
            && layer_shell_ffi::compact_layer(&gw, cw.round() as i32, ch.round() as i32, mr, mb)
        {
            let _ = wc.set_size(LogicalSize::new(cw, ch));
            return;
        }
        let _ = wc.set_fullscreen(false);
        let _ = wc.set_size(LogicalSize::new(cw, ch));
    });
    if !is_layer_shell_active() {
        move_cat_corner(win, state);
    }
}

static FALLBACK_DRAG_START: std::sync::OnceLock<Mutex<Option<(i32, i32)>>> =
    std::sync::OnceLock::new();

fn fallback_drag_start() -> &'static Mutex<Option<(i32, i32)>> {
    FALLBACK_DRAG_START.get_or_init(|| Mutex::new(None))
}

pub fn drag_delta(win: &WebviewWindow, state: &Arc<Mutex<AppState>>, dx: i32, dy: i32) {
    if !is_layer_shell_active() || wayland_drag::is_dragging_natively() {
        return;
    }
    let (mr, mb) = {
        let mut slot = fallback_drag_start()
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let current = slot.get_or_insert_with(|| {
            let s = state.lock().unwrap_or_else(|e| e.into_inner());
            (s.desktop.cat_margin_right, s.desktop.cat_margin_bottom)
        });
        *current = (current.0.saturating_sub(dx), current.1.saturating_sub(dy));
        *current
    };
    {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.desktop.cat_margin_right = mr;
        s.desktop.cat_margin_bottom = mb;
    }
    let (nr, nb, _, _) = clamp_margins_to_monitor(win, state, false);
    if let Ok(mut slot) = fallback_drag_start().lock()
        && let Some(current) = slot.as_mut()
    {
        *current = (nr, nb);
    }
    apply_layer_margins_sync(win, nr, nb);
}

pub fn start_drag(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    if is_layer_shell_active() {
        let start = {
            let s = state.lock().unwrap_or_else(|e| e.into_inner());
            (s.desktop.cat_margin_right, s.desktop.cat_margin_bottom)
        };
        *fallback_drag_start()
            .lock()
            .unwrap_or_else(|e| e.into_inner()) = Some(start);
        wayland_drag::start_drag(win, state);
        return;
    }
    let _ = win.start_dragging();
}

pub fn stop_drag(win: &WebviewWindow) {
    if is_layer_shell_active() {
        wayland_drag::stop_drag(win);
        *fallback_drag_start()
            .lock()
            .unwrap_or_else(|e| e.into_inner()) = None;
    }
}

pub fn persist_cat_position(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    if is_layer_shell_active() {
        return;
    }
    let Ok(Some(mon)) = win.current_monitor().or_else(|_| win.primary_monitor()) else {
        return;
    };
    let sf = mon.scale_factor().max(0.1);
    let (Ok(pos), Ok(sz)) = (win.outer_position(), win.outer_size()) else {
        return;
    };
    let mon_right = (mon.position().x + mon.size().width as i32) as f64 / sf;
    let mon_bottom = (mon.position().y + mon.size().height as i32) as f64 / sf;
    let win_right = (pos.x + sz.width as i32) as f64 / sf;
    let win_bottom = (pos.y + sz.height as i32) as f64 / sf;
    let mr = (mon_right - win_right).round().max(0.0) as i32;
    let mb = (mon_bottom - win_bottom).round().max(0.0) as i32;
    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
    s.desktop.cat_margin_right = mr;
    s.desktop.cat_margin_bottom = mb;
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
    if is_layer_shell_active()
        && let Some(mon) = monitor_logical_rect(win)
    {
        return anchored_bottom_right_rect(mon, cw, ch, mr, mb);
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
