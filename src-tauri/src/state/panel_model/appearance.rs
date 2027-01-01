use serde_json::{Value, json};

use super::builder::{MenuAction, MenuBuilder};
use crate::state::AppState;
use crate::state::config::{
    CLOCK_STYLES, COATS, EYEWEAR, HEADWEAR, KB_STYLES, MOUSE_STYLES, NECKWEAR,
};

pub(super) fn build_appearance(b: &mut MenuBuilder, state: &AppState) {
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
}
