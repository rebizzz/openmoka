use std::sync::{Arc, Mutex};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Wry};

use crate::state::{self, AppState, MenuAction};

static TRAY_TOGGLE_ITEM: Mutex<Option<MenuItem<Wry>>> = Mutex::new(None);

pub fn setup_tray(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (
        Ok(open_item),
        Ok(toggle_item),
        Ok(reset_item),
        Ok(skip_item),
        Ok(cat_item),
        Ok(sep),
        Ok(quit_item),
    ) = (
        MenuItem::with_id(app, "open", "Open OpenMoka", true, None::<&str>),
        MenuItem::with_id(app, "toggle", "Start", true, None::<&str>),
        MenuItem::with_id(app, "reset", "Reset Timer", true, None::<&str>),
        MenuItem::with_id(app, "skip", "Skip", true, None::<&str>),
        MenuItem::with_id(app, "showcat", "Show / Hide Cat", true, None::<&str>),
        PredefinedMenuItem::separator(app),
        MenuItem::with_id(app, "quit", "Quit OpenMoka", true, None::<&str>),
    )
    else {
        eprintln!("[tray] failed creating tray menu items");
        return;
    };

    let Ok(menu) = Menu::with_items(
        app,
        &[
            &open_item,
            &toggle_item,
            &reset_item,
            &skip_item,
            &cat_item,
            &sep,
            &quit_item,
        ],
    ) else {
        eprintln!("[tray] failed creating tray menu");
        return;
    };

    *TRAY_TOGGLE_ITEM.lock().unwrap_or_else(|e| e.into_inner()) = Some(toggle_item);

    let state_menu = state.clone();
    let state_click = state.clone();

    let mut builder = TrayIconBuilder::with_id("main")
        .menu(&menu)
        .tooltip("OpenMoka")
        .on_menu_event(move |app, event| match event.id.as_ref() {
            "open" => crate::app::open_panel(app, &state_menu, None),
            "toggle" => state::execute_menu_action(app, &state_menu, MenuAction::ToggleTimer),
            "reset" => state::execute_menu_action(app, &state_menu, MenuAction::ResetTimer),
            "skip" => state::execute_menu_action(app, &state_menu, MenuAction::SkipTimer),
            "showcat" => state::execute_menu_action(app, &state_menu, MenuAction::ToggleShowCat),
            "quit" => state::execute_menu_action(app, &state_menu, MenuAction::Quit),
            _ => {}
        })
        .on_tray_icon_event(move |tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                crate::app::open_panel(tray.app_handle(), &state_click, None);
            }
        });

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    if let Err(err) = builder.build(app) {
        eprintln!("[tray] failed building tray icon: {err}");
    }
}

pub fn update_tray_title(app: &AppHandle, state: &Arc<Mutex<AppState>>) {
    let (tip, toggle_label) = {
        let s = state.lock().unwrap_or_else(|e| e.into_inner());
        let mode = match s.live.mode.as_str() {
            "short" => "Short break",
            "long" => "Long break",
            _ => "Focus",
        };
        let label = if s.live.running {
            "Pause"
        } else if s.live.fresh {
            "Start"
        } else {
            "Resume"
        };
        let tip = if s.live.running {
            format!("OpenMoka · {} {}", mode, s.live.time)
        } else {
            format!("OpenMoka · {} {} (paused)", mode, s.live.time)
        };
        (tip, label)
    };
    if let Some(item) = TRAY_TOGGLE_ITEM
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .as_ref()
        && let Err(err) = item.set_text(toggle_label)
    {
        eprintln!("[tray] failed updating toggle label: {err}");
    }
    if let Some(tray) = app.tray_by_id("main") {
        #[cfg(not(target_os = "linux"))]
        {
            let _ = &tray;
            if let Err(err) = tray.set_tooltip(Some(&tip)) {
                eprintln!("[tray] failed updating tooltip: {err}");
            }
        }
        #[cfg(target_os = "linux")]
        {
            let _ = (&tray, &tip);
        }
        #[cfg(target_os = "macos")]
        {
            let title = {
                let s = state.lock().unwrap_or_else(|e| e.into_inner());
                if s.live.running {
                    format!(" {}", s.live.time)
                } else {
                    String::new()
                }
            };
            if let Err(err) = tray.set_title(Some(&title)) {
                eprintln!("[tray] failed updating status title: {err}");
            }
        }
    }
}
