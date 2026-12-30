#[cfg(target_os = "windows")]
use super::ffi;
use std::path::Path;

pub fn format_autostart_cmd(exe: &Path) -> Result<String, String> {
    let s = exe.to_string_lossy();
    if s.is_empty() || s.contains(['"', '\0', '\r', '\n']) {
        return Err("Executable path contains invalid characters".into());
    }
    Ok(format!("\"{s}\""))
}

#[cfg(target_os = "windows")]
pub fn set_autostart(enable: bool) -> Result<(), String> {
    let cmd = if enable {
        let exe = std::env::current_exe()
            .map_err(|e| format!("Failed resolving executable path: {e}"))?;
        Some(format_autostart_cmd(&exe)?)
    } else {
        None
    };
    ffi::set_autostart_registry(cmd.as_deref())
}

#[cfg(test)]
mod tests {
    use super::format_autostart_cmd;
    use std::path::Path;

    #[test]
    fn windows_autostart_formats_and_validates() {
        let cmd = format_autostart_cmd(Path::new(r"C:\Program Files\OpenMoka\openmoka.exe"))
            .expect("valid windows path");
        assert_eq!(cmd, r#""C:\Program Files\OpenMoka\openmoka.exe""#);
        assert!(format_autostart_cmd(Path::new("bad\"path.exe")).is_err());
    }
}
