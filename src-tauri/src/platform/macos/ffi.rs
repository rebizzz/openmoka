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
}

pub fn is_accessibility_trusted() -> bool {
    // SAFETY: `AXIsProcessTrusted` takes no pointers and returns a plain C boolean.
    unsafe { AXIsProcessTrusted() }
}

pub fn has_fullscreen_window_on_main_display() -> bool {
    let disp = CGDisplay::main().bounds();
    let Some(ids) = create_window_list(
        kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements,
        kCGNullWindowID,
    ) else {
        return false;
    };
    let Some(descs) = create_description_from_array(ids) else {
        return false;
    };

    let key_layer = CFString::new("kCGWindowLayer");
    let key_bounds = CFString::new("kCGWindowBounds");
    let key_owner = CFString::new("kCGWindowOwnerName");

    for dict in descs.iter() {
        let layer = dict
            .find(&key_layer)
            .and_then(|v| v.downcast::<CFNumber>())
            .and_then(|n| n.to_i32())
            .unwrap_or(-1);
        if layer != 0 {
            continue;
        }
        let owner = dict
            .find(&key_owner)
            .and_then(|v| v.downcast::<CFString>())
            .map(|s| s.to_string())
            .unwrap_or_default();
        if owner == "Dock" || owner == "Window Server" || owner == "OpenMoka" {
            continue;
        }
        let Some(bounds_val) = dict.find(&key_bounds) else {
            continue;
        };
        let Some(bounds_dict) = bounds_val.downcast::<CFDictionary>() else {
            continue;
        };
        let mut rect = CGRect::default();
        // SAFETY: `bounds_dict` is a valid `CFDictionaryRef` and `rect` is stack-allocated.
        let ok = unsafe {
            CGRectMakeWithDictionaryRepresentation(bounds_dict.as_concrete_TypeRef(), &mut rect)
        };
        if ok
            && super::is_mac_fullscreen_bounds(
                (
                    rect.origin.x,
                    rect.origin.y,
                    rect.size.width,
                    rect.size.height,
                ),
                (
                    disp.origin.x,
                    disp.origin.y,
                    disp.size.width,
                    disp.size.height,
                ),
                layer,
            )
        {
            return true;
        }
    }
    false
}
