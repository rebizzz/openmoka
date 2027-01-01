//! Isolated `libloading` FFI wrapper for `gtk-layer-shell`.
//!
//! All calls are confined to the GTK main thread (`gtk::is_initialized_main_thread()`),
//! stored in `thread_local!` storage without `Send`/`Sync` claims. Only functions
//! touching raw FFI pointers permit `unsafe_code`.

use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::*;
use std::cell::RefCell;
use std::ffi::c_void;
use std::sync::atomic::{AtomicBool, Ordering};

/// Matches `GtkLayerShellLayer` in `gtk-layer-shell.h`.
#[repr(i32)]
#[derive(Clone, Copy)]
enum Layer {
    Overlay = 3,
}

/// Matches `GtkLayerShellEdge` in `gtk-layer-shell.h`.
#[repr(i32)]
#[derive(Clone, Copy)]
enum Edge {
    Left = 0,
    Right = 1,
    Top = 2,
    Bottom = 3,
}

/// Matches `GtkLayerShellKeyboardMode` in `gtk-layer-shell.h`.
#[repr(i32)]
#[derive(Clone, Copy)]
enum KeyboardMode {
    None = 0,
    OnDemand = 2,
}

struct LayerShellFns {
    _lib: libloading::Library,
    init_for_window: unsafe extern "C" fn(*mut c_void),
    set_layer: unsafe extern "C" fn(*mut c_void, i32),
    set_anchor: unsafe extern "C" fn(*mut c_void, i32, i32),
    set_margin: unsafe extern "C" fn(*mut c_void, i32, i32),
    set_exclusive_zone: unsafe extern "C" fn(*mut c_void, i32),
    set_keyboard_mode: unsafe extern "C" fn(*mut c_void, i32),
    set_namespace: unsafe extern "C" fn(*mut c_void, *const i8),
    set_monitor: Option<unsafe extern "C" fn(*mut c_void, *mut c_void)>,
}

thread_local! {
    static LAYER_SHELL_FNS: RefCell<Option<Option<LayerShellFns>>> = const { RefCell::new(None) };
}

static LAYER_SHELL_ACTIVE: AtomicBool = AtomicBool::new(false);

fn is_gdk_wayland_display() -> bool {
    gdk::Display::default()
        .map(|disp| disp.type_().name() == "GdkWaylandDisplay")
        .unwrap_or(false)
}

#[allow(unsafe_code)]
fn load_layer_shell() -> Option<LayerShellFns> {
    if !gtk::is_initialized_main_thread() {
        return None;
    }
    let wayland_env = std::env::var("WAYLAND_DISPLAY")
        .map(|v| !v.is_empty())
        .unwrap_or(false);
    if !wayland_env || !is_gdk_wayland_display() {
        return None;
    }

    // SAFETY: Loading `libgtk-layer-shell.so` on the GTK main thread after confirming
    // `GdkWaylandDisplay`. Symbol signatures match upstream `gtk-layer-shell.h`.
    unsafe {
        let lib = libloading::Library::new("libgtk-layer-shell.so.0")
            .or_else(|_| libloading::Library::new("libgtk-layer-shell.so"))
            .ok()?;
        let is_supported: unsafe extern "C" fn() -> i32 =
            *lib.get(b"gtk_layer_is_supported\0").ok()?;
        if is_supported() == 0 {
            return None;
        }
        let init_for_window = *lib.get(b"gtk_layer_init_for_window\0").ok()?;
        let set_layer = *lib.get(b"gtk_layer_set_layer\0").ok()?;
        let set_anchor = *lib.get(b"gtk_layer_set_anchor\0").ok()?;
        let set_margin = *lib.get(b"gtk_layer_set_margin\0").ok()?;
        let set_exclusive_zone = *lib.get(b"gtk_layer_set_exclusive_zone\0").ok()?;
        let set_keyboard_mode = *lib.get(b"gtk_layer_set_keyboard_mode\0").ok()?;
        let set_namespace = *lib.get(b"gtk_layer_set_namespace\0").ok()?;
        let set_monitor = lib
            .get::<unsafe extern "C" fn(*mut c_void, *mut c_void)>(b"gtk_layer_set_monitor\0")
            .ok()
            .map(|sym| *sym);
        Some(LayerShellFns {
            _lib: lib,
            init_for_window,
            set_layer,
            set_anchor,
            set_margin,
            set_exclusive_zone,
            set_keyboard_mode,
            set_namespace,
            set_monitor,
        })
    }
}

fn with_layer_shell<R>(f: impl FnOnce(&LayerShellFns) -> R) -> Option<R> {
    debug_assert!(
        gtk::is_initialized_main_thread(),
        "gtk-layer-shell called off the GTK main thread"
    );
    if !gtk::is_initialized_main_thread() {
        return None;
    }
    LAYER_SHELL_FNS.with(|cell| {
        let mut slot = cell.borrow_mut();
        if slot.is_none() {
            gdk::Display::default()?;
            let loaded = load_layer_shell();
            LAYER_SHELL_ACTIVE.store(loaded.is_some(), Ordering::Relaxed);
            *slot = Some(loaded);
        }
        slot.as_ref().and_then(|opt| opt.as_ref()).map(f)
    })
}

fn gtk_win_ptr(gw: &gtk::ApplicationWindow) -> *mut c_void {
    let w: &gtk::Window = gw.upcast_ref();
    let ptr: *mut gtk::ffi::GtkWindow = w.to_glib_none().0;
    ptr as *mut c_void
}

pub fn is_active() -> bool {
    if LAYER_SHELL_ACTIVE.load(Ordering::Relaxed) {
        return true;
    }
    if gtk::is_initialized_main_thread() {
        return with_layer_shell(|_| ()).is_some();
    }
    false
}

#[allow(unsafe_code)]
pub fn setup_cat_layer(gw: &gtk::ApplicationWindow, cw: i32, ch: i32, mr: i32, mb: i32) -> bool {
    with_layer_shell(|ls| {
        gw.set_size_request(cw, ch);
        gw.set_default_size(cw, ch);
        let ptr = gtk_win_ptr(gw);
        let ns = b"openmoka-cat\0";
        // SAFETY: Called on GTK main thread with a live `GtkApplicationWindow` pointer.
        unsafe {
            (ls.init_for_window)(ptr);
            (ls.set_layer)(ptr, Layer::Overlay as i32);
            (ls.set_exclusive_zone)(ptr, -1);
            (ls.set_keyboard_mode)(ptr, KeyboardMode::None as i32);
            (ls.set_namespace)(ptr, ns.as_ptr() as *const i8);
            (ls.set_anchor)(ptr, Edge::Right as i32, 1);
            (ls.set_anchor)(ptr, Edge::Bottom as i32, 1);
            (ls.set_anchor)(ptr, Edge::Left as i32, 0);
            (ls.set_anchor)(ptr, Edge::Top as i32, 0);
            (ls.set_margin)(ptr, Edge::Right as i32, mr);
            (ls.set_margin)(ptr, Edge::Bottom as i32, mb);
        }
    })
    .is_some()
}

#[allow(unsafe_code)]
pub fn setup_walk_layer(gw: &gtk::ApplicationWindow) -> bool {
    with_layer_shell(|ls| {
        let ptr = gtk_win_ptr(gw);
        let ns = b"openmoka-walk\0";
        // SAFETY: Called on GTK main thread with a live `GtkApplicationWindow` pointer.
        unsafe {
            (ls.init_for_window)(ptr);
            (ls.set_layer)(ptr, Layer::Overlay as i32);
            (ls.set_exclusive_zone)(ptr, -1);
            (ls.set_keyboard_mode)(ptr, KeyboardMode::None as i32);
            (ls.set_namespace)(ptr, ns.as_ptr() as *const i8);
            (ls.set_anchor)(ptr, Edge::Left as i32, 1);
            (ls.set_anchor)(ptr, Edge::Right as i32, 1);
            (ls.set_anchor)(ptr, Edge::Top as i32, 1);
            (ls.set_anchor)(ptr, Edge::Bottom as i32, 1);
        }
    })
    .is_some()
}

#[allow(unsafe_code)]
pub fn set_margins(gw: &gtk::ApplicationWindow, mr: i32, mb: i32) {
    let _ = with_layer_shell(|ls| {
        let ptr = gtk_win_ptr(gw);
        // SAFETY: Called on GTK main thread with a valid window pointer.
        unsafe {
            (ls.set_margin)(ptr, Edge::Right as i32, mr);
            (ls.set_margin)(ptr, Edge::Bottom as i32, mb);
        }
    });
}

#[allow(unsafe_code)]
pub fn set_monitor(gw: &gtk::ApplicationWindow, monitor: &gdk::Monitor) {
    let _ = with_layer_shell(|ls| {
        if let Some(set_monitor) = ls.set_monitor {
            let ptr = gtk_win_ptr(gw);
            let mon_ptr: *mut gdk::ffi::GdkMonitor = monitor.to_glib_none().0;
            // SAFETY: Called on GTK main thread with live window and monitor pointers.
            unsafe {
                set_monitor(ptr, mon_ptr as *mut c_void);
            }
        }
    });
}

#[allow(unsafe_code)]
pub fn set_keyboard_mode(gw: &gtk::ApplicationWindow, on_demand: bool) {
    let _ = with_layer_shell(|ls| {
        let ptr = gtk_win_ptr(gw);
        let mode = if on_demand {
            KeyboardMode::OnDemand as i32
        } else {
            KeyboardMode::None as i32
        };
        // SAFETY: Called on GTK main thread with a valid window pointer.
        unsafe {
            (ls.set_keyboard_mode)(ptr, mode);
        }
    });
}

#[allow(unsafe_code)]
pub fn expand_layer(gw: &gtk::ApplicationWindow) -> bool {
    with_layer_shell(|ls| {
        gw.set_size_request(-1, -1);
        let ptr = gtk_win_ptr(gw);
        // SAFETY: Called on GTK main thread with a valid window pointer.
        unsafe {
            (ls.set_anchor)(ptr, Edge::Left as i32, 1);
            (ls.set_anchor)(ptr, Edge::Right as i32, 1);
            (ls.set_anchor)(ptr, Edge::Top as i32, 1);
            (ls.set_anchor)(ptr, Edge::Bottom as i32, 1);
            (ls.set_margin)(ptr, Edge::Right as i32, 0);
            (ls.set_margin)(ptr, Edge::Bottom as i32, 0);
            (ls.set_keyboard_mode)(ptr, KeyboardMode::OnDemand as i32);
        }
    })
    .is_some()
}

#[allow(unsafe_code)]
pub fn compact_layer(gw: &gtk::ApplicationWindow, cw: i32, ch: i32, mr: i32, mb: i32) -> bool {
    with_layer_shell(|ls| {
        gw.set_size_request(cw, ch);
        gw.set_default_size(cw, ch);
        gw.resize(cw, ch);
        let ptr = gtk_win_ptr(gw);
        // SAFETY: Called on GTK main thread with a valid window pointer.
        unsafe {
            (ls.set_anchor)(ptr, Edge::Left as i32, 0);
            (ls.set_anchor)(ptr, Edge::Top as i32, 0);
            (ls.set_anchor)(ptr, Edge::Right as i32, 1);
            (ls.set_anchor)(ptr, Edge::Bottom as i32, 1);
            (ls.set_margin)(ptr, Edge::Right as i32, mr);
            (ls.set_margin)(ptr, Edge::Bottom as i32, mb);
            (ls.set_keyboard_mode)(ptr, KeyboardMode::None as i32);
        }
    })
    .is_some()
}
