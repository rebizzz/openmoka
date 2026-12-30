use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tauri::AppHandle;

use crate::state::{
    execute_menu_action, open_url, push_panel_render, sync_ambient_to_cat, AppState,
};

pub fn parse_strict_path(raw: &Value) -> Result<Vec<usize>, &'static str> {
    let arr = raw.as_array().ok_or("path must be an array")?;
    if arr.is_empty() || arr.len() > 6 {
        return Err("path length out of bounds");
    }
    let mut out = Vec::with_capacity(arr.len());
    for elem in arr {
        let idx = elem
            .as_u64()
            .and_then(|n| usize::try_from(n).ok())
            .ok_or("path elements must be non-negative integers")?;
        out.push(idx);
    }
    Ok(out)
}

pub fn handle_panel_message(app: &AppHandle, state: &Arc<Mutex<AppState>>, msg: Value) {
    if msg.get("ready").and_then(|v| v.as_bool()).unwrap_or(false) {
        push_panel_render(app, state);
        let focus = state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .pending_panel_focus
            .take();
        if let Some(f) = focus {
            match f.as_str() {
                "task" => crate::app::eval_panel(
                    app,
                    "window.PANEL && PANEL.focusTask && PANEL.focusTask();",
                ),
                "todo" => crate::app::eval_panel(
                    app,
                    "window.PANEL && PANEL.focusTodo && PANEL.focusTodo();",
                ),
                _ => {}
            }
        }
        return;
    }

    if let Some(path_val) = msg.get("path") {
        let path = match parse_strict_path(path_val) {
            Ok(p) => p,
            Err(err) => {
                eprintln!("[ipc/panel] rejected path payload ({err}): {path_val}");
                return;
            }
        };
        let action = {
            let s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.menu_actions
                .iter()
                .find(|(p, _)| *p == path)
                .map(|(_, a)| a.clone())
        };
        match action {
            Some(act) => execute_menu_action(app, state, act),
            None => eprintln!("[ipc/panel] unknown menu path: {path:?}"),
        }
        return;
    }

    if let (Some(k), Some(v)) = (msg.get("set").and_then(|x| x.as_str()), msg.get("value")) {
        let js = format!("window.PC && PC.set({}, {});", json!(k), v);
        crate::app::eval_cat(app, &js);
        return;
    }

    if let Some(task) = msg.get("task").and_then(|v| v.as_str()) {
        let js = format!("window.PC && PC.setTask({});", json!(task));
        crate::app::eval_cat(app, &js);
        return;
    }

    if let Some(done) = msg.get("taskDone").and_then(|v| v.as_bool()) {
        let js = format!("window.PC && PC.answerTask({});", done);
        crate::app::eval_cat(app, &js);
        return;
    }

    if let Some(todo) = msg.get("todo") {
        let js = format!("window.PC && PC.todo({});", todo);
        crate::app::eval_cat(app, &js);
        return;
    }

    if let Some(id) = msg.get("ambient").and_then(|v| v.as_str()) {
        let lv = msg
            .get("level")
            .and_then(|v| v.as_u64())
            .unwrap_or(0)
            .min(100) as u32;
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            if lv == 0 {
                s.desktop.ambient_levels.remove(id);
            } else {
                s.desktop.ambient_levels.insert(id.to_string(), lv);
            }
            s.save_store();
        }
        sync_ambient_to_cat(app, state);
        push_panel_render(app, state);
        return;
    }

    if let Some(mix) = msg.get("ambientMix").and_then(|v| v.as_object()) {
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.desktop.ambient_levels.clear();
            for (k, v) in mix {
                let lv = v.as_u64().unwrap_or(0).min(100) as u32;
                if lv > 0 {
                    s.desktop.ambient_levels.insert(k.clone(), lv);
                }
            }
            s.save_store();
        }
        sync_ambient_to_cat(app, state);
        push_panel_render(app, state);
        return;
    }

    if let Some(sites) = msg.get("guardSites").and_then(|v| v.as_array()) {
        let list: Vec<String> = sites
            .iter()
            .filter_map(|v| v.as_str().map(|s| s.to_string()))
            .collect();
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.set_guard_sites(list);
            s.save_store();
        }
        push_panel_render(app, state);
        return;
    }

    if msg
        .get("refreshDoctor")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        state
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .refresh_doctor();
        push_panel_render(app, state);
        return;
    }

    if let Some(open) = msg.get("open").and_then(|v| v.as_str()) {
        let url = match open {
            "feature" => "https://github.com/rebizzz/openmoka/issues/new?labels=enhancement",
            "bug" => "https://github.com/rebizzz/openmoka/issues/new?labels=bug",
            "help" => "https://github.com/rebizzz/openmoka#readme",
            "site" => "https://github.com/rebizzz/openmoka",
            "releases" => "https://github.com/rebizzz/openmoka/releases",
            "license" => "https://github.com/rebizzz/openmoka/blob/main/LICENSE",
            _ => {
                eprintln!("[ipc/panel] unknown external link id: {open}");
                return;
            }
        };
        open_url(url);
        return;
    }

    eprintln!("[ipc/panel] unrecognized panel_message: {msg}");
}
