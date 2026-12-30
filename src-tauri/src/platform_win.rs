#![allow(unsafe_code)]

use std::sync::{Arc, Mutex};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};
use windows::core::PCWSTR;
use windows::Win32::System::Registry::{
    RegCloseKey, RegDeleteValueW, RegOpenKeyExW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
    KEY_WRITE, REG_SZ,
};

use crate::state::cat_window_dims;
use crate::AppState;

pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    move_cat_corner(win, state);
}

pub fn move_cat_corner(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let size_name = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .setting_str("size", "medium");
    let (cw, ch) = cat_window_dims(&size_name);
    let _ = win.set_size(LogicalSize::new(cw, ch));
    if let Ok(Some(mon)) = win.primary_monitor() {
        let sf = mon.scale_factor();
        let sw = mon.size().width as f64 / sf;
        let sh = mon.size().height as f64 / sf;
        let sx = mon.position().x as f64 / sf;
        let sy = mon.position().y as f64 / sf;
        let _ = win.set_position(LogicalPosition::new(
            sx + sw - cw - 24.0,
            sy + sh - ch - 24.0,
        ));
    }
}

pub fn cat_screen_rect(win: &WebviewWindow) -> (i32, i32, i32, i32) {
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
    (1100, 500, 240, 236)
}

pub fn is_active_window_fullscreen() -> bool {
    use windows::Win32::Foundation::RECT;
    use windows::Win32::UI::WindowsAndMessaging::{
        GetClassNameW, GetForegroundWindow, GetSystemMetrics, GetWindowLongW, GetWindowRect,
        GWL_STYLE, SM_CXSCREEN, SM_CYSCREEN, WS_CAPTION, WS_THICKFRAME,
    };
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return false;
        }
        let mut cls = [0u16; 64];
        let clen = GetClassNameW(hwnd, &mut cls);
        let cname = String::from_utf16_lossy(&cls[..clen as usize]);
        if cname == "Progman" || cname == "WorkerW" || cname == "Shell_TrayWnd" {
            return false;
        }
        let style = GetWindowLongW(hwnd, GWL_STYLE) as u32;
        if (style & WS_CAPTION.0) != 0 || (style & WS_THICKFRAME.0) != 0 {
            return false;
        }
        let mut rect = RECT::default();
        if GetWindowRect(hwnd, &mut rect).is_ok() {
            let sw = GetSystemMetrics(SM_CXSCREEN);
            let sh = GetSystemMetrics(SM_CYSCREEN);
            return rect.left <= 0 && rect.top <= 0 && rect.right >= sw && rect.bottom >= sh;
        }
    }
    false
}

pub fn active_window_title() -> Option<(String, String)> {
    use windows::Win32::UI::WindowsAndMessaging::{GetForegroundWindow, GetWindowTextW};
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut buf = [0u16; 512];
        let len = GetWindowTextW(hwnd, &mut buf);
        if len > 0 {
            let title = String::from_utf16_lossy(&buf[..len as usize]).to_lowercase();
            return Some((title.clone(), title));
        }
    }
    None
}

pub fn set_autostart(enable: bool) {
    let subkey: Vec<u16> = "Software\\Microsoft\\Windows\\CurrentVersion\\Run\0"
        .encode_utf16()
        .collect();
    let valname: Vec<u16> = "OpenMoka\0".encode_utf16().collect();
    unsafe {
        let mut hkey = HKEY::default();
        if RegOpenKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(subkey.as_ptr()),
            0,
            KEY_WRITE,
            &mut hkey,
        )
        .is_ok()
        {
            if enable {
                if let Ok(exe) = std::env::current_exe() {
                    let s = format!("\"{}\"", exe.to_string_lossy());
                    let wide: Vec<u16> = s.encode_utf16().chain(std::iter::once(0)).collect();
                    let bytes =
                        std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
                    let _ = RegSetValueExW(hkey, PCWSTR(valname.as_ptr()), 0, REG_SZ, Some(bytes));
                }
            } else {
                let _ = RegDeleteValueW(hkey, PCWSTR(valname.as_ptr()));
            }
            let _ = RegCloseKey(hkey);
        }
    }
}
