use std::time::Duration;

use crate::guard::{x11_is_fullscreen, x11_window_rect};
use crate::util::process::run_cmd_timeout;

const CMD_TIMEOUT: Duration = Duration::from_millis(350);

pub fn active_window_rect() -> Option<(i32, i32, i32, i32)> {
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
        if let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT) {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                let at = v.get("at")?.as_array()?;
                let sz = v.get("size")?.as_array()?;
                return Some((
                    at.first()?.as_i64()? as i32,
                    at.get(1)?.as_i64()? as i32,
                    sz.first()?.as_i64()? as i32,
                    sz.get(1)?.as_i64()? as i32,
                ));
            }
        }
    }
    if std::env::var("SWAYSOCK").is_ok() {
        if let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT) {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                if let Some(rect) = sway_focused_rect(&v) {
                    return Some(rect);
                }
            }
        }
    }
    if let Some(out) = run_cmd_timeout(
        "kdotool",
        &["getactivewindow", "getwindowgeometry"],
        CMD_TIMEOUT,
    ) {
        if out.status.success() {
            if let Some(rect) = parse_kdotool_geom(&String::from_utf8_lossy(&out.stdout)) {
                return Some(rect);
            }
        }
    }
    x11_window_rect()
}

pub fn is_active_window_fullscreen() -> bool {
    if let Some((_, _, fs)) = super::wayland_drag::active_toplevel() {
        return fs;
    }
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok() {
        if let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT) {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                return v.get("fullscreen").and_then(|x| x.as_u64()).unwrap_or(0) > 0
                    || v.get("fullscreen")
                        .and_then(|x| x.as_bool())
                        .unwrap_or(false);
            }
        }
    }
    if std::env::var("SWAYSOCK").is_ok() {
        if let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT) {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                return sway_find_focused_fullscreen(&v);
            }
        }
    }
    if std::env::var("NIRI_SOCKET").is_ok() {
        if let Some(out) = run_cmd_timeout("niri", &["msg", "-j", "focused-window"], CMD_TIMEOUT) {
            if let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout) {
                if let Some(fs) = v.get("is_fullscreen").and_then(|x| x.as_bool()) {
                    return fs;
                }
            }
        }
    }
    x11_is_fullscreen()
}

fn parse_kdotool_geom(text: &str) -> Option<(i32, i32, i32, i32)> {
    let mut x = None;
    let mut y = None;
    let mut w = None;
    let mut h = None;
    for line in text.lines() {
        let line = line.trim();
        if let Some(rest) = line.strip_prefix("Position:") {
            let coords = rest.split_whitespace().next()?;
            let (px, py) = coords.split_once(',')?;
            x = px.parse().ok();
            y = py.parse().ok();
        } else if let Some(rest) = line.strip_prefix("Geometry:") {
            let size = rest.split_whitespace().next()?;
            let (gw, gh) = size.split_once('x')?;
            w = gw.parse().ok();
            h = gh.parse().ok();
        }
    }
    Some((x?, y?, w?, h?))
}

fn sway_focused_rect(node: &serde_json::Value) -> Option<(i32, i32, i32, i32)> {
    if node
        .get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        let r = node.get("rect")?;
        return Some((
            r.get("x")?.as_i64()? as i32,
            r.get("y")?.as_i64()? as i32,
            r.get("width")?.as_i64()? as i32,
            r.get("height")?.as_i64()? as i32,
        ));
    }
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if let Some(res) = sway_focused_rect(child) {
                    return Some(res);
                }
            }
        }
    }
    None
}

fn sway_find_focused_fullscreen(node: &serde_json::Value) -> bool {
    if node
        .get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        return node
            .get("fullscreen_mode")
            .and_then(|v| v.as_u64())
            .unwrap_or(0)
            > 0;
    }
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if sway_find_focused_fullscreen(child) {
                    return true;
                }
            }
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kdotool_and_sway_parsers_work() {
        let kdo = "Window 12345\n  Position: 100,200 (screen: 0)\n  Geometry: 1200x800\n";
        assert_eq!(parse_kdotool_geom(kdo), Some((100, 200, 1200, 800)));

        let sway = serde_json::json!({
            "nodes": [{
                "focused": true,
                "fullscreen_mode": 1,
                "rect": { "x": 1920, "y": 0, "width": 1920, "height": 1080 }
            }]
        });
        assert_eq!(sway_focused_rect(&sway), Some((1920, 0, 1920, 1080)));
        assert!(sway_find_focused_fullscreen(&sway));
    }
}
