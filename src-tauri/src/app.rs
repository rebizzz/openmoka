use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

use crate::ipc::events::{PanelCommand, emit_panel};
use crate::state::{
    AppState, apply_cat_visibility, cat_window_dims, flush_store_on_exit, push_panel_render,
};
use crate::{audio, commands, guard, input, platform, tray};

pub struct SharedState(pub Arc<Mutex<AppState>>);

#[cfg(target_os = "windows")]
const WIN_WEBVIEW_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding";

pub fn open_panel(app: &AppHandle, state: &Arc<Mutex<AppState>>, focus: Option<&str>) {
    state
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .refresh_doctor();

    if let Some(win) = app.get_webview_window("panel") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
        {
            let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
            s.pending_panel_focus = focus.map(|f| f.to_string());
        }
        push_panel_render(app, state);
        match focus {
            Some("task") => emit_panel(app, PanelCommand::FocusTask),
            Some("todo") => emit_panel(app, PanelCommand::FocusTodo),
            _ => {}
        }
        return;
    }

    {
        let mut s = state.lock().unwrap_or_else(|e| e.into_inner());
        s.pending_panel_focus = focus.map(|v| v.to_string());
    }

    let panel_url = match std::env::var("MOKA_PANEL_PAGE") {
        Ok(p) => {
            let page = match p.as_str() {
                "sounds" => "sound",
                "timer" | "stats" | "cat" | "sound" | "guard" | "settings" => p.as_str(),
                _ => "",
            };
            if page.is_empty() {
                "panel.html".to_string()
            } else {
                format!("panel.html?page={page}")
            }
        }
        Err(_) => "panel.html".to_string(),
    };

    let builder = WebviewWindowBuilder::new(app, "panel", WebviewUrl::App(panel_url.into()))
        .title("OpenMoka")
        .inner_size(900.0, 650.0)
        .min_inner_size(740.0, 520.0)
        .resizable(true)
        .decorations(true);
    #[cfg(target_os = "windows")]
    let builder = builder.additional_browser_args(WIN_WEBVIEW_ARGS);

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
    #[cfg(target_os = "macos")]
    let state_for_run = app_state.clone();

    let app_res = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(shared_state) = app.try_state::<SharedState>() {
                open_panel(app, &shared_state.0, None);
            }
        }))
        .manage(shared)
        .invoke_handler(tauri::generate_handler![
            commands::bootstrap,
            commands::pc_message,
            commands::panel_message,
            commands::walk_message,
        ])
        .setup(move |app| {
            let handle = app.handle().clone();

            #[cfg(target_os = "linux")]
            platform::linux::fix_wayland_dpi();

            let audio_tx = audio::spawn_audio_thread();
            {
                let mut s = app_state.lock().unwrap_or_else(|e| e.into_inner());
                s.audio_tx = Some(audio_tx);
            }

            let (w, h) = {
                let s = app_state.lock().unwrap_or_else(|e| e.into_inner());
                cat_window_dims(&s.setting_str("size", "medium"))
            };

            let cat_builder =
                WebviewWindowBuilder::new(&handle, "cat", WebviewUrl::App("index.html".into()))
                    .title("OpenMoka")
                    .inner_size(w, h)
                    .transparent(true)
                    .decorations(false)
                    .always_on_top(true)
                    .skip_taskbar(true)
                    .resizable(false)
                    .shadow(false)
                    .focused(false)
                    .visible(false);
            #[cfg(not(target_os = "linux"))]
            let cat_builder = cat_builder.focusable(false);
            #[cfg(target_os = "windows")]
            let cat_builder = cat_builder.additional_browser_args(WIN_WEBVIEW_ARGS);
            let cat_win = cat_builder.build()?;

            platform::setup_cat_window(&cat_win, &app_state);
            apply_cat_visibility(&handle, &app_state);
            {
                let app_close = handle.clone();
                let state_close = app_state.clone();
                cat_win.on_window_event(move |event| {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        {
                            let mut s = state_close.lock().unwrap_or_else(|e| e.into_inner());
                            if s.desktop.show_cat {
                                s.desktop.show_cat = false;
                                s.save_store();
                            }
                        }
                        if let Some(w) = app_close.get_webview_window("cat") {
                            let _ = w.hide();
                        }
                    }
                });
            }

            let walk_builder =
                WebviewWindowBuilder::new(&handle, "walk", WebviewUrl::App("walk.html".into()))
                    .title("OpenMoka Reach")
                    .transparent(true)
                    .decorations(false)
                    .always_on_top(true)
                    .skip_taskbar(true)
                    .focused(false)
                    .focusable(false)
                    .resizable(false)
                    .shadow(false)
                    .visible(false);
            #[cfg(target_os = "windows")]
            let walk_builder = walk_builder.additional_browser_args(WIN_WEBVIEW_ARGS);
            match walk_builder.build() {
                Ok(walk_win) => {
                    platform::setup_walk_window(&walk_win);
                    let app_close = handle.clone();
                    walk_win.on_window_event(move |event| {
                        if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                            api.prevent_close();
                            guard::cancel_swat(&app_close);
                            if let Some(w) = app_close.get_webview_window("walk") {
                                let _ = w.hide();
                            }
                        }
                    });
                }
                Err(err) => {
                    eprintln!("[walk] failed creating walk overlay window: {err}");
                }
            }

            tray::setup_tray(&handle, &app_state);
            input::start_monitors(handle.clone(), app_state.clone());
            guard::start_guard_loop(handle.clone(), app_state.clone());

            if std::env::args().any(|a| a == "--panel") || std::env::var("MOKA_OPEN_PANEL").is_ok()
            {
                open_panel(&handle, &app_state, None);
            } else {
                let needs_onboarding = !app_state
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .desktop
                    .onboarded;
                if needs_onboarding {
                    open_panel(&handle, &app_state, None);
                }
            }

            Ok(())
        })
        .build(tauri::generate_context!());

    match app_res {
        Ok(app) => app.run(move |app_handle, event| match event {
            tauri::RunEvent::Exit => flush_store_on_exit(app_handle),
            #[cfg(target_os = "macos")]
            tauri::RunEvent::Reopen {
                has_visible_windows,
                ..
            } => {
                if !has_visible_windows {
                    open_panel(app_handle, &state_for_run, None);
                }
            }
            _ => {}
        }),
        Err(err) => {
            eprintln!("OpenMoka failed to run: {err}");
            std::process::exit(1);
        }
    }
}
