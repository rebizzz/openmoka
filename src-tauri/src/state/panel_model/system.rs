use serde_json::{Value, json};

use super::builder::{MenuAction, MenuBuilder};
use crate::state::AppState;
use crate::state::config::THEMES;

pub(super) fn build_system(b: &mut MenuBuilder, state: &AppState) {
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

    let cur_theme = state.setting_str("theme", "midnight");
    let th_idx = b.next_index();
    let th_sub: Vec<Value> = THEMES
        .iter()
        .enumerate()
        .map(|(j, (id, name))| {
            b.bind_path(vec![th_idx, j], MenuAction::SetTheme(id));
            json!({ "t": name, "on": cur_theme == *id, "en": true })
        })
        .collect();
    b.push_label(json!({ "t": "Theme", "sub": th_sub }));

    b.push_label(json!({ "sep": true }));
    b.push_action(
        json!({ "t": "Quit OpenMoka", "en": true }),
        MenuAction::Quit,
    );
}
