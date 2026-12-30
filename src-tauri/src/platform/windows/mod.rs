pub mod autostart;
mod ffi;

use std::sync::{Arc, Mutex};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};

use crate::state::{cat_window_dims, AppState};

pub use ffi::{active_window_title, open_external_url};

pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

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

pub fn is_win_fullscreen_sample(
    class_name: &str,
    win_rect: (i32, i32, i32, i32),
    mon_rect: (i32, i32, i32, i32),
    has_caption_or_frame: bool,
    zoomed: bool,
) -> bool {
    if matches!(
        class_name,
        "Progman"
            | "WorkerW"
            | "Shell_TrayWnd"
            | "Shell_SecondaryTrayWnd"
            | "Windows.UI.Core.CoreWindow"
    ) {
        return false;
    }
    if zoomed && has_caption_or_frame {
        return false;
    }
    if has_caption_or_frame {
        return false;
    }
    let (wl, wt, wr, wb) = win_rect;
    let (ml, mt, mr, mb) = mon_rect;
    wl <= ml && wt <= mt && wr >= mr && wb >= mb
}

pub fn is_active_window_fullscreen() -> bool {
    let Some(sample) = ffi::foreground_fullscreen_sample() else {
        return false;
    };
    is_win_fullscreen_sample(
        &sample.class_name,
        sample.win_rect,
        sample.mon_rect,
        sample.has_caption_or_frame,
        sample.zoomed,
    )
}

#[cfg(test)]
mod tests {
    use super::ffi::format_autostart_cmd;
    use super::is_win_fullscreen_sample;
    use std::path::Path;

    #[test]
    fn windows_autostart_formats_and_validates() {
        let cmd =
            format_autostart_cmd(Path::new(r"C:\Program Files\OpenMoka\openmoka.exe")).unwrap();
        assert_eq!(cmd, r#""C:\Program Files\OpenMoka\openmoka.exe""#);
        assert!(format_autostart_cmd(Path::new("bad\"path.exe")).is_err());
    }

    #[test]
    fn fullscreen_predicate_handles_multimonitor_and_shell() {
        assert!(!is_win_fullscreen_sample(
            "Progman",
            (0, 0, 1920, 1080),
            (0, 0, 1920, 1080),
            false,
            false
        ));
        assert!(!is_win_fullscreen_sample(
            "Chrome_WidgetWin_1",
            (1920, 0, 3840, 1080),
            (1920, 0, 3840, 1080),
            true,
            true
        ));
        assert!(is_win_fullscreen_sample(
            "mpv",
            (1920, 0, 3840, 1080),
            (1920, 0, 3840, 1080),
            false,
            false
        ));
    }
}
