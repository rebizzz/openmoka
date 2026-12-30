#[cfg(target_os = "linux")]
mod linux_evdev;
#[cfg(target_os = "linux")]
mod linux_x11;
#[cfg(any(target_os = "macos", test))]
mod macos;
#[cfg(target_os = "macos")]
mod macos_ffi;
#[cfg(any(target_os = "windows", test))]
mod windows;
#[cfg(target_os = "windows")]
mod windows_ffi;

use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::AppHandle;

use crate::ipc::events::{CatCommand, CatInput, emit_cat, emit_cat_input};
use crate::state::AppState;
#[cfg(not(target_os = "macos"))]
use crate::state::{self, MenuAction};

const SCROLL_BURST_WINDOW: Duration = Duration::from_millis(3500);
const INPUT_FLUSH_INTERVAL: Duration = Duration::from_millis(12);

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

static INPUT_QUEUE: OnceLock<Mutex<Vec<CatInput>>> = OnceLock::new();

fn input_queue() -> &'static Mutex<Vec<CatInput>> {
    INPUT_QUEUE.get_or_init(|| Mutex::new(Vec::new()))
}

fn enqueue_input(event: CatInput) {
    let mut queue = input_queue().lock().unwrap_or_else(|e| e.into_inner());
    // Bound memory if the cat window is closed or the flusher thread is starved.
    if queue.len() < 4096 {
        queue.push(event);
    }
}

fn start_input_flusher(app: AppHandle) {
    std::thread::Builder::new()
        .name("openmoka-input-flush".into())
        .spawn(move || {
            loop {
                std::thread::sleep(INPUT_FLUSH_INTERVAL);
                let batch = {
                    let mut queue = input_queue().lock().unwrap_or_else(|e| e.into_inner());
                    if queue.is_empty() {
                        continue;
                    }
                    std::mem::take(&mut *queue)
                };
                emit_cat_input(&app, batch);
            }
        })
        .ok();
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn trigger_shortcut(app: &AppHandle, state: &Arc<Mutex<AppState>>, letter: char) {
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
                emit_cat(app, CatCommand::QuickAdd);
            } else {
                crate::app::open_panel(app, state, Some("todo"));
            }
        }
        'D' => emit_cat(app, CatCommand::Done),
        'S' => state::execute_menu_action(app, state, MenuAction::SkipTimer),
        'R' => state::execute_menu_action(app, state, MenuAction::ResetTimer),
        'C' => state::execute_menu_action(app, state, MenuAction::ToggleShowCat),
        'O' => crate::app::open_panel(app, state, None),
        _ => {}
    }
}

pub(crate) fn emit_key(code: &str) {
    enqueue_input(CatInput::Key {
        code: code.to_string(),
    });
}

pub(crate) fn emit_click(btn: u8) {
    enqueue_input(CatInput::Click { btn });
}

pub(crate) fn emit_scroll(dir: i32) {
    {
        let mut g = scroll_burst_state()
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        g.record_at(Instant::now());
    }
    enqueue_input(CatInput::Scroll { dir });
}

pub(crate) fn emit_look(x: f64, y: f64, inside: bool, nx: f64, ny: f64) {
    enqueue_input(CatInput::Look {
        x,
        y,
        inside,
        nx,
        ny,
    });
}

pub fn start_monitors(app: AppHandle, state: Arc<Mutex<AppState>>) {
    start_input_flusher(app.clone());
    #[cfg(target_os = "linux")]
    {
        linux_evdev::start(app.clone(), state.clone());
        linux_x11::start(app, state);
    }
    #[cfg(target_os = "windows")]
    windows::start(app, state);
    #[cfg(target_os = "macos")]
    macos::start(app, state);
}

#[cfg(target_os = "linux")]
pub fn update_local_pointer(
    app: &AppHandle,
    state: &Arc<Mutex<AppState>>,
    lx: f64,
    ly: f64,
    over: bool,
) {
    linux_evdev::update_local_pointer(app, state, lx, ly, over);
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
        assert_eq!(s.recent_at(t0 + Duration::from_secs(5)), 0);
        s.record_at(t0 + Duration::from_secs(5));
        assert_eq!(s.recent_at(t0 + Duration::from_secs(5)), 1);
    }
}
