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
static PREV_FOREGROUND: Mutex<Option<isize>> = Mutex::new(None);

#[cfg(target_os = "windows")]
pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let _ = win.set_focusable(false);
    move_cat_corner(win, state);
}

#[cfg(target_os = "windows")]
pub fn set_cat_visible(win: &WebviewWindow, visible: bool) {
    if visible {
        // Tauri must know the window is visible. If it is shown only through Win32, the next
        // style change (click-through on hover, typing focus) hides it, and `hide()` does nothing.
        let _ = win.show();
        if let Ok(hwnd) = win.hwnd() {
            ffi::show_without_activating(hwnd.0);
        }
    } else {
        let _ = win.hide();
    }
}

#[cfg(target_os = "windows")]
pub fn keep_cat_on_top(win: &WebviewWindow) {
    if let Ok(hwnd) = win.hwnd()
        && ffi::taskbar_is_above(hwnd.0)
    {
        ffi::raise_topmost(hwnd.0);
    }
}

#[cfg(target_os = "windows")]
pub fn set_typing_focus(win: &WebviewWindow, on: bool) {
    if on {
        if let Some(prev) = ffi::foreground_hwnd() {
            let cat_hwnd = win.hwnd().ok().map(|h| h.0 as isize);
            if Some(prev) != cat_hwnd {
                *PREV_FOREGROUND.lock().unwrap_or_else(|e| e.into_inner()) = Some(prev);
            }
        }
        let _ = win.set_focusable(true);
        let _ = win.set_focus();
    } else {
        let _ = win.set_focusable(false);
        let prev = PREV_FOREGROUND
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .take();
        if let Some(hwnd) = prev {
            ffi::focus_hwnd(hwnd);
        }
    }
}

#[cfg(target_os = "windows")]
pub fn prepare_walk_overlay(walk: &WebviewWindow, cat: &WebviewWindow) -> (f64, f64, f64, f64) {
    let mon_opt = cat
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| cat.primary_monitor().ok().flatten())
        .or_else(|| walk.current_monitor().ok().flatten())
        .or_else(|| walk.primary_monitor().ok().flatten());
    if let Some(mon) = mon_opt {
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

type MonitorRectScale = ((i32, i32, i32, i32), f64);

fn foreground_monitor_scale(
    mon_rect: (i32, i32, i32, i32),
    monitors: &[MonitorRectScale],
    fallback: f64,
) -> f64 {
    monitors
        .iter()
        .find(|(rect, _)| *rect == mon_rect)
        .map(|(_, scale)| scale.max(0.1))
        .unwrap_or_else(|| fallback.max(0.1))
}

#[cfg(target_os = "windows")]
pub fn active_window_rect(win: &WebviewWindow) -> Option<(i32, i32, i32, i32)> {
    let sample = ffi::foreground_fullscreen_sample();
    let (l, t, r, b, foreground_mon) = if let Some(sample) = sample {
        (
            sample.win_rect.0,
            sample.win_rect.1,
            sample.win_rect.2,
            sample.win_rect.3,
            Some(sample.mon_rect),
        )
    } else {
        let (l, t, r, b) = ffi::foreground_window_rect()?;
        (l, t, r, b, None)
    };
    let monitors: Vec<MonitorRectScale> = win
        .available_monitors()
        .unwrap_or_default()
        .into_iter()
        .map(|m| {
            let sf = m.scale_factor().max(0.1);
            (
                (
                    m.position().x,
                    m.position().y,
                    m.position().x + m.size().width as i32,
                    m.position().y + m.size().height as i32,
                ),
                sf,
            )
        })
        .collect();
    let fallback_sf = win
        .current_monitor()
        .or_else(|_| win.primary_monitor())
        .ok()
        .flatten()
        .map(|m| m.scale_factor().max(0.1))
        .unwrap_or(1.0);
    let sf = foreground_mon
        .map(|rect| foreground_monitor_scale(rect, &monitors, fallback_sf))
        .unwrap_or(fallback_sf);
    Some((
        (l as f64 / sf).round() as i32,
        (t as f64 / sf).round() as i32,
        ((r - l) as f64 / sf).round() as i32,
        ((b - t) as f64 / sf).round() as i32,
    ))
}

#[cfg(target_os = "windows")]
pub fn setup_walk_window(win: &WebviewWindow) {
    let _ = win.set_focusable(false);
    if let Ok(hwnd) = win.hwnd() {
        ffi::make_nonactivating_overlay(hwnd.0);
    }
}

#[cfg(target_os = "windows")]
pub fn show_walk_overlay(win: &WebviewWindow) {
    // Let Tauri process the Show message first, then reassert the non-activating topmost
    // Win32 styles and wait for WebView2 to resume painting before the timeline starts.
    let _ = win.show();
    let win = win.clone();
    let (tx, rx) = std::sync::mpsc::channel();
    if win
        .clone()
        .run_on_main_thread(move || {
            let _ = win.set_always_on_top(true);
            if let Ok(hwnd) = win.hwnd() {
                ffi::make_nonactivating_overlay(hwnd.0);
                ffi::show_without_activating(hwnd.0);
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
        && let Err(err) = ffi::expand_overlay_to_monitor(hwnd.0)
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
    let saved_monitor = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .desktop
        .cat_monitor
        .clone();
    let monitor = saved_monitor
        .as_deref()
        .and_then(|name| {
            win.available_monitors()
                .ok()?
                .into_iter()
                .find(|monitor| monitor.name().map(String::as_str) == Some(name))
        })
        .or_else(|| win.current_monitor().ok().flatten())
        .or_else(|| win.primary_monitor().ok().flatten());
    if let Some(mon) = monitor {
        let sf = mon.scale_factor().max(0.1);
        if let Ok(hwnd) = win.hwnd() {
            let pw = (cw * sf).round() as i32;
            let ph = (ch * sf).round() as i32;
            let x = mon.position().x
                + (mon.size().width as i32 - pw - (mr as f64 * sf).round() as i32).max(0);
            let y = mon.position().y
                + (mon.size().height as i32 - ph - (mb as f64 * sf).round() as i32).max(0);
            ffi::restore_window_rect(hwnd.0, x, y, pw, ph);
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
    s.desktop.cat_monitor = mon.name().cloned();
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
    if has_frame || has_ext_frame {
        return false;
    }
    let (wl, wt, wr, wb) = win_rect;
    let (ml, mt, mr, mb) = mon_rect;
    let covers_monitor = (wl - ml).abs() <= 1
        && (wt - mt).abs() <= 1
        && (wr - mr).abs() <= 1
        && (wb - mb).abs() <= 1;
    shell_fullscreen || covers_monitor
}

#[cfg(target_os = "windows")]
pub fn is_active_window_fullscreen(cat_win: &WebviewWindow) -> bool {
    let Some(sample) = ffi::foreground_fullscreen_sample() else {
        return false;
    };
    if let Ok(Some(cat_mon)) = cat_win
        .current_monitor()
        .or_else(|_| cat_win.primary_monitor())
    {
        let (ml, mt, mr, mb) = sample.mon_rect;
        let cat_mon_rect = (
            cat_mon.position().x,
            cat_mon.position().y,
            cat_mon.position().x + cat_mon.size().width as i32,
            cat_mon.position().y + cat_mon.size().height as i32,
        );
        if cat_mon_rect != (ml, mt, mr, mb) {
            return false;
        }
    }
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
    use super::{foreground_monitor_scale, is_win_fullscreen_sample};

    #[test]
    fn foreground_scale_uses_the_foreground_windows_monitor() {
        let monitors = [((0, 0, 1920, 1080), 1.0), ((1920, 0, 5760, 2160), 2.0)];
        assert_eq!(
            foreground_monitor_scale((1920, 0, 5760, 2160), &monitors, 1.0),
            2.0
        );
        assert_eq!(
            foreground_monitor_scale((0, 0, 100, 100), &monitors, 1.5),
            1.5
        );
    }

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
