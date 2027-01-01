#![allow(unsafe_code)]

//! Isolated Win32 FFI bindings for Windows placement, registry autostart, URL launch,
//! foreground window inspection, fullscreen checks, and non-activating overlays.

use std::ffi::c_void;
use windows::Win32::Foundation::{CloseHandle, ERROR_FILE_NOT_FOUND, HWND, NO_ERROR, RECT};
use windows::Win32::Graphics::Gdi::{
    GetMonitorInfoW, MONITOR_DEFAULTTONEAREST, MONITORINFO, MonitorFromWindow,
};
use windows::Win32::System::Registry::{
    HKEY, HKEY_CURRENT_USER, KEY_WRITE, REG_OPTION_NON_VOLATILE, REG_SZ, RegCloseKey,
    RegCreateKeyExW, RegDeleteValueW, RegSetValueExW,
};
use windows::Win32::System::Threading::{
    GetCurrentProcessId, OpenProcess, PROCESS_NAME_WIN32, PROCESS_QUERY_LIMITED_INFORMATION,
    QueryFullProcessImageNameW,
};
use windows::Win32::UI::Shell::{
    QUNS_BUSY, QUNS_PRESENTATION_MODE, QUNS_RUNNING_D3D_FULL_SCREEN, SHQueryUserNotificationState,
    ShellExecuteW,
};
use windows::Win32::UI::WindowsAndMessaging::{
    GW_HWNDPREV, GWL_EXSTYLE, GWL_STYLE, GetClassNameW, GetForegroundWindow, GetWindow,
    GetWindowLongPtrW, GetWindowRect, GetWindowTextW, GetWindowThreadProcessId, HWND_TOPMOST,
    SW_SHOWNOACTIVATE, SW_SHOWNORMAL, SWP_NOACTIVATE, SWP_SHOWWINDOW, SetForegroundWindow,
    SetWindowLongPtrW, SetWindowPos, ShowWindow, WS_DLGFRAME, WS_EX_NOACTIVATE, WS_EX_TOOLWINDOW,
    WS_THICKFRAME,
};
use windows::core::{PCWSTR, PWSTR};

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

pub fn set_autostart_registry(cmd: Option<&str>) -> Result<(), String> {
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
            Some(0),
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
        if let Some(cmd) = cmd {
            let wide: Vec<u16> = cmd.encode_utf16().chain(std::iter::once(0)).collect();
            let bytes = std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2);
            let err = RegSetValueExW(
                hkey.0,
                PCWSTR(valname.as_ptr()),
                Some(0),
                REG_SZ,
                Some(bytes),
            );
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
            None,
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

fn wide_string(buf: &[u16]) -> String {
    let end = buf.iter().position(|&c| c == 0).unwrap_or(buf.len());
    String::from_utf16_lossy(&buf[..end])
}

fn process_basename(pid: u32) -> String {
    if pid == 0 {
        return String::new();
    }
    // SAFETY: `OpenProcess` returns an owned handle that is closed before returning.
    unsafe {
        let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
            return String::new();
        };
        let mut buf = [0u16; 1024];
        let mut len = buf.len() as u32;
        let res = QueryFullProcessImageNameW(
            handle,
            PROCESS_NAME_WIN32,
            PWSTR(buf.as_mut_ptr()),
            &mut len,
        );
        let _ = CloseHandle(handle);
        if res.is_err() || len == 0 {
            return String::new();
        }
        let path = wide_string(&buf[..len as usize]);
        path.rsplit(['\\', '/'])
            .next()
            .unwrap_or(&path)
            .to_lowercase()
    }
}

/// Returns `(app_identity, window_title)` for the foreground window.
///
/// `app_identity` combines the executable basename, window class, and process id so guard
/// matching never has to guess the app from a localized window title.
pub fn active_window_info() -> Option<(String, String)> {
    // SAFETY: All buffers are local and Win32 calls validate their own window handles.
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut title_buf = [0u16; 512];
        let title_len = GetWindowTextW(hwnd, &mut title_buf);
        let title = if title_len > 0 {
            wide_string(&title_buf[..title_len as usize]).to_lowercase()
        } else {
            String::new()
        };
        let mut class_buf = [0u16; 128];
        let class_len = GetClassNameW(hwnd, &mut class_buf);
        let class = if class_len > 0 {
            wide_string(&class_buf[..class_len as usize]).to_lowercase()
        } else {
            String::new()
        };
        let mut pid = 0u32;
        let _ = GetWindowThreadProcessId(hwnd, Some(&mut pid));
        let exe = process_basename(pid);
        if title.is_empty() && exe.is_empty() && class.is_empty() {
            return None;
        }
        Some((format!("{exe} {class}"), title))
    }
}

pub struct ForegroundSample {
    pub class_name: String,
    pub win_rect: (i32, i32, i32, i32),
    pub mon_rect: (i32, i32, i32, i32),
    pub has_frame: bool,
    pub has_ext_frame: bool,
    pub is_self: bool,
    pub shell_fullscreen: bool,
}

pub fn foreground_fullscreen_sample() -> Option<ForegroundSample> {
    // SAFETY: Queries foreground window rect, monitor bounds, class name, style, and pid.
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut cls = [0u16; 128];
        let clen = GetClassNameW(hwnd, &mut cls);
        let class_name = if clen > 0 {
            wide_string(&cls[..clen as usize])
        } else {
            String::new()
        };

        let style = GetWindowLongPtrW(hwnd, GWL_STYLE) as u32;
        let ex_style = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32;
        let has_frame = (style & (WS_DLGFRAME.0 | WS_THICKFRAME.0)) != 0;
        let has_ext_frame = (ex_style & WS_EX_TOOLWINDOW.0) != 0;

        let mut pid = 0u32;
        let _ = GetWindowThreadProcessId(hwnd, Some(&mut pid));
        let is_self = pid != 0 && pid == GetCurrentProcessId();
        let shell_fullscreen = SHQueryUserNotificationState()
            .map(|state| {
                state == QUNS_RUNNING_D3D_FULL_SCREEN
                    || state == QUNS_PRESENTATION_MODE
                    || state == QUNS_BUSY
            })
            .unwrap_or(false);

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
            has_frame,
            has_ext_frame,
            is_self,
            shell_fullscreen,
        })
    }
}

/// Makes a transparent overlay click-through and non-activating so showing it never steals
/// foreground focus from the user's browser or app.
pub fn make_nonactivating_overlay(raw: *mut c_void) {
    let hwnd = HWND(raw);
    // SAFETY: `raw` is a live top-level window owned by this process.
    unsafe {
        let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32;
        let next = ex | WS_EX_NOACTIVATE.0 | WS_EX_TOOLWINDOW.0;
        SetWindowLongPtrW(hwnd, GWL_EXSTYLE, next as isize);
    }
}

pub fn show_without_activating(raw: *mut c_void) {
    let hwnd = HWND(raw);
    // SAFETY: `raw` is a live top-level window owned by this process.
    unsafe {
        let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
        let _ = SetWindowPos(
            hwnd,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOACTIVATE
                | windows::Win32::UI::WindowsAndMessaging::SWP_NOMOVE
                | windows::Win32::UI::WindowsAndMessaging::SWP_NOSIZE
                | SWP_SHOWWINDOW,
        );
    }
}

fn window_class_name(hwnd: HWND) -> String {
    let mut buf = [0u16; 128];
    // SAFETY: `buf` is a valid buffer for `GetClassNameW`; the window handle is live.
    let len = unsafe { GetClassNameW(hwnd, &mut buf) };
    if len > 0 {
        wide_string(&buf[..len as usize])
    } else {
        String::new()
    }
}

/// True when the taskbar sits above `raw` in the topmost z-order.
pub fn taskbar_is_above(raw: *mut c_void) -> bool {
    let mut current = HWND(raw);
    // SAFETY: `raw` is a live top-level window; `GetWindow` walks the z-order chain.
    unsafe {
        loop {
            let Ok(previous) = GetWindow(current, GW_HWNDPREV) else {
                return false;
            };
            if previous.0.is_null() {
                return false;
            }
            let class = window_class_name(previous);
            if matches!(class.as_str(), "Shell_TrayWnd" | "Shell_SecondaryTrayWnd") {
                return true;
            }
            if previous == current {
                return false;
            }
            current = previous;
        }
    }
}

/// Moves a window back to the front of the topmost band without activating it. The taskbar is
/// topmost too, so it covers the cat whenever Windows raises it.
pub fn raise_topmost(raw: *mut c_void) {
    let hwnd = HWND(raw);
    // SAFETY: `raw` is a live top-level window owned by this process.
    unsafe {
        let _ = SetWindowPos(
            hwnd,
            Some(HWND_TOPMOST),
            0,
            0,
            0,
            0,
            SWP_NOACTIVATE
                | windows::Win32::UI::WindowsAndMessaging::SWP_NOMOVE
                | windows::Win32::UI::WindowsAndMessaging::SWP_NOSIZE,
        );
    }
}

pub fn expand_overlay_to_monitor(raw: *mut c_void) -> Result<(), String> {
    let hwnd = HWND(raw);
    // SAFETY: `raw` is a live top-level window; monitor info comes from the same window.
    unsafe {
        let mut rect = RECT::default();
        GetWindowRect(hwnd, &mut rect).map_err(|e| format!("GetWindowRect failed: {e}"))?;
        let hmon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        if hmon.is_invalid() {
            return Err("no monitor for cat window".into());
        }
        let mut mi = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !GetMonitorInfoW(hmon, &mut mi).as_bool() {
            return Err("GetMonitorInfoW failed".into());
        }
        let m = mi.rcMonitor;
        SetWindowPos(
            hwnd,
            Some(HWND_TOPMOST),
            m.left,
            m.top,
            m.right - m.left,
            m.bottom - m.top,
            SWP_NOACTIVATE,
        )
        .map_err(|e| format!("SetWindowPos expand failed: {e}"))
    }
}

pub fn restore_window_rect(raw: *mut c_void, x: i32, y: i32, w: i32, h: i32) {
    let hwnd = HWND(raw);
    // SAFETY: `raw` is a live top-level window owned by this process.
    unsafe {
        let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), x, y, w, h, SWP_NOACTIVATE);
    }
}

pub fn foreground_hwnd() -> Option<isize> {
    // SAFETY: `GetForegroundWindow` takes no arguments and returns an owned-by-system handle.
    let hwnd = unsafe { GetForegroundWindow() };
    (!hwnd.0.is_null()).then_some(hwnd.0 as isize)
}

pub fn focus_hwnd(raw: isize) {
    if raw == 0 {
        return;
    }
    // SAFETY: The stored handle came from `GetForegroundWindow` while that window was live;
    // `SetForegroundWindow` validates the handle and fails harmlessly if it was destroyed.
    unsafe {
        let _ = SetForegroundWindow(HWND(raw as *mut _));
    }
}

pub fn foreground_window_rect() -> Option<(i32, i32, i32, i32)> {
    // SAFETY: Queries the foreground window rect; buffers are stack-allocated.
    unsafe {
        let hwnd = GetForegroundWindow();
        if hwnd.0.is_null() {
            return None;
        }
        let mut rect = RECT::default();
        GetWindowRect(hwnd, &mut rect).ok()?;
        Some((rect.left, rect.top, rect.right, rect.bottom))
    }
}
