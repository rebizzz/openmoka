#![allow(unsafe_code)]

use std::path::Path;
use std::sync::{Arc, Mutex};
use tauri::{LogicalPosition, LogicalSize, WebviewWindow};
use windows::core::PCWSTR;
use windows::Win32::Foundation::{ERROR_FILE_NOT_FOUND, HWND, NO_ERROR};
use windows::Win32::System::Registry::{
    RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
    KEY_WRITE, REG_OPTION_NON_VOLATILE, REG_SZ,
};
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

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

struct OwnedHkey(HKEY);

impl Drop for OwnedHkey {
    fn drop(&mut self) {
        if !self.0.is_invalid() {
            unsafe {
                let _ = RegCloseKey(self.0);
            }
        }
    }
}

pub fn format_autostart_cmd(exe: &Path) -> Result<String, String> {
    let s = exe.to_string_lossy();
    if s.is_empty() || s.contains(['"', '\0', '\r', '\n']) {
        return Err("Executable path contains invalid characters".into());
    }
    Ok(format!("\"{s}\""))
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    let subkey: Vec<u16> = "Software\\Microsoft\\Windows\\CurrentVersion\\Run\0"
        .encode_utf16()
        .collect();
    let valname: Vec<u16> = "OpenMoka\0".encode_utf16().collect();
    unsafe {
        let mut raw_hkey = HKEY::default();
        let err = RegCreateKeyExW(
            HKEY_CURRENT_USER,
            PCWSTR(subkey.as_ptr()),
            0,
            PCWSTR::null(),
            REG_OPTION_NON_VOLATILE,
            KEY_WRITE,
            None,
            &mut raw_hkey,
            None,
        );
        if err != NO_ERROR {
            return Err(format!("RegCreateKeyExW failed with code {}", err.0));
        }
        let hkey = OwnedHkey(raw_hkey);
        if enable {
            let exe = std::env::current_exe()
                .map_err(|e| format!("Failed resolving executable path: {e}"))?;
            let cmd = format_autostart_cmd(&exe)?;
            let wide: Vec<u16> = cmd.encode_utf16().chain(std::iter::once(0)).collect();
            let bytes = std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
            let err = RegSetValueExW(hkey.0, PCWSTR(valname.as_ptr()), 0, REG_SZ, Some(bytes));
            if err != NO_ERROR {
                return Err(format!("RegSetValueExW failed with code {}", err.0));
            }
        } else {
            let err = RegDeleteValueW(hkey.0, PCWSTR(valname.as_ptr()));
            if err != NO_ERROR && err != ERROR_FILE_NOT_FOUND {
                return Err(format!("RegDeleteValueW failed with code {}", err.0));
            }
        }
    }
    Ok(())
}

pub fn open_external_url(url: &str) -> Result<(), String> {
    let wide_op: Vec<u16> = "open\0".encode_utf16().collect();
    let wide_url: Vec<u16> = url.encode_utf16().chain(std::iter::once(0)).collect();
    let res = unsafe {
        ShellExecuteW(
            HWND::default(),
            PCWSTR(wide_op.as_ptr()),
            PCWSTR(wide_url.as_ptr()),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        )
    };
    if (res.0 as usize) <= 32 {
        return Err(format!("ShellExecuteW failed with code {}", res.0 as usize));
    }
    Ok(())
}

#[cfg(test)]
mod autostart_tests {
    use super::*;

    #[test]
    fn windows_autostart_quotes_path() {
        let cmd =
            format_autostart_cmd(Path::new(r"C:\Program Files\OpenMoka\openmoka.exe")).unwrap();
        assert_eq!(cmd, r#""C:\Program Files\OpenMoka\openmoka.exe""#);
    }

    #[test]
    fn windows_autostart_rejects_embedded_quotes() {
        assert!(format_autostart_cmd(Path::new("bad\"path.exe")).is_err());
    }
}
