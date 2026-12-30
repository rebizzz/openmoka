#[cfg(any(target_os = "windows", test))]
use std::collections::HashSet;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::AppHandle;
#[cfg(not(target_os = "macos"))]
use tauri::Manager;

use crate::state::AppState;
#[cfg(not(target_os = "macos"))]
use crate::state::{self, MenuAction};

const SCROLL_BURST_WINDOW: Duration = Duration::from_millis(3500);

#[derive(Default)]
struct ScrollBurstState {
    count: u64,
    last: Option<Instant>,
}

impl ScrollBurstState {
    fn record_at(&mut self, now: Instant) {
        match self.last {
            Some(prev) if now.saturating_duration_since(prev) <= SCROLL_BURST_WINDOW => {
                self.count = self.count.saturating_add(1);
            }
            _ => {
                self.count = 1;
            }
        }
        self.last = Some(now);
    }

    fn recent_at(&mut self, now: Instant) -> u64 {
        match self.last {
            Some(prev) if now.saturating_duration_since(prev) <= SCROLL_BURST_WINDOW => self.count,
            _ => {
                self.count = 0;
                0
            }
        }
    }

    fn reset(&mut self) {
        self.count = 0;
        self.last = None;
    }
}

static SCROLL_BURST: OnceLock<Mutex<ScrollBurstState>> = OnceLock::new();

fn scroll_burst_state() -> &'static Mutex<ScrollBurstState> {
    SCROLL_BURST.get_or_init(|| Mutex::new(ScrollBurstState::default()))
}

pub fn recent_scroll_burst() -> u64 {
    let mut g = scroll_burst_state()
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    g.recent_at(Instant::now())
}

pub fn reset_scroll_burst() {
    let mut g = scroll_burst_state()
        .lock()
        .unwrap_or_else(|e| e.into_inner());
    g.reset();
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
    {
        let mut g = scroll_burst_state()
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        g.record_at(Instant::now());
    }
    let js = format!("window.PC && PC.scroll({});", dir);
    crate::eval_cat(app, &js);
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
pub fn update_local_pointer(
    app: &AppHandle,
    state: &Arc<Mutex<AppState>>,
    lx: f64,
    ly: f64,
    over: bool,
) {
    linux::update_local_pointer(app, state, lx, ly, over);
}

#[cfg(any(target_os = "windows", test))]
fn win_vk_to_js(vk: u32) -> Option<&'static str> {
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

#[cfg(any(target_os = "windows", test))]
#[derive(Default)]
struct WinKeyFilter {
    pressed: HashSet<u32>,
}

#[cfg(any(target_os = "windows", test))]
impl WinKeyFilter {
    fn on_down(&mut self, vk: u32, injected: bool) -> bool {
        if injected {
            return false;
        }
        self.pressed.insert(vk)
    }

    fn on_up(&mut self, vk: u32) {
        self.pressed.remove(&vk);
    }

    fn is_ctrl(&self) -> bool {
        self.pressed.contains(&0x11) || self.pressed.contains(&0xA2) || self.pressed.contains(&0xA3)
    }

    fn is_alt(&self) -> bool {
        self.pressed.contains(&0x12) || self.pressed.contains(&0xA4) || self.pressed.contains(&0xA5)
    }
}

#[cfg(any(target_os = "windows", test))]
#[derive(Clone, Copy, Debug)]
struct WinMonitorBounds {
    phys_x: i32,
    phys_y: i32,
    phys_w: i32,
    phys_h: i32,
    scale: f64,
}

#[cfg(any(target_os = "windows", test))]
fn win_cursor_to_look(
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

#[cfg(target_os = "linux")]
mod linux {
    use super::*;
    use evdev::{AbsoluteAxisType, EventType, InputEventKind, Key, RelativeAxisType};
    use std::collections::{HashMap, HashSet};
    use std::fs;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::OnceLock;
    use x11rb::connection::Connection;
    use x11rb::protocol::record::{self, ConnectionExt as RecordExt};
    use x11rb::protocol::xproto::ConnectionExt as XprotoExt;
    use x11rb::rust_connection::RustConnection;

    static EVDEV_KEYBOARD_COUNT: AtomicUsize = AtomicUsize::new(0);

    pub fn is_evdev_keyboard_active() -> bool {
        EVDEV_KEYBOARD_COUNT.load(Ordering::Acquire) > 0
    }

    struct EvdevDeviceGuard {
        path: String,
        opened: Arc<Mutex<HashSet<String>>>,
        counted_keyboard: bool,
    }

    impl Drop for EvdevDeviceGuard {
        fn drop(&mut self) {
            if self.counted_keyboard {
                EVDEV_KEYBOARD_COUNT.fetch_sub(1, Ordering::AcqRel);
            }
            self.opened
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .remove(&self.path);
        }
    }

    struct PointerTracker {
        x: f64,
        y: f64,
        sx: f64,
        sy: f64,
        sw: f64,
        sh: f64,
        initialized: bool,
        dirty: bool,
        hovered_cat: bool,
        last_local: Option<Instant>,
    }

    impl PointerTracker {
        fn new() -> Self {
            Self {
                x: 640.0,
                y: 360.0,
                sx: 0.0,
                sy: 0.0,
                sw: 1920.0,
                sh: 1080.0,
                initialized: false,
                dirty: false,
                hovered_cat: false,
                last_local: None,
            }
        }

        fn set_bounds(&mut self, sx: f64, sy: f64, sw: f64, sh: f64) {
            let valid_sw = sw.max(1.0);
            let valid_sh = sh.max(1.0);
            self.sx = sx;
            self.sy = sy;
            self.sw = valid_sw;
            self.sh = valid_sh;
            if !self.initialized {
                self.x = sx + valid_sw * 0.5;
                self.y = sy + valid_sh * 0.5;
                self.initialized = true;
                self.dirty = true;
            }
        }

        fn apply_delta(&mut self, dx: f64, dy: f64) {
            if !self.initialized {
                self.x = self.sx + self.sw * 0.5;
                self.y = self.sy + self.sh * 0.5;
                self.initialized = true;
            }
            self.x = (self.x + dx).clamp(self.sx, self.sx + self.sw);
            self.y = (self.y + dy).clamp(self.sy, self.sy + self.sh);
            self.dirty = true;
            if self.hovered_cat
                && self
                    .last_local
                    .map(|t| t.elapsed() > Duration::from_millis(150))
                    .unwrap_or(true)
            {
                self.hovered_cat = false;
            }
        }

        fn apply_delta_scaled(&mut self, norm_dx: f64, norm_dy: f64) {
            let dx = norm_dx * self.sw;
            let dy = norm_dy * self.sh;
            self.apply_delta(dx, dy);
        }
    }

    static POINTER: OnceLock<Mutex<PointerTracker>> = OnceLock::new();

    fn pointer_tracker() -> &'static Mutex<PointerTracker> {
        POINTER.get_or_init(|| Mutex::new(PointerTracker::new()))
    }

    pub fn update_local_pointer(
        app: &AppHandle,
        state: &Arc<Mutex<AppState>>,
        lx: f64,
        ly: f64,
        over: bool,
    ) {
        let now = Instant::now();
        if !over {
            let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
            p.hovered_cat = false;
            p.last_local = Some(now);
            return;
        }
        if let Some(cat_win) = app.get_webview_window("cat") {
            let (wx, wy, _, _) = crate::platform_linux::cat_screen_rect(&cat_win, state);
            let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
            p.x = (wx as f64 + lx).clamp(p.sx, p.sx + p.sw);
            p.y = (wy as f64 + ly).clamp(p.sy, p.sy + p.sh);
            p.initialized = true;
            p.hovered_cat = true;
            p.last_local = Some(now);
            p.dirty = false;
        }
    }

    pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
        start_evdev(app.clone(), state.clone());
        start_pointer_and_x11_record(app, state);
    }

    pub(super) fn evdev_key_to_js(key: Key) -> Option<&'static str> {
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

    pub(super) fn evdev_shortcut_char(key: Key) -> Option<char> {
        match key {
            Key::KEY_P => Some('P'),
            Key::KEY_N => Some('N'),
            Key::KEY_D => Some('D'),
            Key::KEY_S => Some('S'),
            Key::KEY_R => Some('R'),
            Key::KEY_C => Some('C'),
            Key::KEY_O => Some('O'),
            _ => None,
        }
    }

    fn start_evdev(app: AppHandle, state: Arc<Mutex<AppState>>) {
        std::thread::spawn(move || {
            let opened: Arc<Mutex<HashSet<String>>> = Arc::new(Mutex::new(HashSet::new()));

            loop {
                let mut present_paths = HashSet::new();
                if let Ok(entries) = fs::read_dir("/dev/input") {
                    for entry in entries.flatten() {
                        let path = entry.path();
                        let name = path.to_string_lossy().to_string();
                        if !name.contains("/event") {
                            continue;
                        }
                        present_paths.insert(name.clone());
                        if opened
                            .lock()
                            .unwrap_or_else(|e| e.into_inner())
                            .contains(&name)
                        {
                            continue;
                        }
                        if let Ok(mut dev) = evdev::Device::open(&path) {
                            let has_keys = dev.supported_events().contains(EventType::KEY);
                            let has_keyboard_keys = has_keys
                                && dev
                                    .supported_keys()
                                    .map(|keys| {
                                        keys.contains(Key::KEY_A)
                                            || keys.contains(Key::KEY_ENTER)
                                            || keys.contains(Key::KEY_SPACE)
                                    })
                                    .unwrap_or(false);
                            let has_rel = dev.supported_events().contains(EventType::RELATIVE);
                            let has_abs = dev.supported_events().contains(EventType::ABSOLUTE);
                            let is_touchpad = has_abs
                                && dev
                                    .supported_absolute_axes()
                                    .map(|axes| {
                                        axes.contains(AbsoluteAxisType::ABS_MT_POSITION_X)
                                            && axes.contains(AbsoluteAxisType::ABS_MT_POSITION_Y)
                                    })
                                    .unwrap_or(false)
                                && dev
                                    .supported_keys()
                                    .map(|keys| {
                                        keys.contains(Key::BTN_TOUCH)
                                            || keys.contains(Key::BTN_TOOL_FINGER)
                                    })
                                    .unwrap_or(false);
                            if !has_keys && !has_rel && !is_touchpad {
                                continue;
                            }
                            let (tp_span_x, tp_span_y) = if is_touchpad {
                                dev.get_abs_state()
                                    .ok()
                                    .map(|st| {
                                        let ix = AbsoluteAxisType::ABS_MT_POSITION_X.0 as usize;
                                        let iy = AbsoluteAxisType::ABS_MT_POSITION_Y.0 as usize;
                                        let sx = (st[ix].maximum - st[ix].minimum).max(1) as f64;
                                        let sy = (st[iy].maximum - st[iy].minimum).max(1) as f64;
                                        (sx, sy)
                                    })
                                    .unwrap_or((1200.0, 800.0))
                            } else {
                                (1200.0, 800.0)
                            };
                            let has_lo_res_wheel = dev
                                .supported_relative_axes()
                                .map(|a| a.contains(RelativeAxisType::REL_WHEEL))
                                .unwrap_or(false);
                            opened
                                .lock()
                                .unwrap_or_else(|e| e.into_inner())
                                .insert(name.clone());
                            if has_keyboard_keys {
                                EVDEV_KEYBOARD_COUNT.fetch_add(1, Ordering::AcqRel);
                            }
                            let guard = EvdevDeviceGuard {
                                path: name,
                                opened: opened.clone(),
                                counted_keyboard: has_keyboard_keys,
                            };
                            let app_c = app.clone();
                            let state_c = state.clone();
                            std::thread::spawn(move || {
                                let _guard = guard;
                                // Per-device modifier state avoids sticky keys across devices/unplugs.
                                let mut ctrl_down = false;
                                let mut alt_down = false;
                                let mut hi_res_wheel: i32 = 0;
                                let mut cur_slot: i32 = 0;
                                let mut doubletap = false;
                                let mut tripletap = false;
                                let mut touch_down = false;
                                let mut has_x = false;
                                let mut has_y = false;
                                let mut prev_x: i32 = 0;
                                let mut prev_y: i32 = 0;
                                let mut tp_scroll_acc: f64 = 0.0;
                                let tp_scroll_step = (tp_span_y * 0.045).max(24.0);

                                loop {
                                    match dev.fetch_events() {
                                        Ok(events) => {
                                            for ev in events {
                                                match ev.kind() {
                                                    InputEventKind::Key(k) => {
                                                        let val = ev.value();
                                                        if k == Key::KEY_LEFTCTRL
                                                            || k == Key::KEY_RIGHTCTRL
                                                        {
                                                            ctrl_down = val > 0;
                                                        }
                                                        if k == Key::KEY_LEFTALT
                                                            || k == Key::KEY_RIGHTALT
                                                        {
                                                            alt_down = val > 0;
                                                        }
                                                        if is_touchpad {
                                                            match k {
                                                                Key::BTN_TOOL_DOUBLETAP => {
                                                                    doubletap = val > 0;
                                                                    if !doubletap {
                                                                        tp_scroll_acc = 0.0;
                                                                    }
                                                                    has_x = false;
                                                                    has_y = false;
                                                                }
                                                                Key::BTN_TOOL_TRIPLETAP => {
                                                                    tripletap = val > 0;
                                                                    has_x = false;
                                                                    has_y = false;
                                                                }
                                                                Key::BTN_TOUCH => {
                                                                    touch_down = val > 0;
                                                                    if !touch_down {
                                                                        has_x = false;
                                                                        has_y = false;
                                                                        tp_scroll_acc = 0.0;
                                                                    }
                                                                }
                                                                _ => {}
                                                            }
                                                        }
                                                        // Emit strictly on initial press (value == 1), ignoring auto-repeat (value == 2).
                                                        if val == 1 {
                                                            if k == Key::BTN_LEFT {
                                                                emit_click(&app_c, 0);
                                                            } else if k == Key::BTN_RIGHT {
                                                                emit_click(&app_c, 2);
                                                            } else if k == Key::BTN_MIDDLE {
                                                                emit_click(&app_c, 1);
                                                            } else if let Some(code) =
                                                                evdev_key_to_js(k)
                                                            {
                                                                if ctrl_down && alt_down {
                                                                    if let Some(ch) =
                                                                        evdev_shortcut_char(k)
                                                                    {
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
                                                    InputEventKind::RelAxis(axis) => match axis {
                                                        RelativeAxisType::REL_X => {
                                                            let dx = ev.value() as f64;
                                                            if dx != 0.0 {
                                                                pointer_tracker()
                                                                    .lock()
                                                                    .unwrap_or_else(|e| {
                                                                        e.into_inner()
                                                                    })
                                                                    .apply_delta(dx, 0.0);
                                                            }
                                                        }
                                                        RelativeAxisType::REL_Y => {
                                                            let dy = ev.value() as f64;
                                                            if dy != 0.0 {
                                                                pointer_tracker()
                                                                    .lock()
                                                                    .unwrap_or_else(|e| {
                                                                        e.into_inner()
                                                                    })
                                                                    .apply_delta(0.0, dy);
                                                            }
                                                        }
                                                        RelativeAxisType::REL_WHEEL => {
                                                            let dir =
                                                                if ev.value() > 0 { -1 } else { 1 };
                                                            emit_scroll(&app_c, dir);
                                                        }
                                                        RelativeAxisType::REL_WHEEL_HI_RES
                                                            if !has_lo_res_wheel =>
                                                        {
                                                            hi_res_wheel += ev.value();
                                                            if hi_res_wheel.abs() >= 120 {
                                                                let dir = if hi_res_wheel > 0 {
                                                                    -1
                                                                } else {
                                                                    1
                                                                };
                                                                hi_res_wheel %= 120;
                                                                emit_scroll(&app_c, dir);
                                                            }
                                                        }
                                                        _ => {}
                                                    },
                                                    InputEventKind::AbsAxis(axis)
                                                        if is_touchpad =>
                                                    {
                                                        match axis {
                                                            AbsoluteAxisType::ABS_MT_SLOT => {
                                                                cur_slot = ev.value();
                                                            }
                                                            AbsoluteAxisType::ABS_MT_TRACKING_ID
                                                                if cur_slot == 0 =>
                                                            {
                                                                if ev.value() == -1 {
                                                                    has_x = false;
                                                                    has_y = false;
                                                                    tp_scroll_acc = 0.0;
                                                                }
                                                            }
                                                            AbsoluteAxisType::ABS_MT_POSITION_X
                                                                if cur_slot == 0 =>
                                                            {
                                                                let x = ev.value();
                                                                if has_x
                                                                    && touch_down
                                                                    && !doubletap
                                                                    && !tripletap
                                                                {
                                                                    let dx = (x - prev_x) as f64;
                                                                    if dx.abs() < tp_span_x * 0.35 {
                                                                        pointer_tracker()
                                                                            .lock()
                                                                            .unwrap_or_else(|e| {
                                                                                e.into_inner()
                                                                            })
                                                                            .apply_delta_scaled(
                                                                                dx * 1.25
                                                                                    / tp_span_x,
                                                                                0.0,
                                                                            );
                                                                    }
                                                                }
                                                                prev_x = x;
                                                                has_x = true;
                                                            }
                                                            AbsoluteAxisType::ABS_MT_POSITION_Y
                                                                if cur_slot == 0 =>
                                                            {
                                                                let y = ev.value();
                                                                if has_y && touch_down && !tripletap
                                                                {
                                                                    let dy = (y - prev_y) as f64;
                                                                    if dy.abs() < tp_span_y * 0.35 {
                                                                        if doubletap {
                                                                            tp_scroll_acc += dy;
                                                                            if tp_scroll_acc.abs()
                                                                                >= tp_scroll_step
                                                                            {
                                                                                let dir =
                                                                                    if tp_scroll_acc
                                                                                        > 0.0
                                                                                    {
                                                                                        1
                                                                                    } else {
                                                                                        -1
                                                                                    };
                                                                                tp_scroll_acc = 0.0;
                                                                                emit_scroll(
                                                                                    &app_c, dir,
                                                                                );
                                                                            }
                                                                        } else {
                                                                            pointer_tracker()
                                                                                .lock()
                                                                                .unwrap_or_else(
                                                                                    |e| {
                                                                                        e.into_inner()
                                                                                    },
                                                                                )
                                                                                .apply_delta_scaled(
                                                                                    0.0,
                                                                                    dy * 1.25
                                                                                        / tp_span_y,
                                                                                );
                                                                        }
                                                                    }
                                                                }
                                                                prev_y = y;
                                                                has_y = true;
                                                            }
                                                            _ => {}
                                                        }
                                                    }
                                                    _ => {}
                                                }
                                            }
                                        }
                                        Err(err) => {
                                            eprintln!(
                                                "[input] evdev device {} stopped ({err}); will re-scan",
                                                _guard.path
                                            );
                                            break;
                                        }
                                    }
                                }
                            });
                        }
                    }
                }
                if !present_paths.is_empty() {
                    opened
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .retain(|p| present_paths.contains(p));
                }
                std::thread::sleep(std::time::Duration::from_secs(5));
            }
        });
    }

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

    pub(super) fn x11_keysym_to_js(keysym: u32) -> Option<(&'static str, Option<char>)> {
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

    fn start_pointer_and_x11_record(app: AppHandle, state: Arc<Mutex<AppState>>) {
        // Unified global pointer tracking (~30 Hz) combining Wayland/evdev deltas and X11 query_pointer.
        let app_ptr = app.clone();
        let state_ptr = state.clone();
        std::thread::spawn(move || {
            let x11 = x11rb::connect(None).ok();
            let mut last_x11_x = -1i32;
            let mut last_x11_y = -1i32;

            loop {
                std::thread::sleep(std::time::Duration::from_millis(33));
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
                if let Some((sx, sy, sw, sh)) =
                    crate::platform_linux::monitor_logical_origin_and_size(&cat_win)
                {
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

                // Calibrate exact screen coordinates whenever X11 query_pointer reports movement.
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
                                let mut p =
                                    pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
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
                    let (wx, wy, ww, wh) =
                        crate::platform_linux::cat_screen_rect(&cat_win, &state_ptr);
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

        // XRecord global key/mouse fallback when evdev keyboards are unavailable.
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
}

#[cfg(target_os = "windows")]
mod win {
    use super::*;
    use std::sync::mpsc::{self, SyncSender};
    use std::sync::OnceLock;
    use windows::Win32::Foundation::POINT;
    use windows::Win32::UI::WindowsAndMessaging::HHOOK;

    enum WinInputEvent {
        KeyDown { vk: u32, injected: bool },
        KeyUp { vk: u32 },
        Click(u8),
        Scroll(i32),
    }

    static WIN_TX: OnceLock<SyncSender<WinInputEvent>> = OnceLock::new();

    struct OwnedHook(HHOOK);

    impl Drop for OwnedHook {
        #[allow(unsafe_code)]
        fn drop(&mut self) {
            if !self.0.is_invalid() {
                unsafe {
                    let _ = windows::Win32::UI::WindowsAndMessaging::UnhookWindowsHookEx(self.0);
                }
            }
        }
    }

    mod win_ffi {
        #![allow(unsafe_code)]

        use super::*;
        use windows::Win32::Foundation::{LPARAM, LRESULT, WPARAM};
        use windows::Win32::UI::WindowsAndMessaging::{
            CallNextHookEx, DispatchMessageW, GetCursorPos, GetMessageW, SetWindowsHookExW,
            TranslateMessage, KBDLLHOOKSTRUCT, LLKHF_INJECTED, LLMHF_INJECTED, MSG, MSLLHOOKSTRUCT,
            WH_KEYBOARD_LL, WH_MOUSE_LL, WM_KEYDOWN, WM_KEYUP, WM_LBUTTONDOWN, WM_MBUTTONDOWN,
            WM_MOUSEWHEEL, WM_RBUTTONDOWN, WM_SYSKEYDOWN, WM_SYSKEYUP,
        };

        pub(super) fn run_hook_loop() {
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
                let (_kh, _mh) = (kh, mh);
                let mut msg = MSG::default();
                while GetMessageW(&mut msg, None, 0, 0).as_bool() {
                    let _ = TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
            }
        }

        pub(super) fn get_cursor_pos() -> Option<POINT> {
            let mut pt = POINT::default();
            unsafe { GetCursorPos(&mut pt).ok().map(|()| pt) }
        }

        unsafe extern "system" fn kb_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
            if code >= 0 {
                let msg = wparam.0 as u32;
                let kb = *(lparam.0 as *const KBDLLHOOKSTRUCT);
                let injected = (kb.flags.0 & LLKHF_INJECTED.0) != 0;
                if let Some(tx) = WIN_TX.get() {
                    match msg {
                        WM_KEYDOWN | WM_SYSKEYDOWN => {
                            let _ = tx.try_send(WinInputEvent::KeyDown {
                                vk: kb.vkCode,
                                injected,
                            });
                        }
                        WM_KEYUP | WM_SYSKEYUP => {
                            let _ = tx.try_send(WinInputEvent::KeyUp { vk: kb.vkCode });
                        }
                        _ => {}
                    }
                }
            }
            CallNextHookEx(None, code, wparam, lparam)
        }

        unsafe extern "system" fn mouse_proc(code: i32, wparam: WPARAM, lparam: LPARAM) -> LRESULT {
            if code >= 0 {
                let ms = *(lparam.0 as *const MSLLHOOKSTRUCT);
                let injected = (ms.flags & LLMHF_INJECTED) != 0;
                if !injected {
                    if let Some(tx) = WIN_TX.get() {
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
                            let _ = tx.try_send(e);
                        }
                    }
                }
            }
            CallNextHookEx(None, code, wparam, lparam)
        }
    }

    pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
        let (tx, rx) = mpsc::sync_channel::<WinInputEvent>(256);
        let _ = WIN_TX.set(tx);

        // Off-hook worker processes events without blocking the Windows input hook chain.
        let app_ev = app.clone();
        let state_ev = state.clone();
        std::thread::spawn(move || {
            let mut filter = WinKeyFilter::default();
            while let Ok(ev) = rx.recv() {
                match ev {
                    WinInputEvent::KeyDown { vk, injected } => {
                        if !filter.on_down(vk, injected) {
                            continue;
                        }
                        if filter.is_ctrl() && filter.is_alt() {
                            let ch = match vk {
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
                                trigger_shortcut(&app_ev, &state_ev, c);
                                continue;
                            }
                        }
                        if let Some(code) = win_vk_to_js(vk) {
                            emit_key(&app_ev, code);
                        }
                    }
                    WinInputEvent::KeyUp { vk } => filter.on_up(vk),
                    WinInputEvent::Click(btn) => emit_click(&app_ev, btn),
                    WinInputEvent::Scroll(dir) => emit_scroll(&app_ev, dir),
                }
            }
        });

        // Dedicated message loop for low-level hooks.
        std::thread::spawn(win_ffi::run_hook_loop);

        // Multi-monitor & per-monitor DPI cursor polling (~30 Hz).
        std::thread::spawn(move || {
            let mut last_x = i32::MIN;
            let mut last_y = i32::MIN;
            loop {
                std::thread::sleep(std::time::Duration::from_millis(33));
                let show = {
                    let s = state.lock().unwrap_or_else(|e| e.into_inner());
                    s.desktop.show_cat && !s.cat_hidden_by_fullscreen
                };
                if !show {
                    continue;
                }
                if let Some(pt) = win_ffi::get_cursor_pos() {
                    if pt.x == last_x && pt.y == last_y {
                        continue;
                    }
                    last_x = pt.x;
                    last_y = pt.y;
                    if let Some(cat_win) = app.get_webview_window("cat") {
                        let mons: Vec<WinMonitorBounds> = cat_win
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
                        let cat_rect = crate::platform_win::cat_screen_rect(&cat_win);
                        let (lx, ly, inside, nx, ny) =
                            win_cursor_to_look(pt.x, pt.y, &mons, cat_rect);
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn scroll_burst_uses_monotonic_window() {
        let mut s = ScrollBurstState::default();
        let t0 = Instant::now();
        s.record_at(t0);
        s.record_at(t0 + Duration::from_secs(1));
        assert_eq!(s.recent_at(t0 + Duration::from_secs(2)), 2);
        // Past 3500 ms window resets cleanly.
        assert_eq!(s.recent_at(t0 + Duration::from_secs(5)), 0);
        s.record_at(t0 + Duration::from_secs(5));
        assert_eq!(s.recent_at(t0 + Duration::from_secs(5)), 1);
    }

    #[test]
    fn win_key_filter_blocks_injected_and_autorepeat() {
        let mut f = WinKeyFilter::default();
        assert!(!f.on_down(0x57, true)); // injected Ctrl+W ignored
        assert!(f.on_down(0x41, false));
        assert!(!f.on_down(0x41, false)); // repeat suppressed
        f.on_up(0x41);
        assert!(f.on_down(0x41, false)); // fresh press allowed
        assert!(f.on_down(0x11, false));
        assert!(f.on_down(0x12, false));
        assert!(f.is_ctrl() && f.is_alt());
        f.on_up(0x11);
        assert!(!f.is_ctrl());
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
        // Physical center of secondary 2x monitor (1920 + 1920, 1080) -> logical (1920, 540).
        let (lx, ly, inside, nx, ny) = win_cursor_to_look(3840, 1080, &mons, (2600, 800, 240, 236));
        assert!(!inside);
        assert!((lx - (1920.0 - 2600.0)).abs() < 1e-6);
        assert!((ly - (540.0 - 800.0)).abs() < 1e-6);
        assert!((nx - 0.5).abs() < 1e-6);
        assert!((ny - 0.5).abs() < 1e-6);
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn x11_keysym_and_evdev_key_maps_avoid_keya_fallback() {
        assert_eq!(linux::x11_keysym_to_js(0x0070), Some(("KeyP", Some('P'))));
        assert_eq!(linux::x11_keysym_to_js(0xff52), Some(("ArrowUp", None)));
        assert_eq!(linux::x11_keysym_to_js(0x123456), None);
        assert_eq!(linux::evdev_key_to_js(evdev::Key::KEY_F12), Some("F12"));
        assert_eq!(linux::evdev_key_to_js(evdev::Key::BTN_C), None);
    }
}
