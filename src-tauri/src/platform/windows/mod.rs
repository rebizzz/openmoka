#[cfg(any(target_os = "windows", test))]
pub mod autostart;
#[cfg(target_os = "windows")]
mod ffi;

#[cfg(target_os = "windows")]
use std::sync::{Arc, Mutex};
#[cfg(target_os = "windows")]
use std::time::Duration;
#[cfg(target_os = "windows")]
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

#[cfg(target_os = "windows")]
use crate::state::{AppState, cat_window_dims};

#[cfg(target_os = "windows")]
pub use ffi::{active_window_info, open_external_url};

#[cfg(target_os = "windows")]
pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

#[cfg(target_os = "windows")]
pub fn setup_walk_window(win: &WebviewWindow) {
    let _ = win.set_focusable(false);
    if let Ok(hwnd) = win.hwnd() {
        ffi::make_nonactivating_overlay(hwnd);
    }
}

#[cfg(target_os = "windows")]
pub fn show_walk_overlay(win: &WebviewWindow) {
    // Let Tauri process the Show message first, then reassert the non-activating topmost
    // Win32 styles and wait for WebView2 to resume painting before the timeline starts.
    let _ = win.show();
    let _ = win.is_visible();
    let win = win.clone();
    let (tx, rx) = std::sync::mpsc::channel();
    if win
        .clone()
        .run_on_main_thread(move || {
            let _ = win.set_always_on_top(true);
            if let Ok(hwnd) = win.hwnd() {
                ffi::make_nonactivating_overlay(hwnd);
                ffi::show_without_activating(hwnd);
            }
            let _ = tx.send(());
        })
        .is_ok()
    {
        let _ = rx.recv_timeout(Duration::from_millis(500));
    }
    std::thread::sleep(Duration::from_millis(40));
}

#[cfg(target_os = "windows")]
pub fn expand_cat_overlay(win: &WebviewWindow) {
    let _ = win.set_ignore_cursor_events(false);
    if let Ok(hwnd) = win.hwnd()
        && let Err(err) = ffi::expand_overlay_to_monitor(hwnd)
    {
        eprintln!("[platform/win] expand overlay failed: {err}");
        let _ = win.set_fullscreen(true);
    }
}

#[cfg(target_os = "windows")]
pub fn compact_cat_overlay(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let _ = win.set_fullscreen(false);
    move_cat_corner(win, state);
}

#[cfg(target_os = "windows")]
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
        if let Ok(hwnd) = win.hwnd() {
            let pw = (cw * sf).round() as i32;
            let ph = (ch * sf).round() as i32;
            let x = mon.position().x
                + (mon.size().width as i32 - pw - (mr as f64 * sf).round() as i32).max(0);
            let y = mon.position().y
                + (mon.size().height as i32 - ph - (mb as f64 * sf).round() as i32).max(0);
            ffi::restore_window_rect(hwnd, x, y, pw, ph);
        } else {
            let sw = mon.size().width as f64 / sf;
            let sh = mon.size().height as f64 / sf;
            let sx = mon.position().x as f64 / sf;
            let sy = mon.position().y as f64 / sf;
            let x = sx + (sw - cw - (mr as f64)).max(0.0);
            let y = sy + (sh - ch - (mb as f64)).max(0.0);
            let _ = win.set_position(LogicalPosition::new(x, y));
        }
    }
}

#[cfg(target_os = "windows")]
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

pub fn is_shell_class(class_name: &str) -> bool {
    matches!(
        class_name,
        "Progman"
            | "WorkerW"
            | "Shell_TrayWnd"
            | "Shell_SecondaryTrayWnd"
            | "Windows.UI.Core.CoreWindow"
            | "MultitaskingViewFrame"
    )
}

/// Mirrors Chromium's `ui::IsFullScreenWindowMode` + shell fullscreen notification state:
/// the foreground window must cover its monitor exactly without caption/frame styles, and
/// must not be the shell, a tool window, or one of our own overlays.
pub fn is_win_fullscreen_sample(
    class_name: &str,
    win_rect: (i32, i32, i32, i32),
    mon_rect: (i32, i32, i32, i32),
    has_frame: bool,
    has_ext_frame: bool,
    is_self: bool,
    shell_fullscreen: bool,
) -> bool {
    if is_self || is_shell_class(class_name) {
        return false;
    }
    if shell_fullscreen {
        return true;
    }
    if has_frame || has_ext_frame {
        return false;
    }
    let (wl, wt, wr, wb) = win_rect;
    let (ml, mt, mr, mb) = mon_rect;
    (wl - ml).abs() <= 1 && (wt - mt).abs() <= 1 && (wr - mr).abs() <= 1 && (wb - mb).abs() <= 1
}

#[cfg(target_os = "windows")]
pub fn is_active_window_fullscreen() -> bool {
    let Some(sample) = ffi::foreground_fullscreen_sample() else {
        return false;
    };
    is_win_fullscreen_sample(
        &sample.class_name,
        sample.win_rect,
        sample.mon_rect,
        sample.has_frame,
        sample.has_ext_frame,
        sample.is_self,
        sample.shell_fullscreen,
    )
}

#[cfg(test)]
mod tests {
    use super::is_win_fullscreen_sample;

    #[test]
    fn fullscreen_predicate_handles_multimonitor_shell_self_and_frames() {
        assert!(!is_win_fullscreen_sample(
            "Progman",
            (0, 0, 1920, 1080),
            (0, 0, 1920, 1080),
            false,
            false,
            false,
            false
        ));
        // Maximized browser with caption/frame must not count as fullscreen.
        assert!(!is_win_fullscreen_sample(
            "Chrome_WidgetWin_1",
            (1920, 0, 3840, 1080),
            (1920, 0, 3840, 1080),
            true,
            false,
            false,
            false
        ));
        // Our own overlay is never allowed to hide the cat.
        assert!(!is_win_fullscreen_sample(
            "Chrome_WidgetWin_1",
            (0, 0, 1920, 1080),
            (0, 0, 1920, 1080),
            false,
            false,
            true,
            true
        ));
        // Borderless fullscreen video on a secondary monitor.
        assert!(is_win_fullscreen_sample(
            "Chrome_WidgetWin_1",
            (1920, 0, 3840, 1080),
            (1920, 0, 3840, 1080),
            false,
            false,
            false,
            false
        ));
        // Games using platform D3D presentation mode.
        assert!(is_win_fullscreen_sample(
            "UnrealWindow",
            (0, 0, 2560, 1440),
            (0, 0, 2560, 1440),
            false,
            false,
            false,
            true
        ));
        // Tool windows and windowed-edge overlays are excluded.
        assert!(!is_win_fullscreen_sample(
            "mpv",
            (0, 0, 1920, 1080),
            (0, 0, 1920, 1080),
            false,
            true,
            false,
            false
        ));
        // Windows that do not exactly cover the monitor are not fullscreen.
        assert!(!is_win_fullscreen_sample(
            "mpv",
            (0, 0, 1920, 1032),
            (0, 0, 1920, 1080),
            false,
            false,
            false,
            false
        ));
    }
}
