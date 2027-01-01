fn escape_xml(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(ch),
        }
    }
    out
}

pub fn format_launch_agent_plist(exe: &str) -> Result<String, String> {
    if exe.is_empty() || exe.bytes().any(|b| b < 0x20 && b != b'\t') {
        return Err("Executable path contains invalid control characters".into());
    }
    let escaped = escape_xml(exe);
    Ok(format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n<plist version=\"1.0\">\n<dict>\n  <key>Label</key><string>org.openmoka.desktop</string>\n  <key>ProgramArguments</key><array><string>{escaped}</string></array>\n  <key>RunAtLoad</key><true/>\n</dict>\n</plist>\n"
    ))
}

#[cfg(target_os = "macos")]
fn current_uid_domain() -> Option<String> {
    let out = std::process::Command::new("id").arg("-u").output().ok()?;
    if !out.status.success() {
        return None;
    }
    let uid = String::from_utf8_lossy(&out.stdout).trim().to_string();
    if uid.is_empty() {
        None
    } else {
        Some(format!("gui/{uid}"))
    }
}

#[cfg(target_os = "macos")]
pub fn set_autostart(enable: bool) -> Result<(), String> {
    use std::fs;
    let home =
        dirs::home_dir().ok_or_else(|| "Unable to determine user home directory".to_string())?;
    let dir = home.join("Library/LaunchAgents");
    let plist = dir.join("org.openmoka.desktop.plist");
    if enable {
        let exe = std::env::current_exe()
            .map_err(|e| format!("Failed resolving executable path: {e}"))?;
        let body = format_launch_agent_plist(&exe.to_string_lossy())?;
        crate::util::atomic_write::save_atomic(&plist, body.as_bytes())
            .map_err(|e| format!("Failed installing LaunchAgent plist: {e}"))?;
        if let Some(domain) = current_uid_domain() {
            let _ = std::process::Command::new("launchctl")
                .args(["bootout", &domain])
                .arg(&plist)
                .output();
            let out = std::process::Command::new("launchctl")
                .args(["bootstrap", &domain])
                .arg(&plist)
                .output()
                .map_err(|e| format!("Failed invoking launchctl bootstrap: {e}"))?;
            if !out.status.success() {
                let _ = fs::remove_file(&plist);
                return Err(format!(
                    "launchctl bootstrap failed ({}): {}",
                    out.status,
                    String::from_utf8_lossy(&out.stderr).trim()
                ));
            }
        }
        Ok(())
    } else {
        if let Some(domain) = current_uid_domain() {
            let _ = std::process::Command::new("launchctl")
                .args(["bootout", &domain])
                .arg(&plist)
                .output();
        }
        match fs::remove_file(&plist) {
            Ok(()) => Ok(()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(()),
            Err(e) => Err(format!("Failed removing LaunchAgent plist: {e}")),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plist_escapes_xml_special_chars() {
        let body =
            format_launch_agent_plist("/Apps/Moka & Cats/<v1>/openmoka").expect("valid plist path");
        assert!(body.contains("/Apps/Moka &amp; Cats/&lt;v1&gt;/openmoka"));
    }

    #[test]
    fn plist_rejects_control_chars() {
        assert!(format_launch_agent_plist("/Apps/openmoka\n<evil/>").is_err());
    }
}
