#[cfg(target_os = "linux")]
pub mod linux;
#[cfg(any(target_os = "macos", test))]
pub mod macos;
#[cfg(any(target_os = "windows", test))]
pub mod windows;

use std::sync::{Arc, Mutex};
use tauri::WebviewWindow;

use crate::state::AppState;

pub fn setup_cat_window(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    linux::setup_cat_window(win, state);
    #[cfg(target_os = "windows")]
    windows::setup_cat_window(win, state);
    #[cfg(target_os = "macos")]
    macos::setup_cat_window(win, state);
}

pub fn move_cat_corner(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    linux::move_cat_corner(win, state);
    #[cfg(target_os = "windows")]
    windows::move_cat_corner(win, state);
    #[cfg(target_os = "macos")]
    macos::move_cat_corner(win, state);
}

pub fn cat_screen_rect(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) -> (i32, i32, i32, i32) {
    #[cfg(target_os = "linux")]
    {
        linux::cat_screen_rect(win, state)
    }
    #[cfg(target_os = "windows")]
    {
        let _ = state;
        windows::cat_screen_rect(win)
    }
    #[cfg(target_os = "macos")]
    {
        let _ = state;
        macos::cat_screen_rect(win)
    }
}

pub fn is_active_window_fullscreen(cat_win: &WebviewWindow) -> bool {
    #[cfg(target_os = "linux")]
    {
        let _ = cat_win;
        linux::is_active_window_fullscreen()
    }
    #[cfg(target_os = "windows")]
    {
        windows::is_active_window_fullscreen(cat_win)
    }
    #[cfg(target_os = "macos")]
    {
        macos::is_active_window_fullscreen(cat_win)
    }
}

pub fn set_cat_visible(win: &WebviewWindow, visible: bool) {
    #[cfg(target_os = "linux")]
    {
        if visible {
            if let Err(err) = win.show() {
                eprintln!("[visibility] failed showing cat window: {err}");
            }
        } else if let Err(err) = win.hide() {
            eprintln!("[visibility] failed hiding cat window: {err}");
        }
    }
    #[cfg(target_os = "windows")]
    {
        windows::set_cat_visible(win, visible);
    }
    #[cfg(target_os = "macos")]
    {
        if visible {
            if let Err(err) = win.show() {
                eprintln!("[visibility] failed showing cat window: {err}");
            }
        } else if let Err(err) = win.hide() {
            eprintln!("[visibility] failed hiding cat window: {err}");
        }
    }
}

pub fn active_window_rect(cat_win: &WebviewWindow) -> Option<(i32, i32, i32, i32)> {
    #[cfg(target_os = "linux")]
    {
        let _ = cat_win;
        linux::active_window_rect()
    }
    #[cfg(target_os = "windows")]
    {
        windows::active_window_rect(cat_win)
    }
    #[cfg(target_os = "macos")]
    {
        let _ = cat_win;
        macos::active_window_rect()
    }
}

pub fn prepare_walk_overlay(
    walk_win: &WebviewWindow,
    cat_win: &WebviewWindow,
) -> (f64, f64, f64, f64) {
    #[cfg(target_os = "linux")]
    {
        linux::prepare_walk_overlay(walk_win, cat_win)
    }
    #[cfg(target_os = "windows")]
    {
        let _ = cat_win;
        windows::prepare_walk_overlay(walk_win)
    }
    #[cfg(target_os = "macos")]
    {
        let _ = cat_win;
        macos::prepare_walk_overlay(walk_win)
    }
}

pub fn set_typing_focus(win: &WebviewWindow, on: bool) {
    #[cfg(target_os = "linux")]
    {
        linux::set_keyboard_focusable(win, on);
    }
    #[cfg(target_os = "windows")]
    {
        windows::set_typing_focus(win, on);
    }
    #[cfg(target_os = "macos")]
    {
        macos::set_typing_focus(win, on);
    }
}

pub fn persist_cat_position(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    {
        linux::persist_cat_position(win, state);
    }
    #[cfg(target_os = "windows")]
    {
        windows::persist_cat_position(win, state);
    }
    #[cfg(target_os = "macos")]
    {
        macos::persist_cat_position(win, state);
    }
}

pub fn setup_walk_window(win: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::setup_walk_window(win);
    #[cfg(target_os = "windows")]
    windows::setup_walk_window(win);
    #[cfg(target_os = "macos")]
    macos::setup_walk_window(win);
}

pub fn show_walk_overlay(win: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::show_walk_overlay(win);
    #[cfg(target_os = "windows")]
    windows::show_walk_overlay(win);
    #[cfg(target_os = "macos")]
    macos::show_walk_overlay(win);
}

pub fn expand_cat_overlay(win: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::expand_cat(win);
    #[cfg(target_os = "windows")]
    windows::expand_cat_overlay(win);
    #[cfg(target_os = "macos")]
    macos::expand_cat_overlay(win);
}

pub fn compact_cat_overlay(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    linux::compact_cat(win, state);
    #[cfg(target_os = "windows")]
    windows::compact_cat_overlay(win, state);
    #[cfg(target_os = "macos")]
    {
        let _ = win.set_fullscreen(false);
        macos::move_cat_corner(win, state);
    }
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    #[cfg(target_os = "linux")]
    {
        linux::autostart::set_autostart(enable)
    }
    #[cfg(target_os = "windows")]
    {
        windows::autostart::set_autostart(enable)
    }
    #[cfg(target_os = "macos")]
    {
        macos::autostart::set_autostart(enable)
    }
}
