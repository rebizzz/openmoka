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
                crate::app::eval_cat(app, "window.PC && PC.quickAdd();");
            } else {
                crate::app::open_panel(app, state, Some("todo"));
            }
        }
        'D' => crate::app::eval_cat(app, "window.PC && PC.done();"),
        'S' => state::execute_menu_action(app, state, MenuAction::SkipTimer),
        'R' => state::execute_menu_action(app, state, MenuAction::ResetTimer),
        'C' => state::execute_menu_action(app, state, MenuAction::ToggleShowCat),
        'O' => crate::app::open_panel(app, state, None),
        _ => {}
    }
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn emit_key(app: &AppHandle, code: &str) {
    let js = format!("window.PC && PC.key('{}');", code);
    crate::app::eval_cat(app, &js);
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn emit_click(app: &AppHandle, btn: u8) {
    let js = format!("window.PC && PC.click({});", btn);
    crate::app::eval_cat(app, &js);
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn emit_scroll(app: &AppHandle, dir: i32) {
    {
        let mut g = scroll_burst_state()
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        g.record_at(Instant::now());
    }
    let js = format!("window.PC && PC.scroll({});", dir);
    crate::app::eval_cat(app, &js);
}

pub fn start_monitors(app: AppHandle, state: Arc<Mutex<AppState>>) {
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
