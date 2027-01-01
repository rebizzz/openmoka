#![allow(unsafe_code)]

//! Isolated Win32 FFI low-level keyboard/mouse hooks and cursor polling.

use std::sync::OnceLock;
use std::sync::mpsc::Sender;
use windows::Win32::Foundation::{LPARAM, LRESULT, POINT, WPARAM};
use windows::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
use windows::Win32::UI::WindowsAndMessaging::{
    CallNextHookEx, DispatchMessageW, GetCursorPos, GetMessageW, HHOOK, KBDLLHOOKSTRUCT,
    LLKHF_INJECTED, LLMHF_INJECTED, MSG, MSLLHOOKSTRUCT, SetWindowsHookExW, TranslateMessage,
    UnhookWindowsHookEx, WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_KEYUP, WM_LBUTTONDOWN,
    WM_MBUTTONDOWN, WM_MOUSEWHEEL, WM_RBUTTONDOWN, WM_SYSKEYDOWN, WM_SYSKEYUP,
};

use super::windows::WinInputEvent;

static WIN_TX: OnceLock<Sender<WinInputEvent>> = OnceLock::new();

struct OwnedHook(HHOOK);

impl Drop for OwnedHook {
    fn drop(&mut self) {
        if !self.0.is_invalid() {
            // SAFETY: Hook handle was obtained cleanly from `SetWindowsHookExW`.
            unsafe {
                let _ = UnhookWindowsHookEx(self.0);
            }
        }
    }
}

pub fn set_sender(tx: Sender<WinInputEvent>) {
    let _ = WIN_TX.set(tx);
}

pub fn run_hook_loop() {
    loop {
        // SAFETY: Installs global WH_*_LL hooks on dedicated message-loop thread with RAII unhook.
        unsafe {
            let kh = match SetWindowsHookExW(WH_KEYBOARD_LL, Some(kb_proc), None, 0) {
                Ok(h) => Some(OwnedHook(h)),
                Err(e) => {
                    eprintln!("[input/win] SetWindowsHookExW keyboard failed: {e}");
                    None
                }
            };
            let mh = match SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), None, 0) {
                Ok(h) => Some(OwnedHook(h)),
                Err(e) => {
                    eprintln!("[input/win] SetWindowsHookExW mouse failed: {e}");
                    None
                }
            };
            if kh.is_none() && mh.is_none() {
                std::thread::sleep(std::time::Duration::from_secs(2));
                continue;
            }
            let (_kh, _mh) = (kh, mh);
            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).as_bool() {
                let _ = TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
        std::thread::sleep(std::time::Duration::from_secs(1));
    }
}

pub fn get_cursor_pos() -> Option<(i32, i32)> {
    let mut pt = POINT::default();
    // SAFETY: Valid stack `POINT` passed to `GetCursorPos`.
    unsafe { GetCursorPos(&mut pt).ok().map(|()| (pt.x, pt.y)) }
}

pub fn is_key_down(vk: u32) -> bool {
    // SAFETY: `GetAsyncKeyState` takes a virtual-key code and has no pointer arguments.
    unsafe { (GetAsyncKeyState(vk as i32) as u16 & 0x8000) != 0 }
}

unsafe extern "system" fn kb_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    // SAFETY: The OS guarantees `lparam` points to a valid `KBDLLHOOKSTRUCT` for hook calls.
    unsafe {
        if code >= 0 {
            let msg = wparam.0 as u32;
            let kb = *(lparam.0 as *const KBDLLHOOKSTRUCT);
            let injected = (kb.flags.0 & LLKHF_INJECTED.0) != 0;
            if let Some(tx) = WIN_TX.get() {
                match msg {
                    WM_KEYDOWN | WM_SYSKEYDOWN => {
                        let _ = tx.send(WinInputEvent::KeyDown {
                            vk: kb.vkCode,
                            injected,
                        });
                    }
                    WM_KEYUP | WM_SYSKEYUP => {
                        let _ = tx.send(WinInputEvent::KeyUp {
                            vk: kb.vkCode,
                            injected,
                        });
                    }
                    _ => {}
                }
            }
        }
        CallNextHookEx(None, code, wparam, lparam)
    }
}

unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
    // SAFETY: The OS guarantees `lparam` points to a valid `MSLLHOOKSTRUCT` for hook calls.
    unsafe {
        if code >= 0 {
            let ms = *(lparam.0 as *const MSLLHOOKSTRUCT);
            let injected = (ms.flags & LLMHF_INJECTED) != 0;
            if !injected && let Some(tx) = WIN_TX.get() {
                let ev = match wparam.0 as u32 {
                    WM_LBUTTONDOWN => Some(WinInputEvent::Click(0)),
                    WM_MBUTTONDOWN => Some(WinInputEvent::Click(1)),
                    WM_RBUTTONDOWN => Some(WinInputEvent::Click(2)),
                    WM_MOUSEWHEEL => {
                        let delta = ((ms.mouseData >> 16) as i16) as i32;
                        Some(WinInputEvent::Scroll(if delta > 0 { -1 } else { 1 }))
                    }
                    _ => None,
                };
                if let Some(e) = ev {
                    let _ = tx.send(e);
                }
            }
        }
        CallNextHookEx(None, code, wparam, lparam)
    }
}
