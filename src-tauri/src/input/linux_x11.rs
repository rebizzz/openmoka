use super::linux_evdev::{
    evdev_key_to_js, evdev_shortcut_char, is_evdev_keyboard_active, pointer_tracker,
};
use super::{emit_click, emit_key, emit_scroll, trigger_shortcut};
use crate::platform::linux as plat_linux;
use crate::state::AppState;
use evdev::Key;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::{AppHandle, Manager};
use x11rb::connection::Connection;
use x11rb::protocol::record::{self, ConnectionExt as RecordExt};
use x11rb::protocol::xproto::ConnectionExt as XprotoExt;
use x11rb::rust_connection::RustConnection;

struct RecordContextGuard<'a> {
    conn: &'a RustConnection,
    rc: u32,
}

impl Drop for RecordContextGuard<'_> {
    fn drop(&mut self) {
        let _ = self.conn.record_disable_context(self.rc);
        let _ = self.conn.record_free_context(self.rc);
        let _ = self.conn.flush();
    }
}

pub fn x11_keysym_to_js(keysym: u32) -> Option<(&'static str, Option<char>)> {
    match keysym {
        0x0061..=0x007a | 0x0041..=0x005a => {
            let lower = if keysym <= 0x005a {
                keysym + 32
            } else {
                keysym
            };
            let (js, sc) = match lower {
                0x0061 => ("KeyA", None),
                0x0062 => ("KeyB", None),
                0x0063 => ("KeyC", Some('C')),
                0x0064 => ("KeyD", Some('D')),
                0x0065 => ("KeyE", None),
                0x0066 => ("KeyF", None),
                0x0067 => ("KeyG", None),
                0x0068 => ("KeyH", None),
                0x0069 => ("KeyI", None),
                0x006a => ("KeyJ", None),
                0x006b => ("KeyK", None),
                0x006c => ("KeyL", None),
                0x006d => ("KeyM", None),
                0x006e => ("KeyN", Some('N')),
                0x006f => ("KeyO", Some('O')),
                0x0070 => ("KeyP", Some('P')),
                0x0071 => ("KeyQ", None),
                0x0072 => ("KeyR", Some('R')),
                0x0073 => ("KeyS", Some('S')),
                0x0074 => ("KeyT", None),
                0x0075 => ("KeyU", None),
                0x0076 => ("KeyV", None),
                0x0077 => ("KeyW", None),
                0x0078 => ("KeyX", None),
                0x0079 => ("KeyY", None),
                0x007a => ("KeyZ", None),
                _ => return None,
            };
            Some((js, sc))
        }
        0x0030 => Some(("Digit0", None)),
        0x0031 => Some(("Digit1", None)),
        0x0032 => Some(("Digit2", None)),
        0x0033 => Some(("Digit3", None)),
        0x0034 => Some(("Digit4", None)),
        0x0035 => Some(("Digit5", None)),
        0x0036 => Some(("Digit6", None)),
        0x0037 => Some(("Digit7", None)),
        0x0038 => Some(("Digit8", None)),
        0x0039 => Some(("Digit9", None)),
        0x0020 => Some(("Space", None)),
        0xff08 => Some(("Backspace", None)),
        0xff09 => Some(("Tab", None)),
        0xff0d => Some(("Enter", None)),
        0xff1b => Some(("Escape", None)),
        0xffff => Some(("Delete", None)),
        0xffe1 => Some(("ShiftLeft", None)),
        0xffe2 => Some(("ShiftRight", None)),
        0xffe3 => Some(("ControlLeft", None)),
        0xffe4 => Some(("ControlRight", None)),
        0xffe5 => Some(("CapsLock", None)),
        0xffe9 => Some(("AltLeft", None)),
        0xffea => Some(("AltRight", None)),
        0xffeb => Some(("MetaLeft", None)),
        0xffec => Some(("MetaRight", None)),
        0xff50 => Some(("Home", None)),
        0xff51 => Some(("ArrowLeft", None)),
        0xff52 => Some(("ArrowUp", None)),
        0xff53 => Some(("ArrowRight", None)),
        0xff54 => Some(("ArrowDown", None)),
        0xff55 => Some(("PageUp", None)),
        0xff56 => Some(("PageDown", None)),
        0xff57 => Some(("End", None)),
        0xffbe => Some(("F1", None)),
        0xffbf => Some(("F2", None)),
        0xffc0 => Some(("F3", None)),
        0xffc1 => Some(("F4", None)),
        0xffc2 => Some(("F5", None)),
        0xffc3 => Some(("F6", None)),
        0xffc4 => Some(("F7", None)),
        0xffc5 => Some(("F8", None)),
        0xffc6 => Some(("F9", None)),
        0xffc7 => Some(("F10", None)),
        0xffc8 => Some(("F11", None)),
        0xffc9 => Some(("F12", None)),
        0x002c => Some(("Comma", None)),
        0x002e => Some(("Period", None)),
        0x002f => Some(("Slash", None)),
        0x003b => Some(("Semicolon", None)),
        0x0027 => Some(("Quote", None)),
        0x005b => Some(("BracketLeft", None)),
        0x005d => Some(("BracketRight", None)),
        0x005c => Some(("Backslash", None)),
        0x002d => Some(("Minus", None)),
        0x003d => Some(("Equal", None)),
        0x0060 => Some(("Backquote", None)),
        _ => None,
    }
}

fn build_x11_keymap(conn: &RustConnection) -> HashMap<u8, (&'static str, Option<char>)> {
    let mut map = HashMap::new();
    let min_kc = conn.setup().min_keycode;
    let max_kc = conn.setup().max_keycode;
    let count = max_kc.saturating_sub(min_kc).saturating_add(1);
    if let Ok(cookie) = conn.get_keyboard_mapping(min_kc, count) {
        if let Ok(rep) = cookie.reply() {
            let stride = rep.keysyms_per_keycode as usize;
            if stride > 0 {
                for (idx, chunk) in rep.keysyms.chunks(stride).enumerate() {
                    let kc = min_kc.saturating_add(idx as u8);
                    if let Some(&sym) = chunk.first() {
                        if let Some(mapped) = x11_keysym_to_js(sym) {
                            map.insert(kc, mapped);
                        }
                    }
                }
            }
        }
    }
    map
}

pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
    let app_ptr = app.clone();
    let state_ptr = state.clone();
    std::thread::spawn(move || {
        let x11 = x11rb::connect(None).ok();
        let mut last_x11_x = -1i32;
        let mut last_x11_y = -1i32;

        loop {
            std::thread::sleep(Duration::from_millis(33));
            let show = {
                let s = state_ptr.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.show_cat && !s.cat_hidden_by_fullscreen
            };
            if !show {
                continue;
            }

            let Some(cat_win) = app_ptr.get_webview_window("cat") else {
                continue;
            };
            if let Some((sx, sy, sw, sh)) = plat_linux::monitor_logical_origin_and_size(&cat_win) {
                pointer_tracker()
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .set_bounds(sx, sy, sw, sh);
            } else if let Some((ref conn, screen_num)) = x11 {
                let sw = conn.setup().roots[screen_num].width_in_pixels as f64;
                let sh = conn.setup().roots[screen_num].height_in_pixels as f64;
                pointer_tracker()
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .set_bounds(0.0, 0.0, sw, sh);
            }

            let sf = cat_win
                .current_monitor()
                .or_else(|_| cat_win.primary_monitor())
                .ok()
                .flatten()
                .map(|m| m.scale_factor().max(0.1))
                .unwrap_or(1.0);

            let mut x11_moved = false;
            if let Some((ref conn, screen_num)) = x11 {
                let root = conn.setup().roots[screen_num].root;
                if let Ok(cookie) = conn.query_pointer(root) {
                    if let Ok(rep) = cookie.reply() {
                        let rx = rep.root_x as i32;
                        let ry = rep.root_y as i32;
                        if (last_x11_x != -1 || last_x11_y != -1)
                            && (rx != last_x11_x || ry != last_x11_y)
                        {
                            let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
                            p.x = (rx as f64) / sf;
                            p.y = (ry as f64) / sf;
                            p.initialized = true;
                            p.dirty = true;
                            x11_moved = true;
                        }
                        last_x11_x = rx;
                        last_x11_y = ry;
                    }
                }
            }

            let maybe_look = {
                let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
                if !p.dirty || (p.hovered_cat && !x11_moved) {
                    None
                } else {
                    p.dirty = false;
                    Some((p.x, p.y, p.sx, p.sy, p.sw, p.sh))
                }
            };

            if let Some((px, py, sx, sy, sw, sh)) = maybe_look {
                let (wx, wy, ww, wh) = plat_linux::cat_screen_rect(&cat_win, &state_ptr);
                let lx = px - (wx as f64);
                let ly = py - (wy as f64);
                let inside =
                    x11_moved && lx >= 0.0 && ly >= 0.0 && lx <= ww as f64 && ly <= wh as f64;
                let nx = ((px - sx) / sw.max(1.0)).clamp(0.0, 1.0);
                let ny = ((py - sy) / sh.max(1.0)).clamp(0.0, 1.0);
                let js = format!(
                    "window.PC && PC.look({:.1}, {:.1}, {}, {:.3}, {:.3});",
                    lx, ly, inside, nx, ny
                );
                let _ = cat_win.eval(&js);
            }
        }
    });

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
        let keymap = build_x11_keymap(&ctrl_conn);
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
            device_events: record::Range8 { first: 2, last: 5 },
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
        let _rc_guard = RecordContextGuard {
            conn: &ctrl_conn,
            rc,
        };
        let _ = data_conn.flush();
        let Ok(mut stream) = data_conn.record_enable_context(rc) else {
            return;
        };

        let mut ctrl_down = false;
        let mut alt_down = false;
        while let Some(Ok(reply)) = stream.next() {
            if is_evdev_keyboard_active() {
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
                    let mapped = keymap.get(&detail).copied().or_else(|| {
                        let ev_k = Key::new((detail as u16).saturating_sub(8));
                        evdev_key_to_js(ev_k).map(|js| (js, evdev_shortcut_char(ev_k)))
                    });
                    if let Some((code, shortcut)) = mapped {
                        if code == "ControlLeft" || code == "ControlRight" {
                            ctrl_down = true;
                        } else if code == "AltLeft" || code == "AltRight" {
                            alt_down = true;
                        } else {
                            if ctrl_down && alt_down {
                                if let Some(ch) = shortcut {
                                    trigger_shortcut(&app, &state, ch);
                                    continue;
                                }
                            }
                            emit_key(&app, code);
                        }
                    }
                }
                3 => {
                    let mapped = keymap.get(&detail).copied().or_else(|| {
                        let ev_k = Key::new((detail as u16).saturating_sub(8));
                        evdev_key_to_js(ev_k).map(|js| (js, evdev_shortcut_char(ev_k)))
                    });
                    if let Some((code, _)) = mapped {
                        if code == "ControlLeft" || code == "ControlRight" {
                            ctrl_down = false;
                        } else if code == "AltLeft" || code == "AltRight" {
                            alt_down = false;
                        }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn x11_keysym_and_evdev_key_maps_avoid_keya_fallback() {
        assert_eq!(x11_keysym_to_js(0x0070), Some(("KeyP", Some('P'))));
        assert_eq!(x11_keysym_to_js(0xff52), Some(("ArrowUp", None)));
        assert_eq!(x11_keysym_to_js(0x123456), None);
        assert_eq!(evdev_key_to_js(evdev::Key::KEY_F12), Some("F12"));
        assert_eq!(evdev_key_to_js(evdev::Key::BTN_C), None);
    }
}
