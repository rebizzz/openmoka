#![allow(unsafe_code)]

//! Isolated CoreFoundation runloop helper for macOS CGEventTap.

use core_foundation::runloop::{CFRunLoop, CFRunLoopSource, kCFRunLoopCommonModes};

pub fn run_source_on_current_loop(source: &CFRunLoopSource) {
    let current = CFRunLoop::get_current();
    // SAFETY: `kCFRunLoopCommonModes` is an immutable static CoreFoundation string constant.
    unsafe {
        current.add_source(source, kCFRunLoopCommonModes);
    }
}
