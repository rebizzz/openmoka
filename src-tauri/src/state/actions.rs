use serde_json::Value;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};

use super::AppState;
use super::panel_model::MenuAction;
use super::visibility::{
    apply_cat_size, apply_cat_visibility, push_panel_render, sync_ambient_to_cat,
};
use crate::ipc::events::{CatCommand, PanelCommand, emit_cat, emit_panel};
use crate::platform;

fn update_pc_setting(state: &Arc<Mutex<AppState>>, key: &str, value: Value) {
    let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
    let mut settings = s.pc_settings();
    if let Some(map) = settings.as_object_mut() {
        map.insert(key.to_string(), value);
        s.store.insert("pc-settings".into(), settings.to_string());
        s.save_store();
    }
}

pub fn execute_menu_action(app: &AppHandle, state: &Arc<Mutex<AppState>>, act: MenuAction) {
    match act {
        MenuAction::ToggleTimer => emit_cat(app, CatCommand::ToggleTimer),
        MenuAction::ResetTimer => emit_cat(app, CatCommand::ResetTimer),
        MenuAction::SkipTimer => emit_cat(app, CatCommand::SkipTimer),
        MenuAction::SetMode(m) => emit_cat(
            app,
            CatCommand::SetMode {
                mode: m.to_string(),
            },
        ),
        MenuAction::ToggleShowCat => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.show_cat = !s.desktop.show_cat;
                s.save_store();
            }
            apply_cat_visibility(app, state);
            push_panel_render(app, state);
        }
        MenuAction::ToggleHideFullscreen => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.hide_fullscreen = !s.desktop.hide_fullscreen;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::SetSize(sz) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let mut settings = s.pc_settings();
                if let Some(map) = settings.as_object_mut() {
                    map.insert("size".into(), Value::String(sz.to_string()));
                    s.store.insert("pc-settings".into(), settings.to_string());
                    s.save_store();
                }
            }
            apply_cat_size(app, state, sz);
            emit_cat(
                app,
                CatCommand::Set {
                    key: "size".into(),
                    value: Value::String(sz.to_string()),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SetTheme(theme) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                let mut settings = s.pc_settings();
                if let Some(map) = settings.as_object_mut() {
                    map.insert("theme".into(), Value::String(theme.to_string()));
                    s.store.insert("pc-settings".into(), settings.to_string());
                    s.save_store();
                }
            }
            emit_cat(
                app,
                CatCommand::Set {
                    key: "theme".into(),
                    value: Value::String(theme.to_string()),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::MoveCatCorner => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.cat_margin_right = 24;
                s.desktop.cat_margin_bottom = 24;
                s.save_store();
            }
            if let Some(win) = app.get_webview_window("cat") {
                platform::move_cat_corner(&win, state);
            }
        }
        MenuAction::SetCoat(c) => {
            update_pc_setting(state, "coat", Value::String(c.to_string()));
            emit_cat(
                app,
                CatCommand::Coat {
                    coat: c.to_string(),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SetAccessory(slot, val) => {
            update_pc_setting(state, slot, Value::String(val.to_string()));
            emit_cat(
                app,
                CatCommand::Accessory {
                    slot: slot.to_string(),
                    value: val.to_string(),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::ClearAccessories => {
            for slot in ["headwear", "eyewear", "neckwear"] {
                update_pc_setting(state, slot, Value::String(String::new()));
            }
            emit_cat(
                app,
                CatCommand::Accessory {
                    slot: "clear".into(),
                    value: String::new(),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SetDesk(k, v) => {
            update_pc_setting(state, k, Value::String(v.to_string()));
            emit_cat(
                app,
                CatCommand::Set {
                    key: k.to_string(),
                    value: Value::String(v.to_string()),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SetLength(k, v) => {
            update_pc_setting(state, k, Value::from(v));
            emit_cat(
                app,
                CatCommand::Set {
                    key: k.to_string(),
                    value: Value::from(v),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::ApplyPreset(f, s, l) => {
            update_pc_setting(state, "focus", Value::from(f));
            update_pc_setting(state, "short", Value::from(s));
            update_pc_setting(state, "long", Value::from(l));
            emit_cat(
                app,
                CatCommand::Preset {
                    focus: f,
                    short: s,
                    long: l,
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SavePreset => {
            {
                let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
                let f = st.setting_u32("focus", 25);
                let s = st.setting_u32("short", 5);
                let l = st.setting_u32("long", 15);
                let name = format!("Custom {}", st.desktop.custom_presets.len() + 1);
                st.desktop.custom_presets.push((name, f, s, l));
                st.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::RemoveCustomPresets => {
            {
                let mut st = state.lock().unwrap_or_else(|e| e.into_inner());
                st.desktop.custom_presets.clear();
                st.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleSetting(k) => {
            let default_on = !matches!(k, "auto" | "keypop");
            let cur = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.setting_bool(k, default_on)
            };
            update_pc_setting(state, k, Value::Bool(!cur));
            emit_cat(
                app,
                CatCommand::Set {
                    key: k.to_string(),
                    value: Value::Bool(!cur),
                },
            );
            push_panel_render(app, state);
        }
        MenuAction::SetKbSound(id) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.kb_sound = id.to_string();
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ChooseCustomKbSound => {
            let app_c = app.clone();
            let state_c = state.clone();
            std::thread::spawn(move || {
                let (tx, rx) = std::sync::mpsc::sync_channel(1);
                let dialog_app = app_c.clone();
                if let Err(err) = dialog_app.run_on_main_thread(move || {
                    let picked = rfd::FileDialog::new()
                        .add_filter("Audio", crate::audio::AUDIO_EXTENSIONS)
                        .pick_file();
                    let _ = tx.send(picked);
                }) {
                    eprintln!("[audio] failed scheduling file picker on main thread: {err}");
                    return;
                }
                if let Ok(Some(path)) = rx.recv() {
                    match crate::audio::validate_custom_audio(&path) {
                        Ok(()) => {
                            let p_str = path.to_string_lossy().to_string();
                            {
                                let mut s = state_c.lock().unwrap_or_else(|e| e.into_inner());
                                s.desktop.kb_sound = "custom".into();
                                s.desktop.custom_sound_path = Some(p_str);
                                s.save_store();
                            }
                            push_panel_render(&app_c, &state_c);
                        }
                        Err(err) => {
                            eprintln!("[audio] rejected custom sound {}: {err}", path.display());
                        }
                    }
                }
            });
        }
        MenuAction::SetAmbientOff(id) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_levels.remove(id);
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::ToggleAmbientFocusOnly => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_focus_only = !s.desktop.ambient_focus_only;
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::AmbientAllOff => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.ambient_levels.clear();
                s.save_store();
            }
            sync_ambient_to_cat(app, state);
            push_panel_render(app, state);
        }
        MenuAction::ToggleShortcuts => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.shortcuts = !s.desktop.shortcuts;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleGuard => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.guard_enabled = !s.desktop.guard_enabled;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::SetGuardStyle(st) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.guard_style = st.to_string();
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::OpenEditSites => {
            emit_panel(app, PanelCommand::OpenSitesEditor);
        }
        MenuAction::SetDailyGoal(n) => {
            {
                let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
                s.desktop.daily_goal = n;
                s.save_store();
            }
            push_panel_render(app, state);
        }
        MenuAction::ToggleOpenAtLogin => {
            let target = !state
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .desktop
                .open_at_login;
            let app_c = app.clone();
            let state_c = state.clone();
            if let Err(err) = std::thread::Builder::new()
                .name("openmoka-autostart".into())
                .spawn(move || match platform::set_autostart(target) {
                    Ok(()) => {
                        {
                            let mut s = state_c.lock().unwrap_or_else(|e| e.into_inner());
                            s.desktop.open_at_login = target;
                            s.save_store();
                        }
                        push_panel_render(&app_c, &state_c);
                    }
                    Err(err) => {
                        eprintln!("[autostart] failed updating open_at_login={target}: {err}");
                    }
                })
            {
                eprintln!("[autostart] failed spawning autostart worker: {err}");
            }
        }
        MenuAction::OpenPermissionHelp(kind) => emit_panel(
            app,
            PanelCommand::ShowPermHelp {
                kind: kind.to_string(),
            },
        ),
        MenuAction::Quit => {
            app.exit(0);
        }
    }
}
