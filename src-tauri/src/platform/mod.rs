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

pub fn is_active_window_fullscreen() -> bool {
    #[cfg(target_os = "linux")]
    {
        linux::is_active_window_fullscreen()
    }
    #[cfg(target_os = "windows")]
    {
        windows::is_active_window_fullscreen()
    }
    #[cfg(target_os = "macos")]
    {
        macos::is_active_window_fullscreen()
    }
}

pub fn setup_walk_window(win: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::setup_walk_window(win);
    #[cfg(target_os = "windows")]
    windows::setup_walk_window(win);
    #[cfg(target_os = "macos")]
    let _ = win;
}

pub fn show_walk_overlay(win: &WebviewWindow) {
    #[cfg(target_os = "linux")]
    linux::show_walk_overlay(win);
    #[cfg(target_os = "windows")]
    windows::show_walk_overlay(win);
    #[cfg(target_os = "macos")]
    {
        let _ = win.show();
    }
}

pub fn expand_cat_overlay(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    #[cfg(target_os = "linux")]
    {
        let _ = state;
        linux::expand_cat(win);
    }
    #[cfg(target_os = "windows")]
    {
        let _ = state;
        windows::expand_cat_overlay(win);
    }
    #[cfg(target_os = "macos")]
    {
        let _ = (state, win.set_fullscreen(true));
    }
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
