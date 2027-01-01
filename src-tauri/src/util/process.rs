use std::collections::HashMap;
use std::io::Read;
use std::process::{Command, Output, Stdio};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

static NEGATIVE_BIN_CACHE: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();
const MISSING_BIN_TTL: Duration = Duration::from_secs(60);

/// Run an external CLI command with a wall-clock deadline and negative caching for
/// missing binaries so polling loops never stall or spam `fork+exec`.
pub fn run_cmd_timeout(program: &str, args: &[&str], timeout: Duration) -> Option<Output> {
    let cache = NEGATIVE_BIN_CACHE.get_or_init(|| Mutex::new(HashMap::new()));
    let cache_key = format!("{program}\0{}", args.join("\0"));
    {
        let mut guard = cache.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(until) = guard.get(&cache_key) {
            if Instant::now() < *until {
                return None;
            }
            guard.remove(&cache_key);
        }
    }

    let mut child = match Command::new(program)
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
    {
        Ok(c) => c,
        Err(err) => {
            if err.kind() == std::io::ErrorKind::NotFound {
                cache
                    .lock()
                    .unwrap_or_else(|e| e.into_inner())
                    .insert(cache_key, Instant::now() + MISSING_BIN_TTL);
            }
            return None;
        }
    };

    let stdout_pipe = child.stdout.take();
    let stderr_pipe = child.stderr.take();
    let out_handle = std::thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(mut r) = stdout_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });
    let err_handle = std::thread::spawn(move || {
        let mut buf = Vec::new();
        if let Some(mut r) = stderr_pipe {
            let _ = r.read_to_end(&mut buf);
        }
        buf
    });

    let deadline = Instant::now() + timeout;
    let status = loop {
        match child.try_wait() {
            Ok(Some(st)) => break Some(st),
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = child.kill();
                    let _ = child.wait();
                    eprintln!("[process] command `{program}` timed out after {timeout:?}");
                    cache
                        .lock()
                        .unwrap_or_else(|e| e.into_inner())
                        .insert(cache_key, Instant::now() + Duration::from_secs(2));
                    break None;
                }
                std::thread::sleep(Duration::from_millis(8));
            }
            Err(_) => {
                let _ = child.kill();
                let _ = child.wait();
                break None;
            }
        }
    };

    let status = status?;
    let stdout = out_handle.join().unwrap_or_default();
    let stderr = err_handle.join().unwrap_or_default();
    Some(Output {
        status,
        stdout,
        stderr,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn timed_command_runner_respects_timeout() {
        let start = Instant::now();
        let res = run_cmd_timeout("sleep", &["2"], Duration::from_millis(80));
        assert!(res.is_none());
        assert!(start.elapsed() < Duration::from_secs(1));
    }
}
