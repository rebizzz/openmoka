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
pub use ffi::is_accessibility_trusted;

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
pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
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
pub fn is_active_window_fullscreen() -> bool {
    ffi::has_fullscreen_window_on_main_display()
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
