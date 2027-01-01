mod keys;
mod pointer;

use super::{emit_click, emit_key, emit_scroll, trigger_shortcut};
use crate::state::AppState;
use evdev::{AbsoluteAxisCode, EventSummary, EventType, KeyCode, RelativeAxisCode};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::AppHandle;

use keys::is_modifier_key;
pub use keys::{evdev_key_to_js, evdev_shortcut_char};
pub use pointer::{pointer_tracker, update_local_pointer};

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

fn prune_opened_paths(
    opened: &mut HashSet<String>,
    present_paths: &HashSet<String>,
    scan_succeeded: bool,
    had_successful_scan: &mut bool,
) {
    if scan_succeeded {
        *had_successful_scan = true;
    }
    if scan_succeeded || *had_successful_scan {
        opened.retain(|p| present_paths.contains(p));
    }
}

pub fn start(app: AppHandle, state: Arc<Mutex<AppState>>) {
    std::thread::spawn(move || {
        let opened: Arc<Mutex<HashSet<String>>> = Arc::new(Mutex::new(HashSet::new()));
        let mut had_successful_scan = false;

        loop {
            let mut present_paths = HashSet::new();
            let scan_succeeded = if let Ok(entries) = fs::read_dir("/dev/input") {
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
                                    keys.contains(KeyCode::KEY_A)
                                        || keys.contains(KeyCode::KEY_ENTER)
                                        || keys.contains(KeyCode::KEY_SPACE)
                                })
                                .unwrap_or(false);
                        let has_rel = dev.supported_events().contains(EventType::RELATIVE);
                        let has_abs = dev.supported_events().contains(EventType::ABSOLUTE);
                        let is_touchpad = has_abs
                            && dev
                                .supported_absolute_axes()
                                .map(|axes| {
                                    axes.contains(AbsoluteAxisCode::ABS_MT_POSITION_X)
                                        && axes.contains(AbsoluteAxisCode::ABS_MT_POSITION_Y)
                                })
                                .unwrap_or(false)
                            && dev
                                .supported_keys()
                                .map(|keys| {
                                    keys.contains(KeyCode::BTN_TOUCH)
                                        || keys.contains(KeyCode::BTN_TOOL_FINGER)
                                })
                                .unwrap_or(false);
                        if !has_keys && !has_rel && !is_touchpad {
                            continue;
                        }
                        let (tp_span_x, tp_span_y) = if is_touchpad {
                            dev.get_abs_state()
                                .ok()
                                .map(|st| {
                                    let ix = AbsoluteAxisCode::ABS_MT_POSITION_X.0 as usize;
                                    let iy = AbsoluteAxisCode::ABS_MT_POSITION_Y.0 as usize;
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
                            .map(|a| a.contains(RelativeAxisCode::REL_WHEEL))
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
                            let mut left_alt_down = false;
                            let mut right_alt_down = false;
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
                            let mut held_keys: HashMap<KeyCode, (Instant, Instant)> =
                                HashMap::new();
                            let mut saw_kernel_repeat = false;
                            if let Err(err) = dev.set_nonblocking(true) {
                                eprintln!(
                                    "[input] evdev nonblocking mode unavailable for {}: {err}",
                                    dev_guard.path
                                );
                            }

                            loop {
                                let mut got_events = false;
                                match dev.fetch_events() {
                                    Ok(events) => {
                                        got_events = true;
                                        for ev in events {
                                            match ev.destructure() {
                                                EventSummary::Key(_, k, val) => {
                                                    if k == KeyCode::KEY_LEFTCTRL
                                                        || k == KeyCode::KEY_RIGHTCTRL
                                                    {
                                                        ctrl_down = val > 0;
                                                    }
                                                    if k == KeyCode::KEY_LEFTALT {
                                                        left_alt_down = val > 0;
                                                    }
                                                    if k == KeyCode::KEY_RIGHTALT {
                                                        right_alt_down = val > 0;
                                                    }
                                                    if is_touchpad {
                                                        match k {
                                                            KeyCode::BTN_TOOL_DOUBLETAP => {
                                                                doubletap = val > 0;
                                                                if !doubletap {
                                                                    tp_scroll_acc = 0.0;
                                                                }
                                                                has_x = false;
                                                                has_y = false;
                                                            }
                                                            KeyCode::BTN_TOOL_TRIPLETAP => {
                                                                tripletap = val > 0;
                                                                has_x = false;
                                                                has_y = false;
                                                            }
                                                            KeyCode::BTN_TOUCH => {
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
                                                        if k == KeyCode::BTN_LEFT {
                                                            emit_click(0);
                                                        } else if k == KeyCode::BTN_RIGHT {
                                                            emit_click(2);
                                                        } else if k == KeyCode::BTN_MIDDLE {
                                                            emit_click(1);
                                                        }
                                                    }
                                                    if val == 2 {
                                                        saw_kernel_repeat = true;
                                                    }
                                                    if val == 1
                                                        && has_keyboard_keys
                                                        && !is_modifier_key(k)
                                                        && evdev_key_to_js(k).is_some()
                                                    {
                                                        let now = Instant::now();
                                                        let delay = Duration::from_millis(500);
                                                        held_keys
                                                            .insert(k, (now + delay, now + delay));
                                                    } else if val == 0 && has_keyboard_keys {
                                                        held_keys.remove(&k);
                                                    }
                                                    // Value 1 is a fresh press; value 2 is kernel key repeat.
                                                    if (val == 1 || val == 2)
                                                        && let Some(code) = evdev_key_to_js(k)
                                                    {
                                                        let shortcut_active = ctrl_down
                                                            && left_alt_down
                                                            && !right_alt_down;
                                                        if val == 1
                                                            && shortcut_active
                                                            && let Some(ch) = evdev_shortcut_char(k)
                                                        {
                                                            trigger_shortcut(&app_c, &state_c, ch);
                                                            continue;
                                                        }
                                                        if val == 2
                                                            && shortcut_active
                                                            && evdev_shortcut_char(k).is_some()
                                                        {
                                                            continue;
                                                        }
                                                        emit_key(code);
                                                    }
                                                }
                                                EventSummary::RelativeAxis(_, axis, value) => {
                                                    match axis {
                                                        RelativeAxisCode::REL_X => {
                                                            let dx = value as f64;
                                                            if dx != 0.0 {
                                                                pointer_tracker()
                                                                    .lock()
                                                                    .unwrap_or_else(|e| {
                                                                        e.into_inner()
                                                                    })
                                                                    .apply_delta(dx, 0.0);
                                                            }
                                                        }
                                                        RelativeAxisCode::REL_Y => {
                                                            let dy = value as f64;
                                                            if dy != 0.0 {
                                                                pointer_tracker()
                                                                    .lock()
                                                                    .unwrap_or_else(|e| {
                                                                        e.into_inner()
                                                                    })
                                                                    .apply_delta(0.0, dy);
                                                            }
                                                        }
                                                        RelativeAxisCode::REL_WHEEL => {
                                                            if value != 0 {
                                                                let dir =
                                                                    if value > 0 { -1 } else { 1 };
                                                                emit_scroll(dir);
                                                            }
                                                        }
                                                        RelativeAxisCode::REL_WHEEL_HI_RES
                                                            if !has_lo_res_wheel =>
                                                        {
                                                            hi_res_wheel += value;
                                                            if hi_res_wheel.abs() >= 120 {
                                                                let dir = if hi_res_wheel > 0 {
                                                                    -1
                                                                } else {
                                                                    1
                                                                };
                                                                hi_res_wheel %= 120;
                                                                emit_scroll(dir);
                                                            }
                                                        }
                                                        _ => {}
                                                    }
                                                }
                                                EventSummary::AbsoluteAxis(_, axis, value)
                                                    if is_touchpad =>
                                                {
                                                    match axis {
                                                        AbsoluteAxisCode::ABS_MT_SLOT => {
                                                            cur_slot = value;
                                                        }
                                                        AbsoluteAxisCode::ABS_MT_TRACKING_ID
                                                            if cur_slot == 0 =>
                                                        {
                                                            if value == -1 {
                                                                has_x = false;
                                                                has_y = false;
                                                                tp_scroll_acc = 0.0;
                                                            }
                                                        }
                                                        AbsoluteAxisCode::ABS_MT_POSITION_X
                                                            if cur_slot == 0 =>
                                                        {
                                                            let x = value;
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
                                                        AbsoluteAxisCode::ABS_MT_POSITION_Y
                                                            if cur_slot == 0 =>
                                                        {
                                                            let y = value;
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
                                                                            emit_scroll(dir);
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
                                    Err(err) if err.kind() == std::io::ErrorKind::WouldBlock => {}
                                    Err(err) => {
                                        eprintln!(
                                            "[input] evdev device {} stopped ({err}); will re-scan",
                                            dev_guard.path
                                        );
                                        break;
                                    }
                                }
                                if !got_events {
                                    std::thread::sleep(Duration::from_millis(8));
                                }
                                if has_keyboard_keys && !saw_kernel_repeat {
                                    let now = Instant::now();
                                    let shortcut_active =
                                        ctrl_down && left_alt_down && !right_alt_down;
                                    for (key, (start, next)) in held_keys.iter_mut() {
                                        if now >= *start && now >= *next {
                                            *next = now + Duration::from_millis(33);
                                            if shortcut_active
                                                && evdev_shortcut_char(*key).is_some()
                                            {
                                                continue;
                                            }
                                            if let Some(code) = evdev_key_to_js(*key) {
                                                emit_key(code);
                                            }
                                        }
                                    }
                                }
                            }
                        });
                    }
                }
                true
            } else {
                false
            };
            prune_opened_paths(
                &mut opened.lock().unwrap_or_else(|e| e.into_inner()),
                &present_paths,
                scan_succeeded,
                &mut had_successful_scan,
            );
            std::thread::sleep(Duration::from_secs(5));
        }
    });
}

#[cfg(test)]
mod tests {
    use super::prune_opened_paths;
    use std::collections::HashSet;

    #[test]
    fn hotplug_pruning_clears_stale_paths_after_empty_or_failed_scans() {
        let mut opened = HashSet::from(["event3".to_string()]);
        let mut present = HashSet::new();
        let mut had_success = true;
        prune_opened_paths(&mut opened, &present, false, &mut had_success);
        assert!(opened.is_empty());

        opened.insert("event5".to_string());
        had_success = false;
        prune_opened_paths(&mut opened, &present, true, &mut had_success);
        assert!(opened.is_empty());
        assert!(had_success);

        opened.extend(["event3".to_string(), "event4".to_string()]);
        present.insert("event4".to_string());
        had_success = true;
        prune_opened_paths(&mut opened, &present, false, &mut had_success);
        assert_eq!(opened, HashSet::from(["event4".to_string()]));
    }
}
