#![allow(unsafe_code)]

//! Isolated ApplicationServices / CoreGraphics FFI helpers for macOS permissions and fullscreen checks.

use core_foundation::base::{CFType, TCFType};
use core_foundation::dictionary::{CFDictionary, CFDictionaryRef};
use core_foundation::number::CFNumber;
use core_foundation::string::CFString;
use core_graphics::display::{CGDisplay, CGRect};
use core_graphics::window::{
    create_description_from_array, create_window_list, kCGNullWindowID,
    kCGWindowListExcludeDesktopElements, kCGWindowListOptionOnScreenOnly,
};

#[link(name = "ApplicationServices", kind = "framework")]
unsafe extern "C" {
    fn AXIsProcessTrusted() -> bool;
}

#[link(name = "CoreGraphics", kind = "framework")]
unsafe extern "C" {
    fn CGRectMakeWithDictionaryRepresentation(dict: CFDictionaryRef, rect: *mut CGRect) -> bool;
    fn CGPreflightListenEventAccess() -> bool;
}

pub fn is_accessibility_trusted() -> bool {
    // SAFETY: `AXIsProcessTrusted` takes no pointers and returns a plain C boolean.
    unsafe { AXIsProcessTrusted() }
}

pub fn is_input_monitoring_trusted() -> bool {
    // SAFETY: `CGPreflightListenEventAccess` takes no pointers and returns a plain C boolean.
    unsafe { CGPreflightListenEventAccess() }
}

fn window_bounds(dict: &CFDictionary<CFString, CFType>) -> Option<(f64, f64, f64, f64)> {
    let key_bounds = CFString::new("kCGWindowBounds");
    let bounds_val = dict.find(&key_bounds)?;
    let bounds_dict = bounds_val.downcast::<CFDictionary>()?;
    let mut rect = CGRect::default();
    // SAFETY: `bounds_dict` is a valid `CFDictionaryRef` and `rect` is stack-allocated.
    let ok = unsafe {
        CGRectMakeWithDictionaryRepresentation(bounds_dict.as_concrete_TypeRef(), &mut rect)
    };
    ok.then_some((
        rect.origin.x,
        rect.origin.y,
        rect.size.width,
        rect.size.height,
    ))
}

fn owner_pid(dict: &CFDictionary<CFString, CFType>) -> Option<i32> {
    let key_pid = CFString::new("kCGWindowOwnerPID");
    dict.find(&key_pid)
        .and_then(|v| v.downcast::<CFNumber>())
        .and_then(|n| n.to_i32())
}

fn owner_is_shell_or_self(dict: &CFDictionary<CFString, CFType>, pid: Option<i32>) -> bool {
    if pid == Some(std::process::id() as i32) {
        return true;
    }
    let key_owner = CFString::new("kCGWindowOwnerName");
    let owner = dict
        .find(&key_owner)
        .and_then(|v| v.downcast::<CFString>())
        .map(|s| s.to_string())
        .unwrap_or_default();
    matches!(owner.as_str(), "Dock" | "Window Server")
}

fn on_screen_window_descriptions()
-> Option<core_foundation::array::CFArray<CFDictionary<CFString, CFType>>> {
    let ids = create_window_list(
        kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements,
        kCGNullWindowID,
    )?;
    create_description_from_array(ids)
}

fn layer_of(dict: &CFDictionary<CFString, CFType>) -> i32 {
    let key_layer = CFString::new("kCGWindowLayer");
    dict.find(&key_layer)
        .and_then(|v| v.downcast::<CFNumber>())
        .and_then(|n| n.to_i32())
        .unwrap_or(-1)
}

pub fn has_fullscreen_window_at(cat_rect: Option<(f64, f64, f64, f64)>) -> bool {
    let display_ids = CGDisplay::active_displays().unwrap_or_default();
    let mut displays: Vec<(f64, f64, f64, f64)> = Vec::new();
    for id in display_ids {
        let b = CGDisplay::new(id).bounds();
        displays.push((b.origin.x, b.origin.y, b.size.width, b.size.height));
    }
    if displays.is_empty() {
        let b = CGDisplay::main().bounds();
        displays.push((b.origin.x, b.origin.y, b.size.width, b.size.height));
    }
    let candidate_displays: Vec<(f64, f64, f64, f64)> = if let Some((cx, cy, cw, ch)) = cat_rect {
        let overlapping: Vec<_> = displays
            .iter()
            .copied()
            .filter(|(dx, dy, dw, dh)| {
                cx < dx + dw && cx + cw > *dx && cy < dy + dh && cy + ch > *dy
            })
            .collect();
        if overlapping.is_empty() {
            return false;
        }
        overlapping
    } else {
        displays
    };
    let Some(descs) = on_screen_window_descriptions() else {
        return false;
    };
    for dict in descs.iter() {
        let layer = layer_of(&dict);
        if layer != 0 {
            continue;
        }
        let pid = owner_pid(&dict);
        if owner_is_shell_or_self(&dict, pid) {
            continue;
        }
        let Some(win_bounds) = window_bounds(&dict) else {
            continue;
        };
        for disp in &candidate_displays {
            if super::is_mac_fullscreen_bounds(win_bounds, *disp, layer) {
                return true;
            }
        }
    }
    false
}

pub fn frontmost_app_pid() -> Option<i32> {
    let descs = on_screen_window_descriptions()?;
    for dict in descs.iter() {
        let layer = layer_of(&dict);
        if layer != 0 {
            continue;
        }
        let pid = owner_pid(&dict);
        if owner_is_shell_or_self(&dict, pid) {
            continue;
        }
        if let Some(pid) = pid {
            return Some(pid);
        }
    }
    None
}

pub fn frontmost_window_info() -> Option<(String, String)> {
    let descs = on_screen_window_descriptions()?;
    let key_name = CFString::new("kCGWindowName");
    let key_owner = CFString::new("kCGWindowOwnerName");
    for dict in descs.iter() {
        let layer = layer_of(&dict);
        if layer != 0 {
            continue;
        }
        let pid = owner_pid(&dict);
        if owner_is_shell_or_self(&dict, pid) {
            continue;
        }
        let owner = dict
            .find(&key_owner)
            .and_then(|v| v.downcast::<CFString>())
            .map(|s| s.to_string())
            .unwrap_or_default();
        let title = dict
            .find(&key_name)
            .and_then(|v| v.downcast::<CFString>())
            .map(|s| s.to_string())
            .unwrap_or_default();
        if !owner.is_empty() || !title.is_empty() {
            return Some((owner.to_lowercase(), title.to_lowercase()));
        }
    }
    None
}

pub fn frontmost_window_bounds() -> Option<(f64, f64, f64, f64)> {
    let descs = on_screen_window_descriptions()?;
    for dict in descs.iter() {
        let layer = layer_of(&dict);
        if layer != 0 {
            continue;
        }
        let pid = owner_pid(&dict);
        if owner_is_shell_or_self(&dict, pid) {
            continue;
        }
        if let Some(bounds) = window_bounds(&dict) {
            return Some(bounds);
        }
    }
    None
}
