use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use tauri::AppHandle;
#[cfg(not(target_os = "macos"))]
use tauri::Manager;

use crate::state::AppState;
#[cfg(not(target_os = "macos"))]
use crate::state::{self, MenuAction};

static LAST_SCROLL_MS: AtomicU64 = AtomicU64::new(0);
static SCROLL_COUNT: AtomicU64 = AtomicU64::new(0);

pub fn recent_scroll_burst() -> u64 {
    let now = now_ms();
    let last = LAST_SCROLL_MS.load(Ordering::Relaxed);
    if now.saturating_sub(last) > 3500 {
        SCROLL_COUNT.store(0, Ordering::Relaxed);
        return 0;
    }
    SCROLL_COUNT.load(Ordering::Relaxed)
}

pub fn reset_scroll_burst() {
    SCROLL_COUNT.store(0, Ordering::Relaxed);
}

fn now_ms() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

#[cfg(not(target_os = "macos"))]
fn trigger_shortcut(app: &AppHandle, state: &Arc<Mutex<AppState>>, letter: char) {
    let enabled = state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .desktop
        .shortcuts;
    if !enabled {
        return;
    }
    match letter {
        'P' => state::execute_menu_action(app, state, MenuAction::ToggleTimer),
        'N' => {
            let show = state
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .desktop
                .show_cat;
            if show {
                crate::eval_cat(app, "window.PC && PC.quickAdd();");
            } else {
                crate::open_panel(app, state, Some("todo"));
            }
        }
        'D' => crate::eval_cat(app, "window.PC && PC.done();"),
        'S' => state::execute_menu_action(app, state, MenuAction::SkipTimer),
        'R' => state::execute_menu_action(app, state, MenuAction::ResetTimer),
        'C' => state::execute_menu_action(app, state, MenuAction::ToggleShowCat),
        'O' => crate::open_panel(app, state, None),
        _ => {}
    }
}

#[cfg(not(target_os = "macos"))]
fn emit_key(app: &AppHandle, code: &str) {
    let js = format!("window.PC && PC.key('{}');", code);
    crate::eval_cat(app, &js);
}

#[cfg(not(target_os = "macos"))]
fn emit_click(app: &AppHandle, btn: u8) {
    let js = format!("window.PC && PC.click({});", btn);
    crate::eval_cat(app, &js);
}

#[cfg(not(target_os = "macos"))]
fn emit_scroll(app: &AppHandle, dir: i32) {
    let now = now_ms();
    let prev = LAST_SCROLL_MS.swap(now, Ordering::Relaxed);
    if now.saturating_sub(prev) > 3500 {
        SCROLL_COUNT.store(1, Ordering::Relaxed);
    } else {
        SCROLL_COUNT.fetch_add(1, Ordering::Relaxed);
    }
    let js = format!("window.PC && PC.scroll({});", dir);
    crate::eval_cat(app, &js);
}

pub fn is_evdev_active() -> bool {
    #[cfg(target_os = "linux")]
    {
        linux::EVDEV_ACTIVE.load(Ordering::Relaxed)
    }
    #[cfg(not(target_os = "linux"))]
    {
        true
    }
}

pub fn start_monitors(app: AppHandle, state: Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    linux::start(app, state);
    #[cfg(target_os = "windows")]
    win::start(app, state);
    #[cfg(target_os = "macos")]
    mac::start(app, state);
}

#[cfg(target_os = "linux")]
mod linux {
    use super::*;
    use evdev::{EventType, InputEventKind, Key};
    use std::collections::HashSet;
    use std::fs;
    use std::sync::atomic::AtomicBool;
    use x11rb::connection::Connection;
    use x11rb::protocol::record::{self, ConnectionExt as RecordExt};
    use x11rb::protocol::xproto::ConnectionExt as XprotoExt;

    pub static EVDEV_ACTIVE: AtomicBool = AtomicBool::new(false);

    pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
        start_evdev(app.clone(), state.clone());
        start_x11_pointer_and_record(app, state);
    }

    fn evdev_key_to_js(key: Key) -> Option<&'static str> {
        Some(match key {
            Key::KEY_A => "KeyA",
            Key::KEY_B => "KeyB",
            Key::KEY_C => "KeyC",
            Key::KEY_D => "KeyD",
            Key::KEY_E => "KeyE",
            Key::KEY_F => "KeyF",
            Key::KEY_G => "KeyG",
            Key::KEY_H => "KeyH",
            Key::KEY_I => "KeyI",
            Key::KEY_J => "KeyJ",
            Key::KEY_K => "KeyK",
            Key::KEY_L => "KeyL",
            Key::KEY_M => "KeyM",
            Key::KEY_N => "KeyN",
            Key::KEY_O => "KeyO",
            Key::KEY_P => "KeyP",
            Key::KEY_Q => "KeyQ",
            Key::KEY_R => "KeyR",
            Key::KEY_S => "KeyS",
            Key::KEY_T => "KeyT",
            Key::KEY_U => "KeyU",
            Key::KEY_V => "KeyV",
            Key::KEY_W => "KeyW",
            Key::KEY_X => "KeyX",
            Key::KEY_Y => "KeyY",
            Key::KEY_Z => "KeyZ",
            Key::KEY_1 => "Digit1",
            Key::KEY_2 => "Digit2",
            Key::KEY_3 => "Digit3",
            Key::KEY_4 => "Digit4",
            Key::KEY_5 => "Digit5",
            Key::KEY_6 => "Digit6",
            Key::KEY_7 => "Digit7",
            Key::KEY_8 => "Digit8",
            Key::KEY_9 => "Digit9",
            Key::KEY_0 => "Digit0",
            Key::KEY_GRAVE => "Backquote",
            Key::KEY_LEFTBRACE => "BracketLeft",
            Key::KEY_RIGHTBRACE => "BracketRight",
            Key::KEY_BACKSLASH => "Backslash",
            Key::KEY_CAPSLOCK => "CapsLock",
            Key::KEY_LEFTMETA => "MetaLeft",
            Key::KEY_RIGHTMETA => "MetaRight",
            Key::KEY_SPACE => "Space",
            Key::KEY_ENTER => "Enter",
            Key::KEY_KPENTER => "NumpadEnter",
            Key::KEY_BACKSPACE => "Backspace",
            Key::KEY_DELETE => "Delete",
            Key::KEY_TAB => "Tab",
            Key::KEY_ESC => "Escape",
            Key::KEY_LEFTSHIFT => "ShiftLeft",
            Key::KEY_RIGHTSHIFT => "ShiftRight",
            Key::KEY_LEFTCTRL => "ControlLeft",
            Key::KEY_RIGHTCTRL => "ControlRight",
            Key::KEY_LEFTALT => "AltLeft",
            Key::KEY_RIGHTALT => "AltRight",
            Key::KEY_COMMA => "Comma",
            Key::KEY_DOT => "Period",
            Key::KEY_SLASH => "Slash",
            Key::KEY_SEMICOLON => "Semicolon",
            Key::KEY_APOSTROPHE => "Quote",
            Key::KEY_MINUS => "Minus",
            Key::KEY_EQUAL => "Equal",
            Key::KEY_UP => "ArrowUp",
            Key::KEY_DOWN => "ArrowDown",
            Key::KEY_LEFT => "ArrowLeft",
            Key::KEY_RIGHT => "ArrowRight",
            Key::KEY_HOME => "Home",
            Key::KEY_END => "End",
            Key::KEY_PAGEUP => "PageUp",
            Key::KEY_PAGEDOWN => "PageDown",
            Key::KEY_F1 => "F1",
            Key::KEY_F2 => "F2",
            Key::KEY_F3 => "F3",
            Key::KEY_F4 => "F4",
            Key::KEY_F5 => "F5",
            Key::KEY_F6 => "F6",
            Key::KEY_F7 => "F7",
            Key::KEY_F8 => "F8",
            Key::KEY_F9 => "F9",
            Key::KEY_F10 => "F10",
            Key::KEY_F11 => "F11",
            Key::KEY_F12 => "F12",
            _ => return None,
        })
    }

    fn start_evdev(app: AppHandle, state: Arc<Mutex<AppState>>) {
        std::thread::spawn(move || {
            let mut opened: HashSet<String> = HashSet::new();
            let ctrl = Arc::new(AtomicBool::new(false));
            let alt = Arc::new(AtomicBool::new(false));

            loop {
                if let Ok(entries) = fs::read_dir("/dev/input") {
                    for entry in entries.flatten() {
                        let path = entry.path();
                        let name = path.to_string_lossy().to_string();
                        if !name.contains("/event") || opened.contains(&name) {
                            continue;
                        }
                        if let Ok(mut dev) = evdev::Device::open(&path) {
                            let has_keys = dev.supported_events().contains(EventType::KEY);
                            let has_rel = dev.supported_events().contains(EventType::RELATIVE);
                            if !has_keys && !has_rel {
                                continue;
                            }
                            opened.insert(name.clone());
                            EVDEV_ACTIVE.store(true, Ordering::Relaxed);
                            let app_c = app.clone();
                            let state_c = state.clone();
                            let ctrl_c = ctrl.clone();
                            let alt_c = alt.clone();
                            std::thread::spawn(move || {
                                while let Ok(events) = dev.fetch_events() {
                                    for ev in events {
                                        match ev.kind() {
                                            InputEventKind::Key(k) => {
                                                let val = ev.value();
                                                if k == Key::KEY_LEFTCTRL || k == Key::KEY_RIGHTCTRL
                                                {
                                                    ctrl_c.store(val > 0, Ordering::Relaxed);
                                                }
                                                if k == Key::KEY_LEFTALT || k == Key::KEY_RIGHTALT {
                                                    alt_c.store(val > 0, Ordering::Relaxed);
                                                }
                                                if val == 1 {
                                                    if k == Key::BTN_LEFT {
                                                        emit_click(&app_c, 0);
                                                    } else if k == Key::BTN_RIGHT {
                                                        emit_click(&app_c, 2);
                                                    } else if k == Key::BTN_MIDDLE {
                                                        emit_click(&app_c, 1);
                                                    } else if let Some(code) = evdev_key_to_js(k) {
                                                        if ctrl_c.load(Ordering::Relaxed)
                                                            && alt_c.load(Ordering::Relaxed)
                                                        {
                                                            if let Some(ch) = match k {
                                                                Key::KEY_P => Some('P'),
                                                                Key::KEY_N => Some('N'),
                                                                Key::KEY_D => Some('D'),
                                                                Key::KEY_S => Some('S'),
                                                                Key::KEY_R => Some('R'),
                                                                Key::KEY_C => Some('C'),
                                                                Key::KEY_O => Some('O'),
                                                                _ => None,
                                                            } {
                                                                trigger_shortcut(
                                                                    &app_c, &state_c, ch,
                                                                );
                                                                continue;
                                                            }
                                                        }
                                                        emit_key(&app_c, code);
                                                    }
                                                }
                                            }
                                            InputEventKind::RelAxis(
                                                evdev::RelativeAxisType::REL_WHEEL,
                                            ) => {
                                                let dir = if ev.value() > 0 { -1 } else { 1 };
                                                emit_scroll(&app_c, dir);
                                            }
                                            _ => {}
                                        }
                                    }
                                }
                            });
                        }
                    }
                }
                std::thread::sleep(std::time::Duration::from_secs(5));
            }
        });
    }

    fn start_x11_pointer_and_record(app: AppHandle, state: Arc<Mutex<AppState>>) {
        // Pointer tracking thread (~30 Hz) for eye look & click-through hover
        let app_ptr = app.clone();
        let state_ptr = state.clone();
        std::thread::spawn(move || {
            let Ok((conn, screen_num)) = x11rb::connect(None) else {
                return;
            };
            let root = conn.setup().roots[screen_num].root;
            let sw = conn.setup().roots[screen_num].width_in_pixels as f64;
            let sh = conn.setup().roots[screen_num].height_in_pixels as f64;
            let mut last_x = -1i32;
            let mut last_y = -1i32;

            loop {
                std::thread::sleep(std::time::Duration::from_millis(33));
                let show = {
                    let s = state_ptr.lock().unwrap_or_else(|e| e.into_inner());
                    s.desktop.show_cat && !s.cat_hidden_by_fullscreen
                };
                if !show {
                    continue;
                }
                let Ok(cookie) = conn.query_pointer(root) else {
                    continue;
                };
                let Ok(rep) = cookie.reply() else {
                    continue;
                };
                let px = rep.root_x as i32;
                let py = rep.root_y as i32;
                if px == last_x && py == last_y {
                    continue;
                }
                last_x = px;
                last_y = py;

                if let Some(cat_win) = app_ptr.get_webview_window("cat") {
                    let (wx, wy, ww, wh) =
                        crate::platform_linux::cat_screen_rect(&cat_win, &state_ptr);
                    let sf = cat_win
                        .primary_monitor()
                        .ok()
                        .flatten()
                        .map(|m| m.scale_factor())
                        .unwrap_or(1.0);
                    let lx = (px as f64) / sf - (wx as f64);
                    let ly = (py as f64) / sf - (wy as f64);
                    let inside = lx >= 0.0 && ly >= 0.0 && lx <= ww as f64 && ly <= wh as f64;
                    let nx = ((px as f64) / sw.max(1.0)).clamp(0.0, 1.0);
                    let ny = ((py as f64) / sh.max(1.0)).clamp(0.0, 1.0);
                    let js = format!(
                        "window.PC && PC.look({:.1}, {:.1}, {}, {:.3}, {:.3});",
                        lx, ly, inside, nx, ny
                    );
                    let _ = cat_win.eval(&js);
                }
            }
        });

        // XRecord global key/mouse fallback when evdev is unavailable
        std::thread::spawn(move || {
            let Ok((ctrl_conn, _)) = x11rb::connect(None) else {
                return;
            };
            let Ok((data_conn, _)) = x11rb::connect(None) else {
                return;
            };
            let Ok(rc) = ctrl_conn.generate_id() else {
                return;
            };
            let range = record::Range {
                core_requests: record::Range8 { first: 0, last: 0 },
                core_replies: record::Range8 { first: 0, last: 0 },
                ext_requests: record::ExtRange {
                    major: record::Range8 { first: 0, last: 0 },
                    minor: record::Range16 { first: 0, last: 0 },
                },
                ext_replies: record::ExtRange {
                    major: record::Range8 { first: 0, last: 0 },
                    minor: record::Range16 { first: 0, last: 0 },
                },
                delivered_events: record::Range8 { first: 0, last: 0 },
                device_events: record::Range8 {
                    first: 2, // KeyPress
                    last: 5,  // ButtonRelease
                },
                errors: record::Range8 { first: 0, last: 0 },
                client_started: false,
                client_died: false,
            };
            if data_conn
                .record_create_context(rc, 0, &[record::CS::ALL_CLIENTS.into()], &[range])
                .is_err()
            {
                return;
            }
            let _ = data_conn.flush();
            let Ok(mut stream) = data_conn.record_enable_context(rc) else {
                return;
            };

            let mut ctrl_down = false;
            let mut alt_down = false;
            while let Some(Ok(reply)) = stream.next() {
                if EVDEV_ACTIVE.load(Ordering::Relaxed) {
                    continue;
                }
                let data = &reply.data;
                if data.len() < 32 {
                    continue;
                }
                let ev_type = data[0] & 0x7f;
                let detail = data[1];
                match ev_type {
                    2 => {
                        // X11 KeyPress
                        if detail == 37 || detail == 105 {
                            ctrl_down = true;
                        } else if detail == 64 || detail == 108 {
                            alt_down = true;
                        } else {
                            if ctrl_down && alt_down {
                                if let Some(ch) = x11_keycode_shortcut(detail) {
                                    trigger_shortcut(&app, &state, ch);
                                    continue;
                                }
                            }
                            emit_key(&app, x11_keycode_to_js(detail));
                        }
                    }
                    3 => {
                        if detail == 37 || detail == 105 {
                            ctrl_down = false;
                        } else if detail == 64 || detail == 108 {
                            alt_down = false;
                        }
                    }
                    4 => match detail {
                        1 => emit_click(&app, 0),
                        2 => emit_click(&app, 1),
                        3 => emit_click(&app, 2),
                        4 => emit_scroll(&app, -1),
                        5 => emit_scroll(&app, 1),
                        _ => {}
                    },
                    _ => {}
                }
            }
        });
    }

    fn x11_keycode_shortcut(kc: u8) -> Option<char> {
        match kc {
            33 => Some('P'),
            57 => Some('N'),
            40 => Some('D'),
            39 => Some('S'),
            27 => Some('R'),
            54 => Some('C'),
            32 => Some('O'),
            _ => None,
        }
    }

    fn x11_keycode_to_js(kc: u8) -> &'static str {
        evdev_key_to_js(Key::new((kc as u16).saturating_sub(8))).unwrap_or("KeyA")
    }
}

#[cfg(target_os = "windows")]
#[allow(unsafe_code)]
mod win {
    use super::*;
    use std::sync::OnceLock;
    use windows::Win32::Foundation::{LPARAM, LRESULT, POINT, WPARAM};
    use windows::Win32::UI::Input::KeyboardAndMouse::GetAsyncKeyState;
    use windows::Win32::UI::WindowsAndMessaging::{
        CallNextHookEx, DispatchMessageW, GetCursorPos, GetMessageW, GetSystemMetrics,
        SetWindowsHookExW, TranslateMessage, KBDLLHOOKSTRUCT, MSG, MSLLHOOKSTRUCT, SM_CXSCREEN,
        SM_CYSCREEN, WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_LBUTTONDOWN, WM_MBUTTONDOWN,
        WM_MOUSEWHEEL, WM_RBUTTONDOWN, WM_SYSKEYDOWN,
    };

    static WIN_CTX: OnceLock<(AppHandle, Arc<Mutex<AppState>>)> = OnceLock::new();

    pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
        let _ = WIN_CTX.set((app.clone(), state.clone()));

        // Low-level hooks thread
        std::thread::spawn(move || unsafe {
            let _kh = SetWindowsHookExW(WH_KEYBOARD_LL, Some(kb_proc), None, 0);
            let _mh = SetWindowsHookExW(WH_MOUSE_LL, Some(mouse_proc), None, 0);
            let mut msg = MSG::default();
            while GetMessageW(&mut msg, None, 0, 0).as_bool() {
                let _ = TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        });

        // Cursor polling thread (~30 Hz)
        std::thread::spawn(move || unsafe {
            let mut last_x = -1i32;
            let mut last_y = -1i32;
            loop {
                std::thread::sleep(std::time::Duration::from_millis(33));
                let show = {
                    let s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.desktop.show_cat && !s.cat_hidden_by_fullscreen
                };
                if !show {
                    continue;
                }
                let mut pt = POINT::default();
                if GetCursorPos(&mut pt).is_ok() {
                    if pt.x == last_x && pt.y == last_y {
                        continue;
                    }
                    last_x = pt.x;
                    last_y = pt.y;
                    let sw = GetSystemMetrics(SM_CXSCREEN).max(1) as f64;
                    let sh = GetSystemMetrics(SM_CYSCREEN).max(1) as f64;
                    if let Some(cat_win) = app.get_webview_window("cat") {
                        let (wx, wy, ww, wh) = crate::platform_win::cat_screen_rect(&cat_win);
                        let sf = cat_win
                            .primary_monitor()
                            .ok()
                            .flatten()
                            .map(|m| m.scale_factor())
                            .unwrap_or(1.0);
                        let sw_l = sw / sf;
                        let sh_l = sh / sf;
                        let lx = (pt.x as f64) / sf - (wx as f64);
                        let ly = (pt.y as f64) / sf - (wy as f64);
                        let inside = lx >= 0.0 && ly >= 0.0 && lx <= ww as f64 && ly <= wh as f64;
                        let nx = ((pt.x as f64) / sf / sw_l).clamp(0.0, 1.0);
                        let ny = ((pt.y as f64) / sf / sh_l).clamp(0.0, 1.0);
                        let js = format!(
                            "window.PC && PC.look({:.1}, {:.1}, {}, {:.3}, {:.3});",
                            lx, ly, inside, nx, ny
                        );
                        let _ = cat_win.eval(&js);
                    }
                }
            }
        });
    }

    unsafe extern "system" fn kb_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
        let msg = wparam.0 as u32;
        if code >= 0 && (msg == WM_KEYDOWN || msg == WM_SYSKEYDOWN) {
            let kb = *(lparam.0 as *const KBDLLHOOKSTRUCT);
            if let Some((app, state)) = WIN_CTX.get() {
                let ctrl = (GetAsyncKeyState(0x11) as u16 & 0x8000) != 0;
                let alt = (GetAsyncKeyState(0x12) as u16 & 0x8000) != 0;
                if ctrl && alt {
                    let ch = match kb.vkCode {
                        0x50 => Some('P'),
                        0x4E => Some('N'),
                        0x44 => Some('D'),
                        0x53 => Some('S'),
                        0x52 => Some('R'),
                        0x43 => Some('C'),
                        0x4F => Some('O'),
                        _ => None,
                    };
                    if let Some(c) = ch {
                        trigger_shortcut(app, state, c);
                        return CallNextHookEx(None, code, wparam, lparam);
                    }
                }
                let js_code = match kb.vkCode {
                    0x41..=0x5A => {
                        let ch = (kb.vkCode as u8) as char;
                        format!("Key{}", ch)
                    }
                    0x30..=0x39 => format!("Digit{}", (kb.vkCode as u8) as char),
                    0x20 => "Space".into(),
                    0x0D => "Enter".into(),
                    0x08 => "Backspace".into(),
                    0x09 => "Tab".into(),
                    _ => "KeyA".into(),
                };
                emit_key(app, &js_code);
            }
        }
        CallNextHookEx(None, code, wparam, lparam)
    }

    unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
        if code >= 0 {
            if let Some((app, _)) = WIN_CTX.get() {
                match wparam.0 as u32 {
                    WM_LBUTTONDOWN => emit_click(app, 0),
                    WM_MBUTTONDOWN => emit_click(app, 1),
                    WM_RBUTTONDOWN => emit_click(app, 2),
                    WM_MOUSEWHEEL => {
                        let ms = *(lparam.0 as *const MSLLHOOKSTRUCT);
                        let delta = ((ms.mouseData >> 16) as i16) as i32;
                        emit_scroll(app, if delta > 0 { -1 } else { 1 });
                    }
                    _ => {}
                }
            }
        }
        CallNextHookEx(None, code, wparam, lparam)
    }
}

#[cfg(target_os = "macos")]
mod mac {
    use super::*;
    pub fn start(app: AppHandle, _state: Arc<Mutex<AppState>>) {
        // Basic pointer tracking loop on macOS using core-graphics
        std::thread::spawn(move || loop {
            std::thread::sleep(std::time::Duration::from_millis(50));
            let _ = &app;
        });
    }
}
