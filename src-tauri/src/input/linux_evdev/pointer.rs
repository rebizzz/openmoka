use crate::platform::linux::cat_screen_rect;
use crate::state::AppState;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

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

    pub(super) fn apply_delta_scaled(&mut self, norm_dx: f64, norm_dy: f64) {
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
        let (wx, wy, _, _) = cat_screen_rect(&cat_win, state);
        let mut p = pointer_tracker().lock().unwrap_or_else(|e| e.into_inner());
        p.x = (wx as f64 + lx).clamp(p.sx, p.sx + p.sw);
        p.y = (wy as f64 + ly).clamp(p.sy, p.sy + p.sh);
        p.initialized = true;
        p.hovered_cat = true;
        p.last_local = Some(now);
        p.dirty = false;
    }
}
