use rodio::{Decoder, OutputStream, OutputStreamHandle, Sink};
use std::collections::HashMap;
use std::fs;
use std::io::Cursor;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Sender};
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime};
use tauri::AppHandle;

pub const AUDIO_EXTENSIONS: &[&str] = &["wav", "mp3"];
pub const MAX_CUSTOM_AUDIO_BYTES: u64 = 10 * 1024 * 1024;
const STREAM_RETRY_BACKOFF: Duration = Duration::from_secs(5);

static AUDIO_AVAILABLE: AtomicBool = AtomicBool::new(false);

pub fn is_audio_available() -> bool {
    AUDIO_AVAILABLE.load(Ordering::Acquire)
}

pub enum AudioCmd {
    PlayKey {
        preset: String,
        custom: Option<String>,
    },
}

pub fn validate_custom_audio(path: &Path) -> Result<(), String> {
    let ext_ok = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| {
            AUDIO_EXTENSIONS
                .iter()
                .any(|allowed| allowed.eq_ignore_ascii_case(e))
        })
        .unwrap_or(false);
    if !ext_ok {
        return Err("Unsupported audio format; expected WAV or MP3".into());
    }
    let meta = fs::metadata(path).map_err(|e| format!("Cannot stat audio file: {e}"))?;
    if !meta.is_file() {
        return Err("Selected audio path is not a regular file".into());
    }
    if meta.len() == 0 {
        return Err("Selected audio file is empty".into());
    }
    if meta.len() > MAX_CUSTOM_AUDIO_BYTES {
        return Err(format!(
            "Audio file exceeds {} MiB limit",
            MAX_CUSTOM_AUDIO_BYTES / (1024 * 1024)
        ));
    }
    let bytes = fs::read(path).map_err(|e| format!("Cannot read audio file: {e}"))?;
    Decoder::new(Cursor::new(bytes))
        .map(|_| ())
        .map_err(|e| format!("Cannot decode audio file: {e}"))
}

macro_rules! embed_pack {
    ($name:literal) => {
        [
            include_bytes!(concat!("../../public/sounds/", $name, "/1.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/2.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/3.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/4.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/5.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/6.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/7.wav")),
            include_bytes!(concat!("../../public/sounds/", $name, "/8.wav")),
        ]
    };
}

struct CachedCustomAudio {
    path: String,
    modified: Option<SystemTime>,
    len: u64,
    bytes: Arc<[u8]>,
}

fn load_custom_cached(slot: &mut Option<CachedCustomAudio>, path_str: &str) -> Option<Arc<[u8]>> {
    let path = Path::new(path_str);
    let meta = fs::metadata(path).ok()?;
    if !meta.is_file() || meta.len() == 0 || meta.len() > MAX_CUSTOM_AUDIO_BYTES {
        return None;
    }
    let modified = meta.modified().ok();
    let len = meta.len();
    if let Some(cached) = slot {
        if cached.path == path_str && cached.modified == modified && cached.len == len {
            return Some(Arc::clone(&cached.bytes));
        }
    }
    let raw: Arc<[u8]> = fs::read(path).ok()?.into();
    *slot = Some(CachedCustomAudio {
        path: path_str.to_string(),
        modified,
        len,
        bytes: Arc::clone(&raw),
    });
    Some(raw)
}

#[derive(Clone)]
enum AudioPayload {
    Static(&'static [u8]),
    Custom(Arc<[u8]>),
}

impl AsRef<[u8]> for AudioPayload {
    fn as_ref(&self) -> &[u8] {
        match self {
            AudioPayload::Static(s) => s,
            AudioPayload::Custom(a) => a.as_ref(),
        }
    }
}

fn select_pack_sample(
    packs: &HashMap<&'static str, [&'static [u8]; 8]>,
    preset: &str,
    rng: u32,
) -> Option<&'static [u8]> {
    let list = packs.get(preset)?;
    Some(list[(rng as usize) % list.len()])
}

pub fn spawn_audio_thread(_app: &AppHandle) -> Sender<AudioCmd> {
    let (tx, rx) = mpsc::channel::<AudioCmd>();

    std::thread::spawn(move || {
        let mut packs: HashMap<&'static str, [&'static [u8]; 8]> = HashMap::new();
        packs.insert("classic", embed_pack!("classic"));
        packs.insert("deep", embed_pack!("deep"));
        packs.insert("crisp", embed_pack!("crisp"));
        packs.insert("soft", embed_pack!("soft"));

        let mut output: Option<(OutputStream, OutputStreamHandle)> =
            match OutputStream::try_default() {
                Ok(pair) => {
                    AUDIO_AVAILABLE.store(true, Ordering::Release);
                    Some(pair)
                }
                Err(err) => {
                    AUDIO_AVAILABLE.store(false, Ordering::Release);
                    eprintln!("[audio] no default audio output device available: {err}");
                    None
                }
            };
        let mut last_retry = Instant::now();
        let mut rng: u32 = 0x1234_5678;
        let mut cached_custom: Option<CachedCustomAudio> = None;

        while let Ok(cmd) = rx.recv() {
            match cmd {
                AudioCmd::PlayKey { preset, custom } => {
                    if preset == "off" {
                        continue;
                    }
                    if output.is_none() && last_retry.elapsed() >= STREAM_RETRY_BACKOFF {
                        last_retry = Instant::now();
                        match OutputStream::try_default() {
                            Ok(pair) => {
                                AUDIO_AVAILABLE.store(true, Ordering::Release);
                                output = Some(pair);
                            }
                            Err(_) => {
                                AUDIO_AVAILABLE.store(false, Ordering::Release);
                                continue;
                            }
                        }
                    }
                    let Some((_, ref handle)) = output else {
                        continue;
                    };

                    rng = rng.wrapping_mul(1664525).wrapping_add(1013904223);
                    let payload = if preset == "custom" {
                        custom
                            .as_deref()
                            .and_then(|p| load_custom_cached(&mut cached_custom, p))
                            .map(AudioPayload::Custom)
                    } else {
                        select_pack_sample(&packs, &preset, rng).map(AudioPayload::Static)
                    };

                    if let Some(bytes) = payload {
                        match Decoder::new(Cursor::new(bytes)) {
                            Ok(source) => match Sink::try_new(handle) {
                                Ok(sink) => {
                                    let jitter = 0.96 + ((rng >> 16) as f32 / 65535.0) * 0.08;
                                    sink.set_speed(jitter);
                                    sink.set_volume(0.65);
                                    sink.append(source);
                                    sink.detach();
                                }
                                Err(err) => {
                                    eprintln!("[audio] Sink::try_new failed ({err}); will reinit");
                                    AUDIO_AVAILABLE.store(false, Ordering::Release);
                                    output = None;
                                    last_retry = Instant::now();
                                }
                            },
                            Err(err) => {
                                eprintln!("[audio] decode failed for preset `{preset}`: {err}");
                            }
                        }
                    }
                }
            }
        }
    });

    tx
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn audio_extensions_match_supported_decoders() {
        assert_eq!(AUDIO_EXTENSIONS, &["wav", "mp3"]);
    }

    #[test]
    fn validate_custom_audio_rejects_bad_extension_and_invalid_wav() {
        let bad_ext = std::env::temp_dir().join("openmoka-test.ogg");
        let err = validate_custom_audio(&bad_ext).unwrap_err();
        assert!(err.contains("Unsupported audio format"));

        let bad_wav = std::env::temp_dir().join("openmoka-invalid-test.wav");
        fs::write(&bad_wav, b"not-a-valid-wav").expect("write temp invalid wav");
        let err = validate_custom_audio(&bad_wav).unwrap_err();
        let _ = fs::remove_file(&bad_wav);
        assert!(err.contains("Cannot decode"));
    }

    #[test]
    fn custom_audio_cache_invalidates_when_file_changes() {
        let path =
            std::env::temp_dir().join(format!("openmoka-cache-test-{}.wav", std::process::id()));
        fs::write(&path, b"first-bytes").expect("write v1");
        let path_s = path.to_string_lossy().to_string();
        let mut slot = None;
        let a = load_custom_cached(&mut slot, &path_s).expect("load v1");
        assert_eq!(a.as_ref(), b"first-bytes");

        fs::write(&path, b"second-bytes-longer").expect("write v2");
        let b = load_custom_cached(&mut slot, &path_s).expect("load v2");
        assert_eq!(b.as_ref(), b"second-bytes-longer");
        let _ = fs::remove_file(&path);
    }

    #[test]
    fn pack_sample_selection_is_bounded() {
        let mut packs: HashMap<&'static str, [&'static [u8]; 8]> = HashMap::new();
        packs.insert("classic", embed_pack!("classic"));
        assert!(select_pack_sample(&packs, "classic", 0).is_some());
        assert!(select_pack_sample(&packs, "classic", u32::MAX).is_some());
        assert!(select_pack_sample(&packs, "unknown", 0).is_none());
    }
}
