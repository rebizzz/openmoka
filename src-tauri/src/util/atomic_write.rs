use std::fs;
use std::io::{self, Write};
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};

static TMP_SEQUENCE: AtomicU64 = AtomicU64::new(0);

pub fn save_atomic(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let dir = path
        .parent()
        .ok_or_else(|| io::Error::other("path missing parent dir"))?;
    fs::create_dir_all(dir)?;
    let seq = TMP_SEQUENCE.fetch_add(1, Ordering::Relaxed);
    let tmp = dir.join(format!(
        ".tmp.{}.{}.{}",
        path.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("openmoka"),
        std::process::id(),
        seq
    ));
    {
        let mut opts = fs::OpenOptions::new();
        opts.write(true).create(true).truncate(true);
        #[cfg(unix)]
        {
            use std::os::unix::fs::OpenOptionsExt;
            opts.mode(0o600);
        }
        let mut f = opts.open(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()?;
    }
    if path.exists() {
        let mut bak_name = path.as_os_str().to_os_string();
        bak_name.push(".bak");
        let backup = Path::new(&bak_name);
        if let Err(err) = fs::copy(path, backup) {
            eprintln!("[store] backup copy failed: {err}");
        } else {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let _ = fs::set_permissions(backup, fs::Permissions::from_mode(0o600));
            }
        }
    }
    fs::rename(&tmp, path).inspect_err(|_| {
        let _ = fs::remove_file(&tmp);
    })
}
