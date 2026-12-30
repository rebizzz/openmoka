#![allow(unsafe_code)]

//! Foreign GDK-to-Wayland handle extraction isolated to the GTK main thread.

use gdk::prelude::SeatExt;
use gtk::glib;
use gtk::glib::translate::ToGlibPtr;
use wayland_backend::client::ObjectId;
use wayland_backend::sys::client::Backend;
use wayland_client::protocol::wl_pointer::WlPointer;
use wayland_client::{Connection, Proxy};

pub fn is_gdk_wayland_display(disp: &gdk::Display) -> bool {
    debug_assert!(gtk::is_initialized_main_thread());
    // SAFETY: `disp` is a live GTK-main-thread `GdkDisplay` wrapper.
    unsafe {
        let ptr: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
        let ty = gdk_wayland_sys::gdk_wayland_display_get_type();
        glib::gobject_ffi::g_type_check_instance_is_a(ptr as *mut _, ty) != 0
    }
}

pub fn foreign_wayland_connection(disp: &gdk::Display) -> Option<Connection> {
    debug_assert!(gtk::is_initialized_main_thread());
    if !is_gdk_wayland_display(disp) {
        return None;
    }
    // SAFETY: `disp` was verified as `GdkWaylandDisplay`; `wl_display` outlives
    // the GTK main loop for the process lifetime.
    unsafe {
        let gdk_disp: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
        let wl_disp = gdk_wayland_sys::gdk_wayland_display_get_wl_display(
            gdk_disp as *mut gdk_wayland_sys::GdkWaylandDisplay,
        );
        if wl_disp.is_null() {
            return None;
        }
        let backend = Backend::from_foreign_display(wl_disp as *mut _);
        Some(Connection::from_backend(backend))
    }
}

pub fn acquire_wl_pointer(conn: &Connection) -> Option<WlPointer> {
    debug_assert!(gtk::is_initialized_main_thread());
    let disp = gdk::Display::default()?;
    if !is_gdk_wayland_display(&disp) {
        return None;
    }
    let seat = disp.default_seat()?;
    let ptr_dev = seat.pointer()?;
    // SAFETY: `ptr_dev` is the live pointer device on a verified `GdkWaylandDisplay`.
    unsafe {
        let dev_ptr: *mut gdk::ffi::GdkDevice = ptr_dev.to_glib_none().0;
        let wl_ptr = gdk_wayland_sys::gdk_wayland_device_get_wl_pointer(
            dev_ptr as *mut gdk_wayland_sys::GdkWaylandDevice,
        );
        if wl_ptr.is_null() {
            return None;
        }
        let id = ObjectId::from_ptr(WlPointer::interface(), wl_ptr as *mut _).ok()?;
        WlPointer::from_id(conn, id).ok()
    }
}
