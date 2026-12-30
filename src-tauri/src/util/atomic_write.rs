use std::fs;
use std::io::{self, Write};
use std::path::Path;

pub fn save_atomic(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let dir = path
        .parent()
        .ok_or_else(|| io::Error::other("path missing parent dir"))?;
    fs::create_dir_all(dir)?;
    let tmp = dir.join(format!(
        ".tmp.{}.{}.{}",
        path.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("openmoka"),
        std::process::id(),
        std::thread::current().name().unwrap_or("w")
    ));
    {
        let mut f = fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = f.set_permissions(fs::Permissions::from_mode(0o600));
        }
    }
    if path.exists() {
        let mut bak_name = path.as_os_str().to_os_string();
        bak_name.push(".bak");
        let backup = Path::new(&bak_name);
        if let Err(err) = fs::copy(path, backup) {
            eprintln!("[store] backup copy failed: {err}");
        }
    }
    fs::rename(&tmp, path).inspect_err(|_| {
        let _ = fs::remove_file(&tmp);
    })
}
