use std::path::PathBuf;

pub fn resolve_app_config_dir() -> PathBuf {
    if let Some(dir) = dirs::config_dir() {
        return dir.join("openmoka");
    }
    if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
        if !xdg.is_empty() {
            return PathBuf::from(xdg).join("openmoka");
        }
    }
    if let Some(home) = std::env::var_os("HOME") {
        if !home.is_empty() {
            return PathBuf::from(home).join(".config").join("openmoka");
        }
    }
    eprintln!("[store] config dir unavailable; falling back to temp dir");
    std::env::temp_dir().join("openmoka")
}

#[cfg(target_os = "linux")]
pub fn resolve_xdg_config_dir() -> Result<PathBuf, String> {
    if let Some(xdg) = std::env::var_os("XDG_CONFIG_HOME") {
        if !xdg.is_empty() {
            return Ok(PathBuf::from(xdg));
        }
    }
    if let Some(home) = std::env::var_os("HOME") {
        if !home.is_empty() {
            return Ok(PathBuf::from(home).join(".config"));
        }
    }
    dirs::config_dir().ok_or_else(|| "Unable to determine XDG config directory".to_string())
}
