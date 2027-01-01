use tauri::WebviewWindow;

use gtk::prelude::*;

use super::{is_layer_shell_active, run_on_gtk_main};

const CAT_HITBOX_FRACS: (f64, f64, f64, f64) = (0.10, 0.24, 0.84, 0.74);

pub(super) fn apply_input_region(
    gw: &gtk::ApplicationWindow,
    on: bool,
    keep_cat_hitbox: bool,
    target_w: i32,
    target_h: i32,
) {
    if let Some(gdk_win) = gw.window() {
        let alloc = gw.allocation();
        let w = if target_w > 0 {
            target_w
        } else {
            alloc.width()
        };
        let h = if target_h > 0 {
            target_h
        } else {
            alloc.height()
        };
        if on {
            if keep_cat_hitbox && w > 40 && h > 40 {
                let (fx, fy, fw, fh) = CAT_HITBOX_FRACS;
                let x = (w as f64 * fx) as i32;
                let y = (h as f64 * fy) as i32;
                let hw = (w as f64 * fw) as i32;
                let hh = (h as f64 * fh) as i32;
                let rect = gdk::cairo::RectangleInt::new(x, y, hw.max(1), hh.max(1));
                let region = gdk::cairo::Region::create_rectangle(&rect);
                gdk_win.input_shape_combine_region(&region, 0, 0);
                return;
            }
            let empty = gdk::cairo::Region::create();
            gdk_win.input_shape_combine_region(&empty, 0, 0);
        } else {
            let rect = gdk::cairo::RectangleInt::new(0, 0, w.max(1), h.max(1));
            let full = gdk::cairo::Region::create_rectangle(&rect);
            gdk_win.input_shape_combine_region(&full, 0, 0);
        }
    }
}

pub(super) fn set_through_raw(win: &WebviewWindow, on: bool, keep_cat_hitbox: bool) {
    let win_c = win.clone();
    run_on_gtk_main(win, move || {
        if let Ok(gw) = win_c.gtk_window() {
            apply_input_region(&gw, on, keep_cat_hitbox, 0, 0);
            if !keep_cat_hitbox {
                let _ = win_c.set_ignore_cursor_events(on);
            }
        }
    });
}

pub fn set_through(win: &WebviewWindow, on: bool) {
    set_through_raw(win, on, is_layer_shell_active());
}
