use std::ffi::OsString;
use std::fs;
use std::path::PathBuf;

use crate::util::{atomic_write, paths};

fn escape_desktop_exec_arg(arg: &str) -> Result<String, String> {
    if arg.is_empty() || arg.bytes().any(|b| b == 0 || b == b'\n' || b == b'\r') {
        return Err("Executable path contains invalid control characters".into());
    }
    let mut out = String::with_capacity(arg.len() + 4);
    out.push('"');
    for ch in arg.chars() {
        match ch {
            '\\' | '"' | '`' | '$' => {
                out.push('\\');
                out.push(ch);
            }
            '%' => out.push_str("%%"),
            _ => out.push(ch),
        }
    }
    out.push('"');
    Ok(out)
}

pub fn format_desktop_entry(exe: &str) -> Result<String, String> {
    let quoted_exec = escape_desktop_exec_arg(exe)?;
    Ok(format!(
        "[Desktop Entry]\nType=Application\nName=OpenMoka\nExec={quoted_exec}\nTerminal=false\nX-GNOME-Autostart-enabled=true\n"
    ))
}

fn autostart_executable(
    appimage: Option<OsString>,
    current_exe: Option<PathBuf>,
) -> Option<PathBuf> {
    appimage
        .filter(|path| !path.is_empty())
        .map(PathBuf::from)
        .or(current_exe)
}

pub fn set_autostart(enable: bool) -> Result<(), String> {
    let dir = paths::resolve_xdg_config_dir()?.join("autostart");
    let file = dir.join("openmoka.desktop");
    if enable {
        let current_exe = std::env::current_exe().ok();
        let exe = autostart_executable(std::env::var_os("APPIMAGE"), current_exe)
            .ok_or_else(|| "Failed resolving executable path".to_string())?;
        let desktop = format_desktop_entry(&exe.to_string_lossy())?;
        atomic_write::save_atomic(&file, desktop.as_bytes())
            .map_err(|e| format!("Failed writing autostart file: {e}"))
    } else {
        match fs::remove_file(&file) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("Failed removing autostart file: {e}")),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn desktop_entry_quotes_spaces_and_escapes_percent() {
        let entry = format_desktop_entry("/opt/My Apps/100% openmoka").expect("valid path");
        assert!(entry.contains("Exec=\"/opt/My Apps/100%% openmoka\"\n"));
    }

    #[test]
    fn desktop_entry_rejects_newlines() {
        assert!(format_desktop_entry("/usr/bin/openmoka\nBad=true").is_err());
    }

    #[test]
    fn autostart_prefers_appimage_path_over_temp_mount() {
        let resolved = autostart_executable(
            Some(OsString::from("/home/me/OpenMoka.AppImage")),
            Some(PathBuf::from("/tmp/.mount_OpenMoabc/openmoka")),
        );
        assert_eq!(resolved, Some(PathBuf::from("/home/me/OpenMoka.AppImage")));
        let fallback = autostart_executable(None, Some(PathBuf::from("/usr/bin/openmoka")));
        assert_eq!(fallback, Some(PathBuf::from("/usr/bin/openmoka")));
    }
}
