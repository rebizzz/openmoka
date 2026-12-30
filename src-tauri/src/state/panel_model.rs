use serde_json::{json, Value};
use std::path::PathBuf;

use super::config::{
    AMBIENT_GROUPS, CLOCK_STYLES, COATS, EYEWEAR, HEADWEAR, KB_STYLES, MOUSE_STYLES, NECKWEAR,
};
use super::AppState;

#[derive(Debug, Clone)]
pub enum MenuAction {
    ToggleTimer,
    ResetTimer,
    SkipTimer,
    SetMode(&'static str),
    ToggleShowCat,
    ToggleHideFullscreen,
    SetSize(&'static str),
    MoveCatCorner,
    SetCoat(&'static str),
    SetAccessory(&'static str, &'static str),
    ClearAccessories,
    SetDesk(&'static str, &'static str),
    SetLength(&'static str, u32),
    ApplyPreset(u32, u32, u32),
    SavePreset,
    RemoveCustomPresets,
    ToggleSetting(&'static str),
    SetKbSound(&'static str),
    ChooseCustomKbSound,
    SetAmbientOff(&'static str),
    ToggleAmbientFocusOnly,
    AmbientAllOff,
    ToggleShortcuts,
    ToggleGuard,
    SetGuardStyle(&'static str),
    OpenEditSites,
    SetDailyGoal(u32),
    ToggleOpenAtLogin,
    OpenPermissionHelp(&'static str),
    Quit,
}

/// Constructs panel JSON items alongside their action path index table atomically
/// so section indices and registered routes cannot drift out of sync.
struct MenuBuilder {
    items: Vec<Value>,
    actions: Vec<(Vec<usize>, MenuAction)>,
}

impl MenuBuilder {
    fn new() -> Self {
        Self {
            items: Vec::new(),
            actions: Vec::new(),
        }
    }

    fn push_label(&mut self, item: Value) {
        self.items.push(item);
    }

    fn push_action(&mut self, item: Value, act: MenuAction) {
        let idx = self.items.len();
        self.actions.push((vec![idx], act));
        self.items.push(item);
    }

    fn next_index(&self) -> usize {
        self.items.len()
    }

    fn bind_path(&mut self, path: Vec<usize>, act: MenuAction) {
        self.actions.push((path, act));
    }

    fn finish(self) -> (Value, Vec<(Vec<usize>, MenuAction)>) {
        (Value::Array(self.items), self.actions)
    }
}

pub fn build_panel_model(state: &mut AppState) -> Value {
    let mut b = MenuBuilder::new();

    let mode_label = match state.live.mode.as_str() {
        "short" => "Short break",
        "long" => "Long break",
        _ => "Focus",
    };
    let state_suffix = if state.live.running || state.live.fresh {
        ""
    } else {
        " · paused"
    };
    b.push_label(json!({ "t": format!("{} · {}{}", mode_label, state.live.time, state_suffix) }));

    let go_label = if state.live.running {
        "Pause"
    } else if state.live.fresh {
        "Start"
    } else {
        "Resume"
    };
    b.push_action(
        json!({ "t": go_label, "en": true }),
        MenuAction::ToggleTimer,
    );
    b.push_action(
        json!({ "t": "Reset", "en": !state.live.fresh || state.live.running }),
        MenuAction::ResetTimer,
    );

    let skip_label = if state.live.mode == "focus" {
        "Skip to break"
    } else {
        "Skip to focus"
    };
    b.push_action(
        json!({ "t": skip_label, "en": true }),
        MenuAction::SkipTimer,
    );

    let switch_idx = b.next_index();
    b.bind_path(vec![switch_idx, 0], MenuAction::SetMode("focus"));
    b.bind_path(vec![switch_idx, 1], MenuAction::SetMode("short"));
    b.bind_path(vec![switch_idx, 2], MenuAction::SetMode("long"));
    b.push_label(json!({
        "t": "Switch to",
        "sub": [
            { "t": "Focus", "on": state.live.mode == "focus", "en": true },
            { "t": "Short break", "on": state.live.mode == "short", "en": true },
            { "t": "Long break", "on": state.live.mode == "long", "en": true }
        ]
    }));

    b.push_label(json!({ "sep": true }));

    b.push_action(
        json!({ "t": "Show cat on desktop", "toggle": true, "on": state.desktop.show_cat, "en": true }),
        MenuAction::ToggleShowCat,
    );
    b.push_action(
        json!({ "t": "Hide cat when an app is full screen", "toggle": true, "on": state.desktop.hide_fullscreen, "en": true }),
        MenuAction::ToggleHideFullscreen,
    );

    let size_val = state.setting_str("size", "medium");
    let size_cap = match size_val.as_str() {
        "small" => "Small",
        "large" => "Large",
        _ => "Medium",
    };
    let sz_idx = b.next_index();
    b.bind_path(vec![sz_idx, 0], MenuAction::SetSize("small"));
    b.bind_path(vec![sz_idx, 1], MenuAction::SetSize("medium"));
    b.bind_path(vec![sz_idx, 2], MenuAction::SetSize("large"));
    b.push_label(json!({
        "t": format!("Cat size: {}", size_cap),
        "sub": [
            { "t": "Small", "on": size_val == "small", "en": true },
            { "t": "Medium", "on": size_val == "medium", "en": true },
            { "t": "Large", "on": size_val == "large", "en": true }
        ]
    }));

    b.push_action(
        json!({ "t": "Move cat to bottom-right corner", "en": true }),
        MenuAction::MoveCatCorner,
    );

    let cur_coat = state.setting_str("coat", "black");
    let coat_idx = b.next_index();
    let coat_sub: Vec<Value> = COATS
        .iter()
        .enumerate()
        .map(|(j, (id, name))| {
            b.bind_path(vec![coat_idx, j], MenuAction::SetCoat(id));
            json!({ "t": name, "on": cur_coat == *id, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": "Coat", "sub": coat_sub }));

    for (slot, title, list) in [
        ("headwear", "Headwear", HEADWEAR),
        ("eyewear", "Eyewear", EYEWEAR),
        ("neckwear", "Neckwear", NECKWEAR),
    ] {
        let cur = state.setting_str(slot, "");
        let idx = b.next_index();
        let sub: Vec<Value> = list
            .iter()
            .enumerate()
            .map(|(j, (id, name))| {
                b.bind_path(vec![idx, j], MenuAction::SetAccessory(slot, id));
                json!({ "t": name, "on": cur == *id, "en": true })
            })
            .collect();
        b.push_label(json!({ "t": title, "sub": sub }));
    }

    b.push_action(
        json!({ "t": "Remove all accessories", "en": true }),
        MenuAction::ClearAccessories,
    );

    for (key, title, list) in [
        ("kb", "Keyboard style", KB_STYLES),
        ("mouse", "Mouse style", MOUSE_STYLES),
        ("clock", "Clock style", CLOCK_STYLES),
    ] {
        let cur = state.setting_str(key, "classic");
        let idx = b.next_index();
        let sub: Vec<Value> = list
            .iter()
            .enumerate()
            .map(|(j, (id, name))| {
                b.bind_path(vec![idx, j], MenuAction::SetDesk(key, id));
                json!({ "t": name, "on": cur == *id, "en": true })
            })
            .collect();
        b.push_label(json!({ "t": title, "sub": sub }));
    }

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
        json!({ "t": "Sounds", "toggle": true, "on": state.setting_bool("sound", true), "en": true }),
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
    if cur_kb == "custom" {
        if let Some(ref p) = state.desktop.custom_sound_path {
            let name = PathBuf::from(p)
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or("Custom")
                .to_string();
            kb_sub.push(json!({ "t": name, "on": true, "en": false }));
        }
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

    let g_idx = b.next_index();
    b.bind_path(vec![g_idx, 0], MenuAction::ToggleGuard);
    b.bind_path(vec![g_idx, 2], MenuAction::SetGuardStyle("warn"));
    b.bind_path(vec![g_idx, 3], MenuAction::SetGuardStyle("strict"));
    b.bind_path(vec![g_idx, 4], MenuAction::SetGuardStyle("gentle"));
    b.bind_path(vec![g_idx, 6], MenuAction::OpenEditSites);
    b.push_label(json!({
        "t": "Doom-scroll guard",
        "sub": [
            { "t": "Swat distracting tabs during focus", "toggle": true, "on": state.desktop.guard_enabled, "en": true },
            { "sep": true },
            { "t": "Warn first, then close the tab", "on": state.desktop.guard_style == "warn", "en": true },
            { "t": "Strict: close right away", "on": state.desktop.guard_style == "strict", "en": true },
            { "t": "Gentle: warn only, close nothing", "on": state.desktop.guard_style == "gentle", "en": true },
            { "sep": true },
            { "t": "Edit distracting sites…", "en": true }
        ]
    }));

    let pm_idx = b.next_index();
    b.bind_path(vec![pm_idx, 0], MenuAction::OpenPermissionHelp("input"));
    b.bind_path(vec![pm_idx, 1], MenuAction::OpenPermissionHelp("browser"));
    let acc_title = if state.accessibility_ok {
        "Accessibility".to_string()
    } else {
        "Accessibility (input group or X11 needed for global keys)".to_string()
    };
    b.push_label(json!({
        "t": "Permissions",
        "sub": [
            { "t": acc_title, "on": state.accessibility_ok, "en": true },
            { "t": "Browser control", "on": true, "en": true }
        ]
    }));

    let dg_idx = b.next_index();
    let dg_opts = [2u32, 3, 4, 5, 6, 8, 10, 12];
    let dg = state.desktop.daily_goal;
    let dg_sub: Vec<Value> = dg_opts
        .iter()
        .enumerate()
        .map(|(j, &v)| {
            b.bind_path(vec![dg_idx, j], MenuAction::SetDailyGoal(v));
            json!({ "t": format!("{} sessions", v), "on": dg == v, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": format!("Daily goal: {} sessions", dg), "sub": dg_sub }));

    b.push_action(
        json!({ "t": "Open at login", "toggle": true, "on": state.desktop.open_at_login, "en": true }),
        MenuAction::ToggleOpenAtLogin,
    );
    b.push_label(json!({ "sep": true }));
    b.push_action(
        json!({ "t": "Quit OpenMoka", "en": true }),
        MenuAction::Quit,
    );

    let (model, actions) = b.finish();
    state.menu_actions = actions;
    model
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::state::config::{DesktopConfig, LiveCatState};
    use std::collections::HashMap;

    #[test]
    fn panel_model_contains_all_expected_sections_and_valid_paths() {
        let test_path =
            std::env::temp_dir().join(format!("openmoka-panel-model-{}.json", std::process::id()));
        let mut s = AppState {
            store: HashMap::new(),
            desktop: DesktopConfig::default(),
            live: LiveCatState::default(),
            menu_actions: Vec::new(),
            audio_tx: None,
            cat_hidden_by_fullscreen: false,
            is_dragging: false,
            is_through: false,
            walk_kit: None,
            accessibility_ok: true,
            pending_panel_focus: None,
            config_path: test_path,
        };
        let model = build_panel_model(&mut s);
        let arr = model.as_array().expect("panel model should be array");
        let titles: Vec<&str> = arr
            .iter()
            .filter_map(|v| v.get("t").and_then(|t| t.as_str()))
            .collect();
        for required in [
            "Coat",
            "Headwear",
            "Eyewear",
            "Neckwear",
            "Keyboard style",
            "Mouse style",
            "Clock style",
            "Timer preset",
            "Background sounds",
            "Doom-scroll guard",
            "Quit OpenMoka",
        ] {
            assert!(
                titles.iter().any(|t| t.starts_with(required)),
                "missing menu section: {required}"
            );
        }
        // Every registered path must resolve cleanly inside the emitted tree.
        for (path, _) in &s.menu_actions {
            let mut cur = &model;
            for (depth, &idx) in path.iter().enumerate() {
                let list = if depth == 0 {
                    cur.as_array()
                } else {
                    cur.get("sub").and_then(|x| x.as_array())
                };
                cur = list
                    .and_then(|a| a.get(idx))
                    .unwrap_or_else(|| panic!("invalid menu path {path:?} at depth {depth}"));
            }
        }
    }
}
