use std::sync::{Arc, Mutex};
use tauri::WebviewWindow;

use gtk::prelude::*;

use super::is_layer_shell_active;
use crate::state::{AppState, cat_window_dims};

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct LogicalRect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PlacementCapability {
    LayerShell,
    X11,
    LimitedWayland,
}

pub fn placement_capability() -> PlacementCapability {
    if is_layer_shell_active() {
        PlacementCapability::LayerShell
    } else if std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false)
    {
        PlacementCapability::LimitedWayland
    } else {
        PlacementCapability::X11
    }
}

pub fn monitor_logical_rect(win: &WebviewWindow) -> Option<LogicalRect> {
    if let Ok(Some(mon)) = win.current_monitor().or_else(|_| win.primary_monitor()) {
        let sf = mon.scale_factor().max(0.1);
        return Some(LogicalRect {
            x: mon.position().x as f64 / sf,
            y: mon.position().y as f64 / sf,
            w: mon.size().width as f64 / sf,
            h: mon.size().height as f64 / sf,
        });
    }
    if gtk::is_initialized_main_thread()
        && let Some(mon) =
            gdk::Display::default().and_then(|d| d.primary_monitor().or_else(|| d.monitor(0)))
    {
        let geom = mon.geometry();
        return Some(LogicalRect {
            x: geom.x() as f64,
            y: geom.y() as f64,
            w: geom.width() as f64,
            h: geom.height() as f64,
        });
    }
    None
}

pub(crate) fn monitor_logical_bounds(win: &WebviewWindow) -> Option<(f64, f64)> {
    monitor_logical_rect(win).map(|r| (r.w, r.h))
}

pub(crate) fn monitor_logical_origin_and_size(win: &WebviewWindow) -> Option<(f64, f64, f64, f64)> {
    monitor_logical_rect(win).map(|r| (r.x, r.y, r.w, r.h))
}

pub fn clamp_margins_in_bounds(
    mr: i32,
    mb: i32,
    mon_w: f64,
    mon_h: f64,
    cat_w: f64,
    cat_h: f64,
) -> (i32, i32) {
    let max_mr = (mon_w - cat_w).max(0.0).round() as i32;
    let max_mb = (mon_h - cat_h).max(0.0).round() as i32;
    (mr.clamp(0, max_mr), mb.clamp(0, max_mb))
}

pub fn anchored_bottom_right_rect(
    mon: LogicalRect,
    cat_w: f64,
    cat_h: f64,
    mr: i32,
    mb: i32,
) -> (i32, i32, i32, i32) {
    let cw = cat_w.round() as i32;
    let ch = cat_h.round() as i32;
    let x = (mon.x + mon.w).round() as i32 - cw - mr;
    let y = (mon.y + mon.h).round() as i32 - ch - mb;
    (x, y, cw, ch)
}

pub(crate) fn monitor_max_margins(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) -> (i32, i32) {
    let (cw, ch) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        cat_window_dims(&s.setting_str("size", "medium"))
    };
    match monitor_logical_bounds(win) {
        Some((sw, sh)) => (
            (sw - cw).max(0.0).round() as i32,
            (sh - ch).max(0.0).round() as i32,
        ),
        None => (1200, 650),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamp_margins_respects_monitor_and_cat_bounds() {
        assert_eq!(
            clamp_margins_in_bounds(-50, 9999, 1920.0, 1080.0, 240.0, 236.0),
            (0, 844)
        );
        assert_eq!(
            clamp_margins_in_bounds(10, 10, 180.0, 180.0, 240.0, 236.0),
            (0, 0)
        );
    }

    #[test]
    fn anchored_rect_accounts_for_secondary_and_negative_monitor_origins() {
        let mon_right = LogicalRect {
            x: 1920.0,
            y: 120.0,
            w: 1280.0,
            h: 720.0,
        };
        assert_eq!(
            anchored_bottom_right_rect(mon_right, 240.0, 236.0, 24, 24),
            (2936, 580, 240, 236)
        );

        let mon_left = LogicalRect {
            x: -1920.0,
            y: 0.0,
            w: 1920.0,
            h: 1080.0,
        };
        assert_eq!(
            anchored_bottom_right_rect(mon_left, 300.0, 295.0, 24, 24),
            (-324, 761, 300, 295)
        );
    }
}
