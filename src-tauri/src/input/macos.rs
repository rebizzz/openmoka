#[cfg(target_os = "macos")]
use core_foundation::runloop::CFRunLoop;
#[cfg(target_os = "macos")]
use core_graphics::event::{
    CGEvent, CGEventFlags, CGEventTap, CGEventTapLocation, CGEventTapOptions, CGEventTapPlacement,
    CGEventType, CallbackResult, EventField,
};
#[cfg(target_os = "macos")]
use core_graphics::event_source::{CGEventSource, CGEventSourceStateID};
#[cfg(target_os = "macos")]
use std::sync::{Arc, Mutex};
#[cfg(target_os = "macos")]
use tauri::{AppHandle, Manager};

#[cfg(target_os = "macos")]
use super::{emit_click, emit_key, emit_look, emit_scroll, trigger_shortcut};
#[cfg(target_os = "macos")]
use crate::state::AppState;

pub fn mac_keycode_to_js(kc: u16) -> Option<&'static str> {
    Some(match kc {
        0x00 => "KeyA",
        0x0B => "KeyB",
        0x08 => "KeyC",
        0x02 => "KeyD",
        0x0E => "KeyE",
        0x03 => "KeyF",
        0x05 => "KeyG",
        0x04 => "KeyH",
        0x22 => "KeyI",
        0x26 => "KeyJ",
        0x28 => "KeyK",
        0x25 => "KeyL",
        0x2E => "KeyM",
        0x2D => "KeyN",
        0x1F => "KeyO",
        0x23 => "KeyP",
        0x0C => "KeyQ",
        0x0F => "KeyR",
        0x01 => "KeyS",
        0x11 => "KeyT",
        0x20 => "KeyU",
        0x09 => "KeyV",
        0x0D => "KeyW",
        0x07 => "KeyX",
        0x10 => "KeyY",
        0x06 => "KeyZ",
        0x1D => "Digit0",
        0x12 => "Digit1",
        0x13 => "Digit2",
        0x14 => "Digit3",
        0x15 => "Digit4",
        0x17 => "Digit5",
        0x16 => "Digit6",
        0x1A => "Digit7",
        0x1C => "Digit8",
        0x19 => "Digit9",
        0x31 => "Space",
        0x24 | 0x4C => "Enter",
        0x30 => "Tab",
        0x33 => "Backspace",
        0x75 => "Delete",
        0x35 => "Escape",
        0x39 => "CapsLock",
        0x38 => "ShiftLeft",
        0x3C => "ShiftRight",
        0x3B => "ControlLeft",
        0x3E => "ControlRight",
        0x3A => "AltLeft",
        0x3D => "AltRight",
        0x37 => "MetaLeft",
        0x36 => "MetaRight",
        0x7B => "ArrowLeft",
        0x7E => "ArrowUp",
        0x7C => "ArrowRight",
        0x7D => "ArrowDown",
        0x73 => "Home",
        0x77 => "End",
        0x74 => "PageUp",
        0x79 => "PageDown",
        0x7A => "F1",
        0x78 => "F2",
        0x63 => "F3",
        0x76 => "F4",
        0x60 => "F5",
        0x61 => "F6",
        0x62 => "F7",
        0x64 => "F8",
        0x65 => "F9",
        0x6D => "F10",
        0x67 => "F11",
        0x6F => "F12",
        0x2B => "Comma",
        0x2F => "Period",
        0x2C => "Slash",
        0x29 => "Semicolon",
        0x27 => "Quote",
        0x21 => "BracketLeft",
        0x1E => "BracketRight",
        0x2A => "Backslash",
        0x1B => "Minus",
        0x18 => "Equal",
        0x32 => "Backquote",
        _ => return None,
    })
}

pub fn mac_shortcut_char(kc: u16) -> Option<char> {
    match kc {
        0x23 => Some('P'),
        0x2D => Some('N'),
        0x02 => Some('D'),
        0x01 => Some('S'),
        0x0F => Some('R'),
        0x08 => Some('C'),
        0x1F => Some('O'),
        _ => None,
    }
}

#[derive(Clone, Copy, Debug)]
pub struct MacMonitorBounds {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

pub fn mac_cursor_to_look(
    px: f64,
    py: f64,
    monitors: &[MacMonitorBounds],
    cat_rect: (i32, i32, i32, i32),
) -> (f64, f64, bool, f64, f64) {
    let mon = monitors
        .iter()
        .find(|m| px >= m.x && px < m.x + m.w && py >= m.y && py < m.y + m.h)
        .or_else(|| monitors.first())
        .copied()
        .unwrap_or(MacMonitorBounds {
            x: 0.0,
            y: 0.0,
            w: 1920.0,
            h: 1080.0,
        });
    let (wx, wy, ww, wh) = cat_rect;
    let lx = px - (wx as f64);
    let ly = py - (wy as f64);
    let inside = lx >= 0.0 && ly >= 0.0 && lx <= ww as f64 && ly <= wh as f64;
    let nx = ((px - mon.x) / mon.w.max(1.0)).clamp(0.0, 1.0);
    let ny = ((py - mon.y) / mon.h.max(1.0)).clamp(0.0, 1.0);
    (lx, ly, inside, nx, ny)
}

#[cfg(target_os = "macos")]
pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
    // 1) CGEventTap loop: waits/retries if Accessibility permission is not granted yet.
    let app_tap = app.clone();
    let state_tap = state.clone();
    std::thread::Builder::new()
        .name("openmoka-mac-tap".into())
        .spawn(move || {
            loop {
                if !crate::platform::macos::is_accessibility_trusted()
                    || !crate::platform::macos::is_input_monitoring_trusted()
                {
                    std::thread::sleep(std::time::Duration::from_secs(3));
                    continue;
                }
                let interests = vec![
                    CGEventType::KeyDown,
                    CGEventType::FlagsChanged,
                    CGEventType::LeftMouseDown,
                    CGEventType::RightMouseDown,
                    CGEventType::OtherMouseDown,
                    CGEventType::ScrollWheel,
                ];
                let app_cb = app_tap.clone();
                let state_cb = state_tap.clone();
                let modifiers_down = std::cell::RefCell::new(std::collections::HashSet::new());
                let tap_res = CGEventTap::new(
                    CGEventTapLocation::HID,
                    CGEventTapPlacement::HeadInsertEventTap,
                    CGEventTapOptions::ListenOnly,
                    interests,
                    move |_proxy, etype, ev| {
                        match etype {
                            CGEventType::KeyDown => {
                                let repeat = ev
                                    .get_integer_value_field(EventField::KEYBOARD_EVENT_AUTOREPEAT)
                                    != 0;
                                let kc = ev
                                    .get_integer_value_field(EventField::KEYBOARD_EVENT_KEYCODE)
                                    as u16;
                                let flags = ev.get_flags();
                                let ctrl = flags.contains(CGEventFlags::CGEventFlagControl);
                                let alt = flags.contains(CGEventFlags::CGEventFlagAlternate);
                                if ctrl
                                    && alt
                                    && let Some(ch) = mac_shortcut_char(kc)
                                {
                                    if !repeat {
                                        trigger_shortcut(&app_cb, &state_cb, ch);
                                    }
                                    return CallbackResult::Keep;
                                }
                                if let Some(code) = mac_keycode_to_js(kc) {
                                    emit_key(code);
                                }
                            }
                            CGEventType::FlagsChanged => {
                                let kc = ev
                                    .get_integer_value_field(EventField::KEYBOARD_EVENT_KEYCODE)
                                    as u16;
                                let flags = ev.get_flags();
                                let down = match kc {
                                    0x3B | 0x3E => flags.contains(CGEventFlags::CGEventFlagControl),
                                    0x38 | 0x3C => flags.contains(CGEventFlags::CGEventFlagShift),
                                    0x3A | 0x3D => {
                                        flags.contains(CGEventFlags::CGEventFlagAlternate)
                                    }
                                    0x37 | 0x36 => flags.contains(CGEventFlags::CGEventFlagCommand),
                                    0x39 => flags.contains(CGEventFlags::CGEventFlagAlphaShift),
                                    _ => false,
                                };
                                let newly_down = if down {
                                    modifiers_down.borrow_mut().insert(kc)
                                } else {
                                    modifiers_down.borrow_mut().remove(&kc);
                                    false
                                };
                                if newly_down && let Some(code) = mac_keycode_to_js(kc) {
                                    emit_key(code);
                                }
                            }
                            CGEventType::LeftMouseDown => emit_click(0),
                            CGEventType::RightMouseDown => emit_click(2),
                            CGEventType::OtherMouseDown => emit_click(1),
                            CGEventType::ScrollWheel => {
                                let mut delta = ev.get_integer_value_field(
                                    EventField::SCROLL_WHEEL_EVENT_DELTA_AXIS_1,
                                );
                                if delta == 0 {
                                    delta = ev.get_integer_value_field(
                                        EventField::SCROLL_WHEEL_EVENT_POINT_DELTA_AXIS_1,
                                    );
                                }
                                if delta == 0 {
                                    delta = ev.get_integer_value_field(
                                        EventField::SCROLL_WHEEL_EVENT_FIXED_POINT_DELTA_AXIS_1,
                                    );
                                }
                                if delta != 0 {
                                    emit_scroll(if delta > 0 { -1 } else { 1 });
                                }
                            }
                            CGEventType::TapDisabledByTimeout
                            | CGEventType::TapDisabledByUserInput => {
                                eprintln!("[input/mac] CGEventTap disabled by system; restarting");
                                CFRunLoop::get_current().stop();
                            }
                            _ => {}
                        }
                        CallbackResult::Keep
                    },
                );
                match tap_res {
                    Ok(tap) => {
                        if let Ok(loop_source) = tap.mach_port().create_runloop_source(0) {
                            super::macos_ffi::run_source_on_current_loop(&loop_source);
                            tap.enable();
                            CFRunLoop::run_current();
                        }
                    }
                    Err(()) => {
                        eprintln!("[input/mac] CGEventTap creation failed; will retry");
                    }
                }
                std::thread::sleep(std::time::Duration::from_secs(2));
            }
        })
        .ok();

    // 2) Global pointer tracking loop (~30 Hz) using CGEvent::location().
    std::thread::Builder::new()
        .name("openmoka-mac-gaze".into())
        .spawn(move || {
            let mut last_x = f64::NAN;
            let mut last_y = f64::NAN;
            let mut cached_mons: Vec<MacMonitorBounds> = Vec::new();
            let mut cached_cat_rect: Option<(i32, i32, i32, i32)> = None;
            let mut last_geometry_refresh = std::time::Instant::now()
                .checked_sub(std::time::Duration::from_secs(10))
                .unwrap_or_else(std::time::Instant::now);
            let source = CGEventSource::new(CGEventSourceStateID::HIDSystemState).ok();
            loop {
                std::thread::sleep(std::time::Duration::from_millis(33));
                let show = {
                    let s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.desktop.show_cat && !s.cat_hidden_by_fullscreen
                };
                if !show {
                    last_x = f64::NAN;
                    last_y = f64::NAN;
                    continue;
                }
                let Some(source) = source.as_ref() else {
                    continue;
                };
                let Ok(ev) = CGEvent::new(source.clone()) else {
                    continue;
                };
                let pt = ev.location();
                let Some(cat_win) = app.get_webview_window("cat") else {
                    continue;
                };
                let mut geometry_changed = false;
                if last_geometry_refresh.elapsed() >= std::time::Duration::from_millis(300) {
                    last_geometry_refresh = std::time::Instant::now();
                    cached_mons = cat_win
                        .available_monitors()
                        .unwrap_or_default()
                        .into_iter()
                        .map(|m| {
                            let sf = m.scale_factor().max(0.1);
                            MacMonitorBounds {
                                x: m.position().x as f64 / sf,
                                y: m.position().y as f64 / sf,
                                w: m.size().width as f64 / sf,
                                h: m.size().height as f64 / sf,
                            }
                        })
                        .collect();
                    let rect = crate::platform::macos::cat_screen_rect(&cat_win);
                    geometry_changed = cached_cat_rect != Some(rect);
                    cached_cat_rect = Some(rect);
                }
                if !geometry_changed && (pt.x - last_x).abs() < 0.5 && (pt.y - last_y).abs() < 0.5 {
                    continue;
                }
                last_x = pt.x;
                last_y = pt.y;
                if let Some(rect) = cached_cat_rect {
                    let (lx, ly, inside, nx, ny) =
                        mac_cursor_to_look(pt.x, pt.y, &cached_mons, rect);
                    emit_look(lx, ly, inside, nx, ny);
                }
            }
        })
        .ok();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mac_keycode_and_shortcut_mapping_work() {
        assert_eq!(mac_keycode_to_js(0x23), Some("KeyP"));
        assert_eq!(mac_shortcut_char(0x23), Some('P'));
        assert_eq!(mac_keycode_to_js(0x7E), Some("ArrowUp"));
        assert_eq!(mac_keycode_to_js(0xFFFF), None);
    }

    #[test]
    fn mac_cursor_maps_multimonitor_gaze() {
        let mons = [
            MacMonitorBounds {
                x: 0.0,
                y: 0.0,
                w: 1512.0,
                h: 982.0,
            },
            MacMonitorBounds {
                x: 1512.0,
                y: 0.0,
                w: 2560.0,
                h: 1440.0,
            },
        ];
        let (lx, ly, inside, nx, ny) =
            mac_cursor_to_look(2792.0, 720.0, &mons, (1248, 722, 240, 236));
        assert!(!inside);
        assert!((lx - 1544.0).abs() < 1e-6);
        assert!((ly - (-2.0)).abs() < 1e-6);
        assert!((nx - 0.5).abs() < 1e-6);
        assert!((ny - 0.5).abs() < 1e-6);
    }
}
