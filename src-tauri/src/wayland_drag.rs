#![allow(unsafe_code)]

use std::cell::RefCell;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, OnceLock};
use tauri::WebviewWindow;

use gtk::glib;
use gtk::glib::translate::ToGlibPtr;
use gtk::prelude::*;
use wayland_backend::client::ObjectId;
use wayland_backend::sys::client::Backend;
use wayland_client::protocol::wl_pointer::WlPointer;
use wayland_client::protocol::wl_registry;
use wayland_client::{Connection, Dispatch, EventQueue, Proxy, QueueHandle};
use wayland_protocols::wp::relative_pointer::zv1::client::{
    zwp_relative_pointer_manager_v1::ZwpRelativePointerManagerV1,
    zwp_relative_pointer_v1::{self, ZwpRelativePointerV1},
};
use wayland_protocols_wlr::foreign_toplevel::v1::client::{
    zwlr_foreign_toplevel_handle_v1::{self, ZwlrForeignToplevelHandleV1},
    zwlr_foreign_toplevel_manager_v1::{self, ZwlrForeignToplevelManagerV1},
};

use crate::platform_linux;
use crate::AppState;

static NATIVE_DRAG_ACTIVE: AtomicBool = AtomicBool::new(false);
static DRAG_GEN: AtomicU64 = AtomicU64::new(0);
static HAS_TOPLEVEL_MGR: AtomicBool = AtomicBool::new(false);

#[derive(Clone, Default)]
pub struct ToplevelSnapshot {
    pub app_id: String,
    pub title: String,
    pub activated: bool,
    pub fullscreen: bool,
}

static ACTIVE_TOPLEVEL: OnceLock<Mutex<Option<ToplevelSnapshot>>> = OnceLock::new();

fn active_toplevel_slot() -> &'static Mutex<Option<ToplevelSnapshot>> {
    ACTIVE_TOPLEVEL.get_or_init(|| Mutex::new(None))
}

/// Returns `(app_id, title, fullscreen)` for the currently focused Wayland toplevel
/// when the compositor supports `zwlr_foreign_toplevel_manager_v1`.
pub fn active_toplevel() -> Option<(String, String, bool)> {
    if !HAS_TOPLEVEL_MGR.load(Ordering::Acquire) {
        return None;
    }
    let guard = active_toplevel_slot().lock().ok()?;
    guard
        .as_ref()
        .map(|s| (s.app_id.clone(), s.title.clone(), s.fullscreen))
}

#[derive(Default)]
struct DragQueueState {
    rel_mgr: Option<ZwpRelativePointerManagerV1>,
    toplevel_mgr: Option<ZwlrForeignToplevelManagerV1>,
    toplevels: HashMap<u32, ToplevelSnapshot>,
    pending_dx: f64,
    pending_dy: f64,
}

impl DragQueueState {
    fn publish_active_toplevel(&self) {
        let active = self
            .toplevels
            .values()
            .find(|t| t.activated)
            .cloned();
        if let Ok(mut slot) = active_toplevel_slot().lock() {
            *slot = active;
        }
    }
}

impl Dispatch<wl_registry::WlRegistry, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        reg: &wl_registry::WlRegistry,
        event: wl_registry::Event,
        _: &(),
        _: &Connection,
        qh: &QueueHandle<Self>,
    ) {
        if let wl_registry::Event::Global {
            name,
            interface,
            version,
        } = event
        {
            if interface == ZwpRelativePointerManagerV1::interface().name {
                let mgr =
                    reg.bind::<ZwpRelativePointerManagerV1, _, _>(name, version.min(1), qh, ());
                state.rel_mgr = Some(mgr);
            } else if interface == ZwlrForeignToplevelManagerV1::interface().name {
                let mgr = reg.bind::<ZwlrForeignToplevelManagerV1, _, _>(
                    name,
                    version.min(3),
                    qh,
                    (),
                );
                state.toplevel_mgr = Some(mgr);
                HAS_TOPLEVEL_MGR.store(true, Ordering::Release);
            }
        }
    }
}

impl Dispatch<ZwpRelativePointerManagerV1, ()> for DragQueueState {
    fn event(
        _: &mut Self,
        _: &ZwpRelativePointerManagerV1,
        _: <ZwpRelativePointerManagerV1 as Proxy>::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
    }
}

impl Dispatch<ZwpRelativePointerV1, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        _: &ZwpRelativePointerV1,
        event: zwp_relative_pointer_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        if let zwp_relative_pointer_v1::Event::RelativeMotion { dx, dy, .. } = event {
            state.pending_dx += dx;
            state.pending_dy += dy;
        }
    }
}

impl Dispatch<ZwlrForeignToplevelManagerV1, ()> for DragQueueState {
    fn event(
        _: &mut Self,
        _: &ZwlrForeignToplevelManagerV1,
        event: zwlr_foreign_toplevel_manager_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        if let zwlr_foreign_toplevel_manager_v1::Event::Toplevel { .. } = event {
            // Child handle events are tracked in `Dispatch<ZwlrForeignToplevelHandleV1, ()>`.
        }
    }

    wayland_client::event_created_child!(DragQueueState, ZwlrForeignToplevelManagerV1, [
        zwlr_foreign_toplevel_manager_v1::EVT_TOPLEVEL_OPCODE => (ZwlrForeignToplevelHandleV1, ())
    ]);
}

impl Dispatch<ZwlrForeignToplevelHandleV1, ()> for DragQueueState {
    fn event(
        state: &mut Self,
        handle: &ZwlrForeignToplevelHandleV1,
        event: zwlr_foreign_toplevel_handle_v1::Event,
        _: &(),
        _: &Connection,
        _: &QueueHandle<Self>,
    ) {
        let key = handle.id().protocol_id();
        match event {
            zwlr_foreign_toplevel_handle_v1::Event::Title { title } => {
                state.toplevels.entry(key).or_default().title = title.to_lowercase();
            }
            zwlr_foreign_toplevel_handle_v1::Event::AppId { app_id } => {
                state.toplevels.entry(key).or_default().app_id = app_id.to_lowercase();
            }
            zwlr_foreign_toplevel_handle_v1::Event::State { state: raw } => {
                let mut activated = false;
                let mut fullscreen = false;
                for &chunk in raw.as_chunks::<4>().0 {
                    let v = u32::from_ne_bytes(chunk);
                    if v == 2 {
                        activated = true;
                    } else if v == 3 {
                        fullscreen = true;
                    }
                }
                let entry = state.toplevels.entry(key).or_default();
                entry.activated = activated;
                entry.fullscreen = fullscreen;
            }
            zwlr_foreign_toplevel_handle_v1::Event::Done => {
                state.publish_active_toplevel();
            }
            zwlr_foreign_toplevel_handle_v1::Event::Closed => {
                state.toplevels.remove(&key);
                state.publish_active_toplevel();
            }
            _ => {}
        }
    }
}

struct WaylandCtx {
    conn: Connection,
    evq: EventQueue<DragQueueState>,
    dq: DragQueueState,
    active_rel_ptr: Option<ZwpRelativePointerV1>,
}

thread_local! {
    static WAYLAND_CTX: RefCell<Option<WaylandCtx>> = const { RefCell::new(None) };
}

fn is_gdk_wayland_display(disp: &gdk::Display) -> bool {
    let ptr: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
    let ty = unsafe { gdk_wayland_sys::gdk_wayland_display_get_type() };
    unsafe { glib::gobject_ffi::g_type_check_instance_is_a(ptr as *mut _, ty) != 0 }
}

/// Bind `zwp_relative_pointer_manager_v1` and `zwlr_foreign_toplevel_manager_v1` on GTK's
/// `wl_display` using a private event queue, plus a lightweight GLib timer for window focus/fullscreen.
pub fn init() {
    WAYLAND_CTX.with(|cell| {
        if cell.borrow().is_some() {
            return;
        }
        let Some(disp) = gdk::Display::default() else {
            return;
        };
        if !is_gdk_wayland_display(&disp) {
            return;
        }
        let gdk_disp: *mut gdk::ffi::GdkDisplay = disp.to_glib_none().0;
        let wl_disp = unsafe {
            gdk_wayland_sys::gdk_wayland_display_get_wl_display(
                gdk_disp as *mut gdk_wayland_sys::GdkWaylandDisplay,
            )
        };
        if wl_disp.is_null() {
            return;
        }

        let backend = unsafe { Backend::from_foreign_display(wl_disp as *mut _) };
        let conn = Connection::from_backend(backend);
        let mut evq = conn.new_event_queue::<DragQueueState>();
        let qh = evq.handle();
        let mut dq = DragQueueState::default();
        let _reg = conn.display().get_registry(&qh, ());
        let _ = evq.roundtrip(&mut dq);
        // Second roundtrip drains initial foreign-toplevel Done events.
        if dq.toplevel_mgr.is_some() {
            let _ = evq.roundtrip(&mut dq);
        }

        if dq.rel_mgr.is_some() || dq.toplevel_mgr.is_some() {
            let has_tl = dq.toplevel_mgr.is_some();
            *cell.borrow_mut() = Some(WaylandCtx {
                conn,
                evq,
                dq,
                active_rel_ptr: None,
            });
            if has_tl {
                glib::timeout_add_local(std::time::Duration::from_millis(350), || {
                    WAYLAND_CTX.with(|c| {
                        if let Some(ctx) = c.borrow_mut().as_mut() {
                            let _ = ctx.evq.dispatch_pending(&mut ctx.dq);
                        }
                    });
                    glib::ControlFlow::Continue
                });
            }
        }
    });
}

pub fn is_dragging_natively() -> bool {
    NATIVE_DRAG_ACTIVE.load(Ordering::Acquire)
}

fn acquire_wl_pointer(conn: &Connection) -> Option<WlPointer> {
    let disp = gdk::Display::default()?;
    if !is_gdk_wayland_display(&disp) {
        return None;
    }
    let seat = disp.default_seat()?;
    let ptr_dev = seat.pointer()?;
    let dev_ptr: *mut gdk::ffi::GdkDevice = ptr_dev.to_glib_none().0;
    let wl_ptr = unsafe {
        gdk_wayland_sys::gdk_wayland_device_get_wl_pointer(
            dev_ptr as *mut gdk_wayland_sys::GdkWaylandDevice,
        )
    };
    if wl_ptr.is_null() {
        return None;
    }
    let id = unsafe { ObjectId::from_ptr(WlPointer::interface(), wl_ptr as *mut _).ok()? };
    WlPointer::from_id(conn, id).ok()
}

fn destroy_active_rel_ptr(ctx: &mut WaylandCtx) {
    if let Some(rp) = ctx.active_rel_ptr.take() {
        rp.destroy();
        let _ = ctx.conn.flush();
    }
    ctx.dq.pending_dx = 0.0;
    ctx.dq.pending_dy = 0.0;
}

/// Start vblank-synchronized Wayland relative-pointer dragging for the layer-shell cat window.
pub fn start_drag(win: &WebviewWindow, state: &Arc<Mutex<AppState>>) {
    let my_gen = DRAG_GEN.fetch_add(1, Ordering::AcqRel) + 1;
    let wc = win.clone();
    let state_c = state.clone();

    let _ = win.run_on_main_thread(move || {
        WAYLAND_CTX.with(|cell| {
            let mut borrow = cell.borrow_mut();
            let Some(ctx) = borrow.as_mut() else {
                return;
            };
            destroy_active_rel_ptr(ctx);

            let Some(ref mgr) = ctx.dq.rel_mgr else {
                return;
            };
            let Some(wl_pointer) = acquire_wl_pointer(&ctx.conn) else {
                return;
            };
            let Ok(gw) = wc.gtk_window() else {
                return;
            };

            let qh = ctx.evq.handle();
            let rel_ptr = mgr.get_relative_pointer(&wl_pointer, &qh, ());
            let _ = ctx.conn.flush();
            ctx.active_rel_ptr = Some(rel_ptr);
            NATIVE_DRAG_ACTIVE.store(true, Ordering::Release);

            let (init_mr, init_mb) = {
                let s = state_c.lock().unwrap_or_else(|e| e.into_inner());
                (s.desktop.cat_margin_right, s.desktop.cat_margin_bottom)
            };
            let acc_mr = RefCell::new(init_mr as f64);
            let acc_mb = RefCell::new(init_mb as f64);
            let last_applied = RefCell::new((init_mr, init_mb));
            let wc_tick = wc.clone();
            let state_tick = state_c.clone();

            gw.add_tick_callback(move |_widget, _clock| {
                if DRAG_GEN.load(Ordering::Acquire) != my_gen
                    || !NATIVE_DRAG_ACTIVE.load(Ordering::Acquire)
                {
                    WAYLAND_CTX.with(|c| {
                        if let Some(ctx) = c.borrow_mut().as_mut() {
                            destroy_active_rel_ptr(ctx);
                        }
                    });
                    return glib::ControlFlow::Break;
                }

                let (dx, dy) = WAYLAND_CTX.with(|c| {
                    let mut b = c.borrow_mut();
                    let Some(ctx) = b.as_mut() else {
                        return (0.0, 0.0);
                    };
                    let _ = ctx.evq.dispatch_pending(&mut ctx.dq);
                    let d = (ctx.dq.pending_dx, ctx.dq.pending_dy);
                    ctx.dq.pending_dx = 0.0;
                    ctx.dq.pending_dy = 0.0;
                    d
                });

                if dx != 0.0 || dy != 0.0 {
                    let (max_mr, max_mb) =
                        platform_linux::monitor_max_margins(&wc_tick, &state_tick);
                    let mut mr_f = acc_mr.borrow_mut();
                    let mut mb_f = acc_mb.borrow_mut();
                    *mr_f = (*mr_f - dx).clamp(0.0, max_mr as f64);
                    *mb_f = (*mb_f - dy).clamp(0.0, max_mb as f64);
                    let mr = mr_f.round() as i32;
                    let mb = mb_f.round() as i32;

                    let mut prev = last_applied.borrow_mut();
                    if (mr, mb) != *prev {
                        *prev = (mr, mb);
                        {
                            let mut s = state_tick.lock().unwrap_or_else(|e| e.into_inner());
                            s.desktop.cat_margin_right = mr;
                            s.desktop.cat_margin_bottom = mb;
                        }
                        platform_linux::apply_layer_margins_sync(&wc_tick, mr, mb);
                    }
                }

                glib::ControlFlow::Continue
            });
        });
    });
}

pub fn stop_drag(win: &WebviewWindow) {
    NATIVE_DRAG_ACTIVE.store(false, Ordering::Release);
    DRAG_GEN.fetch_add(1, Ordering::AcqRel);
    let _ = win.run_on_main_thread(|| {
        WAYLAND_CTX.with(|cell| {
            if let Some(ctx) = cell.borrow_mut().as_mut() {
                destroy_active_rel_ptr(ctx);
            }
        });
    });
}
