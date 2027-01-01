pub mod autostart;
#[cfg(target_os = "macos")]
mod ffi;

#[cfg(target_os = "macos")]
use std::sync::{Arc, Mutex};
#[cfg(target_os = "macos")]
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

#[cfg(target_os = "macos")]
use crate::state::{AppState, cat_window_dims};

#[cfg(target_os = "macos")]
pub use ffi::{is_accessibility_trusted, is_input_monitoring_trusted};

pub fn is_mac_fullscreen_bounds(
    win_rect: (f64, f64, f64, f64),
    disp_rect: (f64, f64, f64, f64),
    layer: i32,
) -> bool {
    if layer != 0 {
        return false;
    }
    let (wx, wy, ww, wh) = win_rect;
    let (dx, dy, dw, dh) = disp_rect;
    wx <= dx + 1.0 && wy <= dy + 1.0 && ww >= dw - 1.0 && wh >= dh - 1.0
}

#[cfg(target_os = "macos")]
static PREV_FOREGROUND_PID: Mutex<Option<i32>> = Mutex::new(None);

#[cfg(target_os = "macos")]
pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let _ = win.set_focusable(false);
    move_cat_corner(win, state);
}

#[cfg(target_os = "macos")]
pub fn setup_walk_window(win: &WebviewWindow) {
    let _ = win.set_always_on_top(true);
    let _ = win.set_visible_on_all_workspaces(true);
}

#[cfg(target_os = "macos")]
pub fn show_walk_overlay(win: &WebviewWindow) {
    let _ = win.show();
}

#[cfg(target_os = "macos")]
pub fn expand_cat_overlay(win: &WebviewWindow) {
    let _ = win.set_fullscreen(true);
}

#[cfg(target_os = "macos")]
pub fn set_typing_focus(win: &WebviewWindow, on: bool) {
    if on {
        {
            let mut prev = PREV_FOREGROUND_PID
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            if prev.is_none()
                && let Some(pid) = ffi::frontmost_app_pid()
                && pid != std::process::id() as i32
            {
                *prev = Some(pid);
            }
        }
        let _ = win.set_focusable(true);
        let _ = win.set_focus();
    } else {
        let _ = win.set_focusable(false);
        let prev = PREV_FOREGROUND_PID
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .take();
        if let Some(pid) = prev {
            std::thread::spawn(move || {
                let script = format!(
                    "tell application \"System Events\" to set frontmost of (first application process whose unix id is {pid}) to true"
                );
                let _ = crate::util::process::run_cmd_timeout(
                    "osascript",
                    &["-e", script.as_str()],
                    std::time::Duration::from_millis(350),
                );
            });
        }
    }
}

#[cfg(target_os = "macos")]
pub fn prepare_walk_overlay(walk: &WebviewWindow, cat: &WebviewWindow) -> (f64, f64, f64, f64) {
    let mon = cat
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| cat.primary_monitor().ok().flatten())
        .or_else(|| walk.current_monitor().ok().flatten())
        .or_else(|| walk.primary_monitor().ok().flatten());
    if let Some(mon) = mon {
        let sf = mon.scale_factor().max(0.1);
        let x = mon.position().x as f64 / sf;
        let y = mon.position().y as f64 / sf;
        let w = mon.size().width as f64 / sf;
        let h = mon.size().height as f64 / sf;
        let _ = walk.set_position(LogicalPosition::new(x, y));
        let _ = walk.set_size(LogicalSize::new(w, h));
        (x, y, w, h)
    } else {
        (0.0, 0.0, 1920.0, 1080.0)
    }
}

#[cfg(target_os = "macos")]
pub fn active_window_rect() -> Option<(i32, i32, i32, i32)> {
    ffi::frontmost_window_bounds().map(|(x, y, w, h)| {
        (
            x.round() as i32,
            y.round() as i32,
            w.max(1.0).round() as i32,
            h.max(1.0).round() as i32,
        )
    })
}

#[cfg(target_os = "macos")]
pub fn active_window_info() -> Option<(String, String)> {
    ffi::frontmost_window_info()
}

#[cfg(target_os = "macos")]
pub fn move_cat_corner(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let (size_name, mr, mb) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        (
            s.setting_str("size", "medium"),
            s.desktop.cat_margin_right,
            s.desktop.cat_margin_bottom,
        )
    };
    let (cw, ch) = cat_window_dims(&size_name);
    let _ = win.set_size(LogicalSize::new(cw, ch));
    if let Ok(Some(mon)) = win.current_monitor().or_else(|_| win.primary_monitor()) {
        let sf = mon.scale_factor().max(0.1);
        let sw = mon.size().width as f64 / sf;
        let sh = mon.size().height as f64 / sf;
        let sx = mon.position().x as f64 / sf;
        let sy = mon.position().y as f64 / sf;
        let _ = win.set_position(LogicalPosition::new(
            sx + (sw - cw - (mr as f64)).max(0.0),
            sy + (sh - ch - (mb as f64)).max(0.0),
        ));
    }
}

#[cfg(target_os = "macos")]
pub fn persist_cat_position(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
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

#[cfg(target_os = "macos")]
pub fn cat_screen_rect(win: &WebviewWindow) -> (i32, i32, i32, i32) {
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
    (1100, 500, 240, 236)
}

#[cfg(target_os = "macos")]
pub fn is_active_window_fullscreen(cat_win: &WebviewWindow) -> bool {
    let cat_rect = cat_win
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| cat_win.primary_monitor().ok().flatten())
        .map(|mon| {
            let sf = mon.scale_factor().max(0.1);
            (
                mon.position().x as f64 / sf,
                mon.position().y as f64 / sf,
                mon.size().width as f64 / sf,
                mon.size().height as f64 / sf,
            )
        });
    ffi::has_fullscreen_window_at(cat_rect)
}

#[cfg(test)]
mod tests {
    use super::is_mac_fullscreen_bounds;

    #[test]
    fn mac_fullscreen_bounds_checks_layer_and_display_cover() {
        assert!(is_mac_fullscreen_bounds(
            (0.0, 0.0, 1512.0, 982.0),
            (0.0, 0.0, 1512.0, 982.0),
            0
        ));
        assert!(!is_mac_fullscreen_bounds(
            (0.0, 25.0, 1512.0, 957.0),
            (0.0, 0.0, 1512.0, 982.0),
            0
        ));
        assert!(!is_mac_fullscreen_bounds(
            (0.0, 0.0, 1512.0, 982.0),
            (0.0, 0.0, 1512.0, 982.0),
            24
        ));
    }
}
