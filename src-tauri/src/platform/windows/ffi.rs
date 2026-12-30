#![allow(unsafe_code)]

//! Isolated Win32 FFI bindings for Windows placement, registry autostart, URL launch,
//! foreground window inspection, and per-monitor fullscreen checks.

use std::path::Path;
use windows::core::PCWSTR;
use windows::Win32::Foundation::{ERROR_FILE_NOT_FOUND, HWND, NO_ERROR, RECT};
use windows::Win32::Graphics::Gdi::{
    GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
};
use windows::Win32::System::Registry::{
    RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegSetValueExW, HKEY, HKEY_CURRENT_USER,
    KEY_WRITE, REG_OPTION_NON_VOLATILE, REG_SZ,
};
use windows::Win32::UI::Shell::ShellExecuteW;
use windows::Win32::UI::WindowsAndMessaging::{
    GetClassNameW, GetForegroundWindow, GetWindowLongPtrW, GetWindowRect, GetWindowTextW, IsZoomed,
    GWL_STYLE, SW_SHOWNORMAL, WS_CAPTION, WS_THICKFRAME,
};

struct OwnedHkey(HKEY);

impl Drop for OwnedHkey {
    fn drop(&mut self) {
        if !self.0.is_invalid() {
            // SAFETY: `self.0` was opened cleanly by `RegCreateKeyExW`.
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

pub fn set_autostart_registry(enable: bool) -> Result<(), String> {
    let subkey: Vec<u16> = "Software\\Microsoft\\Windows\\CurrentVersion\\Run\0"
        .encode_utf16()
        .collect();
    let valname: Vec<u16> = "OpenMoka\0".encode_utf16().collect();
    // SAFETY: Valid null-terminated UTF-16 strings passed to Win32 Registry API with RAII close.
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
    // SAFETY: Null-terminated UTF-16 verb and URL passed to `ShellExecuteW`.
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

pub fn active_window_title() -> Option<(String, String)> {
    // SAFETY: Valid local stack UTF-16 buffer passed to `GetWindowTextW`.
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

pub struct ForegroundSample {
    pub class_name: String,
    pub win_rect: (i32, i32, i32, i32),
    pub mon_rect: (i32, i32, i32, i32),
    pub has_caption_or_frame: bool,
    pub zoomed: bool,
}

pub fn foreground_fullscreen_sample() -> Option<ForegroundSample> {
    // SAFETY: Queries foreground window rect, monitor bounds, class name, and style.
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut cls = [0u16; 128];
        let clen = GetClassNameW(hwnd, &mut cls);
        let class_name = if clen > 0 {
            String::from_utf16_lossy(&cls[..clen as usize])
        } else {
            String::new()
        };
        let style = GetWindowLongPtrW(hwnd, GWL_STYLE) as u32;
        let has_caption_or_frame = (style & (WS_CAPTION.0 | WS_THICKFRAME.0)) != 0;
        let zoomed = IsZoomed(hwnd).as_bool();

        let mut rect = RECT::default();
        if GetWindowRect(hwnd, &mut rect).is_err() {
            return None;
        }
        let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        if hmon.is_invalid() {
            return None;
        }
        let mut mi = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !GetMonitorInfoW(hmon, &mut mi).as_bool() {
            return None;
        }
        Some(ForegroundSample {
            class_name,
            win_rect: (rect.left, rect.top, rect.right, rect.bottom),
            mon_rect: (
                mi.rcMonitor.left,
                mi.rcMonitor.top,
                mi.rcMonitor.right,
                mi.rcMonitor.bottom,
            ),
            has_caption_or_frame,
            zoomed,
        })
    }
}
