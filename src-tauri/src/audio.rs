use rodio::{Decoder, OutputStream, Sink};
use std::collections::HashMap;
use std::fs;
use std::io::Cursor;
use std::path::Path;
use std::sync::mpsc::{self, Sender};
use tauri::AppHandle;

pub const AUDIO_EXTENSIONS: &[&str] = &["wav", "mp3"];
pub const MAX_CUSTOM_AUDIO_BYTES: u64 = 10 * 1024 * 1024;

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
        vec![
            include_bytes!(concat!("../../public/sounds/", $name, "/1.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/2.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/3.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/4.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/5.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/6.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/7.wav")).to_vec(),
            include_bytes!(concat!("../../public/sounds/", $name, "/8.wav")).to_vec(),
        ]
    };
}

pub fn spawn_audio_thread(_app: &AppHandle) -> Sender<AudioCmd> {
    let (tx, rx) = mpsc::channel::<AudioCmd>();

    std::thread::spawn(move || {
        let Ok((_stream, handle)) = OutputStream::try_default() else {
            eprintln!("[audio] no default audio output device available");
            while rx.recv().is_ok() {}
            return;
        };

        let mut cache: HashMap<String, Vec<Vec<u8>>> = HashMap::new();
        cache.insert("classic".into(), embed_pack!("classic"));
        cache.insert("deep".into(), embed_pack!("deep"));
        cache.insert("crisp".into(), embed_pack!("crisp"));
        cache.insert("soft".into(), embed_pack!("soft"));

        let mut rng: u32 = 0x1234_5678;
        let mut cached_custom: Option<(String, Vec<u8>)> = None;
        while let Ok(cmd) = rx.recv() {
            match cmd {
                AudioCmd::PlayKey { preset, custom } => {
                    if preset == "off" {
                        continue;
                    }
                    rng = rng.wrapping_mul(1664525).wrapping_add(1013904223);
                    let bytes_opt: Option<Vec<u8>> = if preset == "custom" {
                        custom.as_ref().and_then(|p| {
                            if cached_custom
                                .as_ref()
                                .map(|(cp, _)| cp == p)
                                .unwrap_or(false)
                            {
                                cached_custom.as_ref().map(|(_, b)| b.clone())
                            } else if let Ok(b) = fs::read(p) {
                                cached_custom = Some((p.clone(), b.clone()));
                                Some(b)
                            } else {
                                None
                            }
                        })
                    } else {
                        cache.get(&preset).and_then(|list| {
                            if list.is_empty() {
                                None
                            } else {
                                Some(list[(rng as usize) % list.len()].clone())
                            }
                        })
                    };

                    if let Some(bytes) = bytes_opt {
                        if let Ok(source) = Decoder::new(Cursor::new(bytes)) {
                            if let Ok(sink) = Sink::try_new(&handle) {
                                let jitter = 0.96 + ((rng >> 16) as f32 / 65535.0) * 0.08;
                                sink.set_speed(jitter);
                                sink.set_volume(0.65);
                                sink.append(source);
                                sink.detach();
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
}
