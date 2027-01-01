mod appearance;
mod builder;
mod system;
mod timer;

use serde_json::{Value, json};

use super::AppState;
pub use builder::MenuAction;
use builder::MenuBuilder;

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
    b.push_label(json!({
        "t": format!("{} · {}{}", mode_label, state.live.time, state_suffix),
        "total": state.live.total
    }));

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

    appearance::build_appearance(&mut b, state);
    timer::build_timer(&mut b, state);
    system::build_system(&mut b, state);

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
            last_ambient: None,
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
