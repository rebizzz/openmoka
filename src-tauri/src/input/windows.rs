use std::collections::HashSet;
#[cfg(target_os = "windows")]
use std::sync::mpsc;
#[cfg(target_os = "windows")]
use std::sync::{Arc, Mutex};
#[cfg(target_os = "windows")]
use tauri::{AppHandle, Manager};

#[cfg(target_os = "windows")]
use super::{emit_click, emit_key, emit_scroll, trigger_shortcut, windows_ffi};
#[cfg(target_os = "windows")]
use crate::state::AppState;

#[cfg(target_os = "windows")]
pub enum WinInputEvent {
    KeyDown { vk: u32, injected: bool },
    KeyUp { vk: u32, injected: bool },
    Click(u8),
    Scroll(i32),
}

pub fn win_vk_to_js(vk: u32) -> Option<&'static str> {
    Some(match vk {
        0x41 => "KeyA",
        0x42 => "KeyB",
        0x43 => "KeyC",
        0x44 => "KeyD",
        0x45 => "KeyE",
        0x46 => "KeyF",
        0x47 => "KeyG",
        0x48 => "KeyH",
        0x49 => "KeyI",
        0x4A => "KeyJ",
        0x4B => "KeyK",
        0x4C => "KeyL",
        0x4D => "KeyM",
        0x4E => "KeyN",
        0x4F => "KeyO",
        0x50 => "KeyP",
        0x51 => "KeyQ",
        0x52 => "KeyR",
        0x53 => "KeyS",
        0x54 => "KeyT",
        0x55 => "KeyU",
        0x56 => "KeyV",
        0x57 => "KeyW",
        0x58 => "KeyX",
        0x59 => "KeyY",
        0x5A => "KeyZ",
        0x30 => "Digit0",
        0x31 => "Digit1",
        0x32 => "Digit2",
        0x33 => "Digit3",
        0x34 => "Digit4",
        0x35 => "Digit5",
        0x36 => "Digit6",
        0x37 => "Digit7",
        0x38 => "Digit8",
        0x39 => "Digit9",
        0x20 => "Space",
        0x0D => "Enter",
        0x08 => "Backspace",
        0x09 => "Tab",
        0x1B => "Escape",
        0x2E => "Delete",
        0x14 => "CapsLock",
        0xA0 | 0x10 => "ShiftLeft",
        0xA1 => "ShiftRight",
        0xA2 | 0x11 => "ControlLeft",
        0xA3 => "ControlRight",
        0xA4 | 0x12 => "AltLeft",
        0xA5 => "AltRight",
        0x5B => "MetaLeft",
        0x5C => "MetaRight",
        0x25 => "ArrowLeft",
        0x26 => "ArrowUp",
        0x27 => "ArrowRight",
        0x28 => "ArrowDown",
        0x24 => "Home",
        0x23 => "End",
        0x21 => "PageUp",
        0x22 => "PageDown",
        0x70 => "F1",
        0x71 => "F2",
        0x72 => "F3",
        0x73 => "F4",
        0x74 => "F5",
        0x75 => "F6",
        0x76 => "F7",
        0x77 => "F8",
        0x78 => "F9",
        0x79 => "F10",
        0x7A => "F11",
        0x7B => "F12",
        0xBC => "Comma",
        0xBE => "Period",
        0xBF => "Slash",
        0xBA => "Semicolon",
        0xDE => "Quote",
        0xDB => "BracketLeft",
        0xDD => "BracketRight",
        0xDC => "Backslash",
        0xBD => "Minus",
        0xBB => "Equal",
        0xC0 => "Backquote",
        _ => return None,
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum KeyDownKind {
    Ignored,
    First,
    Repeat,
}

fn is_modifier_vk(vk: u32) -> bool {
    matches!(vk, 0x10 | 0x11 | 0x12 | 0x14 | 0x5B | 0x5C | 0xA0..=0xA5)
}

#[derive(Default)]
pub struct WinKeyFilter {
    pressed: HashSet<u32>,
}

impl WinKeyFilter {
    pub fn on_down(&mut self, vk: u32, injected: bool) -> KeyDownKind {
        if injected {
            return KeyDownKind::Ignored;
        }
        if self.pressed.insert(vk) {
            KeyDownKind::First
        } else if is_modifier_vk(vk) {
            KeyDownKind::Ignored
        } else {
            KeyDownKind::Repeat
        }
    }

    pub fn on_up(&mut self, vk: u32) {
        self.pressed.remove(&vk);
    }

    pub fn reconcile(&mut self, is_down: impl Fn(u32) -> bool) {
        self.pressed.retain(|vk| is_down(*vk));
    }

    pub fn is_ctrl(&self) -> bool {
        self.pressed.contains(&0x11) || self.pressed.contains(&0xA2) || self.pressed.contains(&0xA3)
    }

    pub fn is_right_alt(&self) -> bool {
        self.pressed.contains(&0xA5)
    }

    pub fn is_left_alt(&self) -> bool {
        self.pressed.contains(&0xA4)
            || (self.pressed.contains(&0x12) && !self.pressed.contains(&0xA5))
    }

    /// Windows reports AltGr as Ctrl + Right Alt. Only a genuine Ctrl+Left Alt combo
    /// should trigger single-key shortcuts, so Polish/Czech/etc. AltGr typing still mirrors.
    pub fn is_shortcut_combo(&self) -> bool {
        self.is_ctrl() && self.is_left_alt() && !self.is_right_alt()
    }
}

#[derive(Clone, Copy, Debug)]
pub struct WinMonitorBounds {
    pub phys_x: i32,
    pub phys_y: i32,
    pub phys_w: i32,
    pub phys_h: i32,
    pub scale: f64,
}

pub fn win_cursor_to_look(
    pt_x: i32,
    pt_y: i32,
    monitors: &[WinMonitorBounds],
    cat_rect: (i32, i32, i32, i32),
) -> (f64, f64, bool, f64, f64) {
    let mon = monitors
        .iter()
        .find(|m| {
            pt_x >= m.phys_x
                && pt_x < m.phys_x + m.phys_w
                && pt_y >= m.phys_y
                && pt_y < m.phys_y + m.phys_h
        })
        .or_else(|| monitors.first())
        .copied()
        .unwrap_or(WinMonitorBounds {
            phys_x: 0,
            phys_y: 0,
            phys_w: 1920,
            phys_h: 1080,
            scale: 1.0,
        });
    let sf = mon.scale.max(0.1);
    let px_l = pt_x as f64 / sf;
    let py_l = pt_y as f64 / sf;
    let sx_l = mon.phys_x as f64 / sf;
    let sy_l = mon.phys_y as f64 / sf;
    let sw_l = (mon.phys_w.max(1) as f64) / sf;
    let sh_l = (mon.phys_h.max(1) as f64) / sf;

    let (wx, wy, ww, wh) = cat_rect;
    let lx = px_l - (wx as f64);
    let ly = py_l - (wy as f64);
    let inside = lx >= 0.0 && ly >= 0.0 && lx <= ww as f64 && ly <= wh as f64;
    let nx = ((px_l - sx_l) / sw_l).clamp(0.0, 1.0);
    let ny = ((py_l - sy_l) / sh_l).clamp(0.0, 1.0);
    (lx, ly, inside, nx, ny)
}

#[cfg(target_os = "windows")]
pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
    let (tx, rx) = mpsc::channel::<WinInputEvent>();
    windows_ffi::set_sender(tx);

    let app_ev = app.clone();
    let state_ev = state.clone();
    std::thread::spawn(move || {
        let mut filter = WinKeyFilter::default();
        let mut last_reconcile = std::time::Instant::now();
        while let Ok(ev) = rx.recv() {
            if last_reconcile.elapsed() >= std::time::Duration::from_secs(1) {
                last_reconcile = std::time::Instant::now();
                filter.reconcile(windows_ffi::is_key_down);
            }
            match ev {
                WinInputEvent::KeyDown { vk, injected } => {
                    let kind = filter.on_down(vk, injected);
                    if kind == KeyDownKind::Ignored {
                        continue;
                    }
                    let shortcut = match vk {
                        0x50 => Some('P'),
                        0x4E => Some('N'),
                        0x44 => Some('D'),
                        0x53 => Some('S'),
                        0x52 => Some('R'),
                        0x43 => Some('C'),
                        0x4F => Some('O'),
                        _ => None,
                    };
                    if filter.is_shortcut_combo() {
                        if kind == KeyDownKind::First
                            && let Some(c) = shortcut
                        {
                            trigger_shortcut(&app_ev, &state_ev, c);
                            continue;
                        }
                        if kind == KeyDownKind::Repeat && shortcut.is_some() {
                            continue;
                        }
                    }
                    if let Some(code) = win_vk_to_js(vk) {
                        emit_key(code);
                    }
                }
                WinInputEvent::KeyUp { vk, injected } => {
                    if !injected {
                        filter.on_up(vk);
                    }
                }
                WinInputEvent::Click(btn) => emit_click(btn),
                WinInputEvent::Scroll(dir) => emit_scroll(dir),
            }
        }
    });

    std::thread::spawn(windows_ffi::run_hook_loop);

    std::thread::spawn(move || {
        let mut last_x = i32::MIN;
        let mut last_y = i32::MIN;
        let mut cached_mons: Vec<WinMonitorBounds> = Vec::new();
        let mut cached_cat_rect: Option<(i32, i32, i32, i32)> = None;
        let mut last_geometry_refresh = std::time::Instant::now()
            .checked_sub(std::time::Duration::from_secs(10))
            .unwrap_or_else(std::time::Instant::now);
        loop {
            std::thread::sleep(std::time::Duration::from_millis(33));
            let show = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.show_cat && !s.cat_hidden_by_fullscreen
            };
            if !show {
                last_x = i32::MIN;
                last_y = i32::MIN;
                continue;
            }
            let Some(cat_win) = app.get_webview_window("cat") else {
                continue;
            };
            let mut geometry_changed = false;
            if last_geometry_refresh.elapsed() >= std::time::Duration::from_millis(300) {
                last_geometry_refresh = std::time::Instant::now();
                // Not during a Focus Guard swat: the paw overlay has to stay above the cat.
                let swatting = app
                    .get_webview_window("walk")
                    .is_some_and(|w| w.is_visible().unwrap_or(false));
                if !swatting {
                    crate::platform::windows::keep_cat_on_top(&cat_win);
                }
                cached_mons = cat_win
                    .available_monitors()
                    .unwrap_or_default()
                    .into_iter()
                    .map(|m| WinMonitorBounds {
                        phys_x: m.position().x,
                        phys_y: m.position().y,
                        phys_w: m.size().width as i32,
                        phys_h: m.size().height as i32,
                        scale: m.scale_factor(),
                    })
                    .collect();
                let rect = crate::platform::windows::cat_screen_rect(&cat_win);
                geometry_changed = cached_cat_rect != Some(rect);
                cached_cat_rect = Some(rect);
            }
            if let Some((pt_x, pt_y)) = windows_ffi::get_cursor_pos()
                && (geometry_changed || pt_x != last_x || pt_y != last_y)
            {
                last_x = pt_x;
                last_y = pt_y;
                if let Some(cat_rect) = cached_cat_rect {
                    let (lx, ly, inside, nx, ny) =
                        win_cursor_to_look(pt_x, pt_y, &cached_mons, cat_rect);
                    super::emit_look(lx, ly, inside, nx, ny);
                }
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn win_key_filter_blocks_injected_allows_repeat_and_altgr_typing() {
        let mut f = WinKeyFilter::default();
        assert_eq!(f.on_down(0x57, true), KeyDownKind::Ignored);
        assert_eq!(f.on_down(0x41, false), KeyDownKind::First);
        assert_eq!(f.on_down(0x41, false), KeyDownKind::Repeat);
        f.on_up(0x41);
        assert_eq!(f.on_down(0x41, false), KeyDownKind::First);
        // Genuine left Ctrl + left Alt triggers shortcuts.
        assert_eq!(f.on_down(0x11, false), KeyDownKind::First);
        assert_eq!(f.on_down(0x12, false), KeyDownKind::First);
        assert!(f.is_shortcut_combo());
        assert_eq!(f.on_down(0x12, false), KeyDownKind::Ignored);
        f.on_up(0x11);
        assert!(!f.is_ctrl());
        f.on_down(0x12, false);
        f.reconcile(|vk| vk == 0x12);
        assert!(f.is_left_alt());
        f.reconcile(|_| false);
        assert!(!f.is_left_alt());
        // AltGr arrives as Ctrl + Right Alt and must keep mirroring typed keys.
        f.on_up(0x12);
        assert_eq!(f.on_down(0xA2, false), KeyDownKind::First);
        assert_eq!(f.on_down(0xA5, false), KeyDownKind::First);
        assert!(f.is_ctrl() && f.is_right_alt() && !f.is_left_alt());
        assert!(!f.is_shortcut_combo());
        assert_eq!(win_vk_to_js(0x26), Some("ArrowUp"));
        assert_eq!(win_vk_to_js(0xFF), None);
    }

    #[test]
    fn win_cursor_resolves_secondary_hidpi_monitor() {
        let mons = [
            WinMonitorBounds {
                phys_x: 0,
                phys_y: 0,
                phys_w: 1920,
                phys_h: 1080,
                scale: 1.0,
            },
            WinMonitorBounds {
                phys_x: 1920,
                phys_y: 0,
                phys_w: 3840,
                phys_h: 2160,
                scale: 2.0,
            },
        ];
        let (lx, ly, inside, nx, ny) = win_cursor_to_look(3840, 1080, &mons, (2600, 800, 240, 236));
        assert!(!inside);
        assert!((lx - (1920.0 - 2600.0)).abs() < 1e-6);
        assert!((ly - (540.0 - 800.0)).abs() < 1e-6);
        assert!((nx - 0.5).abs() < 1e-6);
        assert!((ny - 0.5).abs() < 1e-6);
    }
}
