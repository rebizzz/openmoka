use std::time::Duration;

use crate::guard::{should_use_x11_window_fallback, x11_is_fullscreen, x11_window_rect};
use crate::util::process::run_cmd_timeout;

const CMD_TIMEOUT: Duration = Duration::from_millis(350);

pub fn active_window_rect() -> Option<(i32, i32, i32, i32)> {
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
        && let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT)
        && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
        && let (Some(at), Some(sz)) = (
            v.get("at").and_then(|x| x.as_array()),
            v.get("size").and_then(|x| x.as_array()),
        )
        && let (Some(x), Some(y), Some(w), Some(h)) = (
            at.first().and_then(|x| x.as_i64()),
            at.get(1).and_then(|x| x.as_i64()),
            sz.first().and_then(|x| x.as_i64()),
            sz.get(1).and_then(|x| x.as_i64()),
        )
    {
        return Some((x as i32, y as i32, w as i32, h as i32));
    }
    if std::env::var("SWAYSOCK").is_ok()
        && let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT)
        && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
        && let Some(rect) = sway_focused_rect(&v)
    {
        return Some(rect);
    }
    if let Some(rect) = kdotool_active_rect() {
        return Some(rect);
    }
    if should_use_x11_window_fallback() {
        x11_window_rect()
    } else {
        None
    }
}

fn kdotool_active_rect() -> Option<(i32, i32, i32, i32)> {
    let out = run_cmd_timeout(
        "kdotool",
        &["getactivewindow", "getwindowgeometry"],
        CMD_TIMEOUT,
    )?;
    out.status
        .success()
        .then(|| parse_kdotool_geom(&String::from_utf8_lossy(&out.stdout)))
        .flatten()
}

fn kscreen_output_rects() -> Vec<(i32, i32, i32, i32)> {
    let Some(out) = run_cmd_timeout("kscreen-doctor", &["-o"], CMD_TIMEOUT) else {
        return Vec::new();
    };
    if !out.status.success() {
        return Vec::new();
    }
    let text = String::from_utf8_lossy(&out.stdout);
    let mut rects = Vec::new();
    for line in text.lines() {
        let Some(rest) = line.trim().strip_prefix("Geometry:") else {
            continue;
        };
        let mut parts = rest.split_whitespace();
        let Some(pos) = parts.next() else {
            continue;
        };
        let Some(size) = parts.next() else {
            continue;
        };
        let Some((x, y)) = pos
            .split_once(',')
            .and_then(|(x, y)| Some((x.parse::<i32>().ok()?, y.parse::<i32>().ok()?)))
        else {
            continue;
        };
        let Some((w, h)) = size
            .split_once('x')
            .and_then(|(w, h)| Some((w.parse::<i32>().ok()?, h.parse::<i32>().ok()?)))
        else {
            continue;
        };
        rects.push((x, y, w, h));
    }
    rects
}

pub fn is_active_window_fullscreen() -> bool {
    if let Some((_, _, fs)) = super::wayland_drag::active_toplevel() {
        return fs;
    }
    if std::env::var("HYPRLAND_INSTANCE_SIGNATURE").is_ok()
        && let Some(out) = run_cmd_timeout("hyprctl", &["activewindow", "-j"], CMD_TIMEOUT)
        && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
    {
        return v.get("fullscreen").and_then(|x| x.as_u64()).unwrap_or(0) > 0
            || v.get("fullscreen")
                .and_then(|x| x.as_bool())
                .unwrap_or(false);
    }
    if std::env::var("SWAYSOCK").is_ok()
        && let Some(out) = run_cmd_timeout("swaymsg", &["-t", "get_tree"], CMD_TIMEOUT)
        && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
    {
        return sway_find_focused_fullscreen(&v);
    }
    if std::env::var("NIRI_SOCKET").is_ok()
        && let Some(out) = run_cmd_timeout("niri", &["msg", "-j", "focused-window"], CMD_TIMEOUT)
        && let Ok(v) = serde_json::from_slice::<serde_json::Value>(&out.stdout)
        && let Some(fs) = v.get("is_fullscreen").and_then(|x| x.as_bool())
    {
        return fs;
    }
    if let Some((x, y, w, h)) = kdotool_active_rect() {
        let outputs = kscreen_output_rects();
        if !outputs.is_empty() {
            return outputs.iter().any(|(ox, oy, ow, oh)| {
                (x - ox).abs() <= 2
                    && (y - oy).abs() <= 2
                    && (w - ow).abs() <= 2
                    && (h - oh).abs() <= 2
            });
        }
    }
    should_use_x11_window_fallback() && x11_is_fullscreen()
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
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if let Some(res) = sway_focused_rect(child) {
                    return Some(res);
                }
            }
        }
    }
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
    None
}

fn sway_find_focused_fullscreen(node: &serde_json::Value) -> bool {
    for key in ["nodes", "floating_nodes"] {
        if let Some(arr) = node.get(key).and_then(|v| v.as_array()) {
            for child in arr {
                if sway_find_focused_fullscreen(child) {
                    return true;
                }
            }
        }
    }
    node.get("focused")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
        && node
            .get("fullscreen_mode")
            .and_then(|v| v.as_u64())
            .unwrap_or(0)
            > 0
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
