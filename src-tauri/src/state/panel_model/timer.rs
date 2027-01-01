use serde_json::{Value, json};
use std::path::PathBuf;

use super::builder::{MenuAction, MenuBuilder};
use crate::state::AppState;
use crate::state::config::AMBIENT_GROUPS;

pub(super) fn build_timer(b: &mut MenuBuilder, state: &AppState) {
    b.push_label(json!({ "sep": true }));

    let f_min = state.setting_u32("focus", 25);
    let s_min = state.setting_u32("short", 5);
    let l_min = state.setting_u32("long", 15);
    let ev_n = state.setting_u32("every", 4);

    let f_idx = b.next_index();
    let f_opts = [15u32, 20, 25, 30, 45, 50, 60, 90];
    let f_sub: Vec<Value> = f_opts
        .iter()
        .enumerate()
        .map(|(j, &v)| {
            b.bind_path(vec![f_idx, j], MenuAction::SetLength("focus", v));
            json!({ "t": format!("{} minutes", v), "on": f_min == v, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": format!("Focus: {} min", f_min), "sub": f_sub }));

    let s_idx = b.next_index();
    let s_opts = [3u32, 5, 10, 15];
    let s_sub: Vec<Value> = s_opts
        .iter()
        .enumerate()
        .map(|(j, &v)| {
            b.bind_path(vec![s_idx, j], MenuAction::SetLength("short", v));
            json!({ "t": format!("{} minutes", v), "on": s_min == v, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": format!("Short break: {} min", s_min), "sub": s_sub }));

    let l_idx = b.next_index();
    let l_opts = [10u32, 15, 20, 30];
    let l_sub: Vec<Value> = l_opts
        .iter()
        .enumerate()
        .map(|(j, &v)| {
            b.bind_path(vec![l_idx, j], MenuAction::SetLength("long", v));
            json!({ "t": format!("{} minutes", v), "on": l_min == v, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": format!("Long break: {} min", l_min), "sub": l_sub }));

    let p_idx = b.next_index();
    let builtins = [
        ("Classic", 25u32, 5u32, 15u32),
        ("Deep work", 50, 10, 20),
        ("Flow", 90, 20, 30),
    ];
    let mut p_sub: Vec<Value> = Vec::new();
    for (name, pf, ps, pl) in builtins {
        let j = p_sub.len();
        b.bind_path(vec![p_idx, j], MenuAction::ApplyPreset(pf, ps, pl));
        p_sub.push(json!({
            "t": format!("{} · {} / {} min (long {})", name, pf, ps, pl),
            "on": f_min == pf && s_min == ps && l_min == pl,
            "en": true
        }));
    }
    for (name, pf, ps, pl) in state.desktop.custom_presets.clone() {
        let j = p_sub.len();
        b.bind_path(vec![p_idx, j], MenuAction::ApplyPreset(pf, ps, pl));
        p_sub.push(json!({
            "t": format!("{} · {} / {} min (long {})", name, pf, ps, pl),
            "on": f_min == pf && s_min == ps && l_min == pl,
            "en": true
        }));
    }
    p_sub.push(json!({ "sep": true }));
    let is_builtin = builtins
        .iter()
        .any(|(_, pf, ps, pl)| f_min == *pf && s_min == *ps && l_min == *pl)
        || state
            .desktop
            .custom_presets
            .iter()
            .any(|(_, pf, ps, pl)| f_min == *pf && s_min == *ps && l_min == *pl);
    b.bind_path(vec![p_idx, p_sub.len()], MenuAction::SavePreset);
    p_sub.push(json!({ "t": "Save current lengths as preset", "en": !is_builtin }));
    if !state.desktop.custom_presets.is_empty() {
        b.bind_path(vec![p_idx, p_sub.len()], MenuAction::RemoveCustomPresets);
        p_sub.push(json!({ "t": "Remove saved presets", "en": true }));
    }
    b.push_label(json!({ "t": "Timer preset", "sub": p_sub }));

    let ev_idx = b.next_index();
    let ev_opts = [2u32, 3, 4, 5, 6];
    let ev_sub: Vec<Value> = ev_opts
        .iter()
        .enumerate()
        .map(|(j, &v)| {
            b.bind_path(vec![ev_idx, j], MenuAction::SetLength("every", v));
            json!({ "t": format!("{} sessions", v), "on": ev_n == v, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": format!("Long break every: {} sessions", ev_n), "sub": ev_sub }));

    b.push_action(
        json!({ "t": "Cat lies across the screen on breaks", "toggle": true, "on": state.setting_bool("takeover", true), "en": true }),
        MenuAction::ToggleSetting("takeover"),
    );
    b.push_action(
        json!({ "t": "Cat sounds", "toggle": true, "on": state.setting_bool("sound", true), "en": true }),
        MenuAction::ToggleSetting("sound"),
    );

    let kb_idx = b.next_index();
    let cur_kb = state.desktop.kb_sound.clone();
    b.bind_path(vec![kb_idx, 0], MenuAction::SetKbSound("off"));
    b.bind_path(vec![kb_idx, 1], MenuAction::SetKbSound("classic"));
    b.bind_path(vec![kb_idx, 2], MenuAction::SetKbSound("deep"));
    b.bind_path(vec![kb_idx, 3], MenuAction::SetKbSound("crisp"));
    b.bind_path(vec![kb_idx, 4], MenuAction::SetKbSound("soft"));
    let mut kb_sub = vec![
        json!({ "t": "Off", "on": cur_kb == "off", "en": true }),
        json!({ "t": "Classic", "on": cur_kb == "classic", "en": true }),
        json!({ "t": "Deep", "on": cur_kb == "deep", "en": true }),
        json!({ "t": "Crisp", "on": cur_kb == "crisp", "en": true }),
        json!({ "t": "Soft", "on": cur_kb == "soft", "en": true }),
    ];
    if cur_kb == "custom"
        && let Some(ref p) = state.desktop.custom_sound_path
    {
        let name = PathBuf::from(p)
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("Custom")
            .to_string();
        kb_sub.push(json!({ "t": name, "on": true, "en": false }));
    }
    b.bind_path(vec![kb_idx, kb_sub.len()], MenuAction::ChooseCustomKbSound);
    kb_sub.push(json!({ "t": "Choose Audio File…", "en": true }));
    b.push_label(json!({ "t": "Keyboard Sound", "sub": kb_sub }));

    let bg_idx = b.next_index();
    let mut bg_sub: Vec<Value> = Vec::new();
    for (gi, (gname, entries)) in AMBIENT_GROUPS.iter().enumerate() {
        let g_items: Vec<Value> = entries
            .iter()
            .enumerate()
            .map(|(ei, (id, label))| {
                let lv = state.desktop.ambient_levels.get(*id).copied().unwrap_or(0);
                let t = if lv > 0 {
                    format!("{}: {}%", label, lv)
                } else {
                    format!("{}: off", label)
                };
                b.bind_path(vec![bg_idx, gi, ei, 0], MenuAction::SetAmbientOff(id));
                json!({ "t": t, "sub": [{ "t": "Off", "en": true }] })
            })
            .collect();
        bg_sub.push(json!({ "t": gname, "sub": g_items }));
    }
    bg_sub.push(json!({ "sep": true }));
    b.bind_path(
        vec![bg_idx, bg_sub.len()],
        MenuAction::ToggleAmbientFocusOnly,
    );
    bg_sub.push(json!({ "t": "Only during focus sessions", "on": state.desktop.ambient_focus_only, "toggle": true, "en": true }));
    b.bind_path(vec![bg_idx, bg_sub.len()], MenuAction::AmbientAllOff);
    bg_sub.push(json!({ "t": "Turn all off", "en": true }));
    b.push_label(json!({ "t": "Background sounds", "sub": bg_sub }));

    b.push_action(
        json!({ "t": "Start next focus on its own", "toggle": true, "on": state.setting_bool("auto", false), "en": true }),
        MenuAction::ToggleSetting("auto"),
    );
    b.push_action(
        json!({ "t": "Show the key the cat presses", "toggle": true, "on": state.setting_bool("keypop", false), "en": true }),
        MenuAction::ToggleSetting("keypop"),
    );
    b.push_action(
        json!({ "t": "Keyboard shortcuts", "toggle": true, "on": state.desktop.shortcuts, "en": true }),
        MenuAction::ToggleShortcuts,
    );
}
