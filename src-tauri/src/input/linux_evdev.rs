use super::{emit_click, emit_key, emit_scroll, trigger_shortcut};
use crate::platform::linux as plat_linux;
use crate::state::AppState;
use evdev::{AbsoluteAxisType, EventType, InputEventKind, Key, RelativeAxisType};
use std::collections::HashSet;
use std::fs;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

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

pub struct PointerTracker {
    pub x: f64,
    pub y: f64,
    pub sx: f64,
    pub sy: f64,
    pub sw: f64,
    pub sh: f64,
    pub initialized: bool,
    pub dirty: bool,
    pub hovered_cat: bool,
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

    pub fn set_bounds(&mut self, sx: f64, sy: f64, sw: f64, sh: f64) {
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

    pub fn apply_delta(&mut self, dx: f64, dy: f64) {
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

pub fn pointer_tracker() -> &'static Mutex<PointerTracker> {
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
        let (wx, wy, _, _) = plat_linux::cat_screen_rect(&cat_win, state);
        let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
        p.x = (wx as f64 + lx).clamp(p.sx, p.sx + p.sw);
        p.y = (wy as f64 + ly).clamp(p.sy, p.sy + p.sh);
        p.initialized = true;
        p.hovered_cat = true;
        p.last_local = Some(now);
        p.dirty = false;
    }
}

pub fn evdev_key_to_js(key: Key) -> Option<&'static str> {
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

pub fn evdev_shortcut_char(key: Key) -> Option<char> {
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

pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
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
                            let dev_guard = guard;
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
                                                                .unwrap_or_else(|e| e.into_inner())
                                                                .apply_delta(dx, 0.0);
                                                        }
                                                    }
                                                    RelativeAxisType::REL_Y => {
                                                        let dy = ev.value() as f64;
                                                        if dy != 0.0 {
                                                            pointer_tracker()
                                                                .lock()
                                                                .unwrap_or_else(|e| e.into_inner())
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
                                                InputEventKind::AbsAxis(axis) if is_touchpad => {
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
                                                                            dx * 1.25 / tp_span_x,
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
                                                            if has_y && touch_down && !tripletap {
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
                                                                            .unwrap_or_else(|e| {
                                                                                e.into_inner()
                                                                            })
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
                                            dev_guard.path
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
            std::thread::sleep(Duration::from_secs(5));
        }
    });
}
