mod audio;
mod guard;
mod input;
mod state;
mod tray;

#[cfg(target_os = "linux")]
mod layer_shell_linux;
#[cfg(target_os = "linux")]
mod platform_linux;
#[cfg(target_os = "macos")]
mod platform_mac;
#[cfg(target_os = "windows")]
mod platform_win;
#[cfg(target_os = "linux")]
mod wayland_drag;

use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

pub use state::AppState;

pub struct SharedState(pub Arc<Mutex<AppState>>);

#[tauri::command]
fn get_store(state: tauri::State<'_, SharedState>) -> serde_json::Value {
    let guard = state.0.lock().unwrap_or_else(|e| e.into_inner());
    serde_json::to_value(&guard.store).unwrap_or_default()
}

#[tauri::command]
fn pc_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: serde_json::Value) {
    state::handle_pc_message(&app, &state.0, msg);
}

#[tauri::command]
fn panel_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: serde_json::Value) {
    state::handle_panel_message(&app, &state.0, msg);
}

#[tauri::command]
fn walk_message(app: AppHandle, state: tauri::State<'_, SharedState>, msg: serde_json::Value) {
    state::handle_walk_message(&app, &state.0, msg);
}

#[tauri::command]
fn save_guard_sites(app: AppHandle, state: tauri::State<'_, SharedState>, sites: Vec<String>) {
    {
        let mut s = state.0.lock().unwrap_or_else(|e| e.into_inner());
        s.set_guard_sites(sites);
        s.save_store();
    }
    state::push_panel_render(&app, &state.0);
}

#[tauri::command]
fn get_guard_sites(state: tauri::State<'_, SharedState>) -> Vec<String> {
    let s = state.0.lock().unwrap_or_else(|e| e.into_inner());
    s.guard_sites()
}

pub fn eval_cat(app: &AppHandle, js: &str) {
    if let Some(win) = app.get_webview_window("cat") {
        let _ = win.eval(js);
    }
}

pub fn eval_panel(app: &AppHandle, js: &str) {
    if let Some(win) = app.get_webview_window("panel") {
        let _ = win.eval(js);
    }
}

pub fn eval_walk(app: &AppHandle, js: &str) {
    if let Some(win) = app.get_webview_window("walk") {
        let _ = win.eval(js);
    }
}

pub fn open_panel(app: &AppHandle, state: &Arc<Mutex<AppState>>, focus: Option<&str>) {
    state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .refresh_doctor();

    if let Some(win) = app.get_webview_window("panel") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        state::push_panel_render(app, state);
        if let Some(f) = focus {
            let js = match f {
                "task" => "window.PANEL && PANEL.focusTask && PANEL.focusTask();",
                "todo" => "window.PANEL && PANEL.focusTodo && PANEL.focusTodo();",
                _ => "",
            };
            if !js.is_empty() {
                let _ = win.eval(js);
            }
        }
        return;
    }

    let focus_owned = focus.map(|s| s.to_string());
    {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.pending_panel_focus = focus_owned;
    }

    let panel_url = match std::env::var("MOKA_PANEL_PAGE") {
        Ok(p)
            if matches!(
                p.as_str(),
                "timer" | "stats" | "cat" | "sounds" | "guard" | "settings"
            ) =>
        {
            format!("panel.html?page={p}")
        }
        _ => "panel.html".to_string(),
    };

    let builder = WebviewWindowBuilder::new(app, "panel", WebviewUrl::App(panel_url.into()))
        .title("OpenMoka")
        .inner_size(900.0, 650.0)
        .min_inner_size(740.0, 520.0)
        .resizable(true)
        .decorations(true);

    match builder.build() {
        Ok(win) => {
            let app_clone = app.clone();
            win.on_window_event(move |event| {
                if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    if let Some(w) = app_clone.get_webview_window("panel") {
                        let _ = w.hide();
                    }
                }
            });
        }
        Err(err) => {
            eprintln!("[panel] failed creating panel window: {err}");
        }
    }
}

pub fn run() {
    let app_state = Arc::new(Mutex::new(AppState::load()));
    let shared = SharedState(app_state.clone());

    let app_res = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(shared_state) = app.try_state::<SharedState>() {
                open_panel(app, &shared_state.0, None);
            }
        }))
        .manage(shared)
        .invoke_handler(tauri::generate_handler![
            get_store,
            pc_message,
            panel_message,
            walk_message,
            save_guard_sites,
            get_guard_sites,
        ])
        .setup(move |app| {
            let handle = app.handle().clone();

            #[cfg(target_os = "linux")]
            platform_linux::fix_wayland_dpi();

            let audio_tx = audio::spawn_audio_thread(&handle);
            {
                let mut s = app_state.lock().unwrap_or_else(|e| e.into_inner());
                s.audio_tx = Some(audio_tx);
            }

            let store_json = {
                let s = app_state.lock().unwrap_or_else(|e| e.into_inner());
                serde_json::to_string(&s.store).unwrap_or_else(|_| "{}".to_string())
            };
            let init_js = format!(
                "window.__PC_DESKTOP = true; window.__PC_STORE = {}; window.__AMB_BASE = 'sounds/ambient/';",
                store_json
            );

            let (w, h) = {
                let s = app_state.lock().unwrap_or_else(|e| e.into_inner());
                match s.setting_str("size", "medium").as_str() {
                    "small" => (192.0, 189.0),
                    "large" => (300.0, 295.0),
                    _ => (240.0, 236.0),
                }
            };

            let show_cat = app_state.lock().unwrap_or_else(|e| e.into_inner()).desktop.show_cat;
            let cat_win = WebviewWindowBuilder::new(&handle, "cat", WebviewUrl::App("index.html".into()))
                .title("OpenMoka")
                .inner_size(w, h)
                .transparent(true)
                .decorations(false)
                .always_on_top(true)
                .skip_taskbar(true)
                .resizable(false)
                .shadow(false)
                .visible(false)
                .initialization_script(&init_js)
                .build()?;

            #[cfg(target_os = "linux")]
            platform_linux::setup_cat_window(&cat_win, &app_state);
            #[cfg(target_os = "windows")]
            platform_win::setup_cat_window(&cat_win, &app_state);
            #[cfg(target_os = "macos")]
            platform_mac::setup_cat_window(&cat_win, &app_state);
            if show_cat {
                let _ = cat_win.show();
            }

            let walk_builder = WebviewWindowBuilder::new(&handle, "walk", WebviewUrl::App("walk.html".into()))
                .title("OpenMoka Reach")
                .transparent(true)
                .decorations(false)
                .always_on_top(true)
                .skip_taskbar(true)
                .focused(false)
                .resizable(false)
                .shadow(false)
                .visible(false);
            match walk_builder.build() {
                Ok(_walk_win) => {
                    #[cfg(target_os = "linux")]
                    platform_linux::setup_walk_window(&_walk_win);
                }
                Err(err) => {
                    eprintln!("[walk] failed creating walk overlay window: {err}");
                }
            }

            tray::setup_tray(&handle, &app_state);
            input::start_monitors(handle.clone(), app_state.clone());
            guard::start_guard_loop(handle.clone(), app_state.clone());

            if std::env::args().any(|a| a == "--panel") || std::env::var("MOKA_OPEN_PANEL").is_ok() {
                open_panel(&handle, &app_state, None);
            }

            Ok(())
        })
        .build(tauri::generate_context!());

    match app_res {
        Ok(app) => app.run(|app_handle, event| {
            if let tauri::RunEvent::Exit = event {
                state::flush_store_on_exit(app_handle);
            }
        }),
        Err(err) => {
            eprintln!("OpenMoka failed to run: {err}");
            std::process::exit(1);
        }
    }
}
