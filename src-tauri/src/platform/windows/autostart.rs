use super::ffi;

pub fn set_autostart(enable: bool) -> Result<(), String> {
    ffi::set_autostart_registry(enable)
}
