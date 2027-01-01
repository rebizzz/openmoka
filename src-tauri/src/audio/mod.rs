mod cache;

use rodio::{OutputStream, OutputStreamHandle};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Sender};
use std::time::{Duration, Instant};

pub use cache::{AUDIO_EXTENSIONS, validate_custom_audio};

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

pub fn spawn_audio_thread() -> Sender<AudioCmd> {
    let (tx, rx) = mpsc::channel::<AudioCmd>();
    let (probe_tx, probe_rx) = mpsc::sync_channel::<bool>(1);

    std::thread::spawn(move || {
        let packs = cache::load_embedded_packs();
        let mut output: Option<(OutputStream, OutputStreamHandle)> =
            match OutputStream::try_default() {
                Ok(pair) => {
                    AUDIO_AVAILABLE.store(true, Ordering::Release);
                    let _ = probe_tx.send(true);
                    Some(pair)
                }
                Err(err) => {
                    AUDIO_AVAILABLE.store(false, Ordering::Release);
                    eprintln!("[audio] no default audio output device available: {err}");
                    let _ = probe_tx.send(false);
                    None
                }
            };
        let mut last_retry = Instant::now();
        let mut rng: u32 = 0x1234_5678;
        let mut cached_custom: Option<cache::CachedCustomAudio> = None;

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
                            .and_then(|p| cache::load_custom_cached(&mut cached_custom, p))
                            .map(cache::AudioPayload::Custom)
                    } else {
                        cache::select_pack_sample(&packs, &preset, rng)
                            .map(cache::AudioPayload::Static)
                    };

                    if let Some(bytes) = payload
                        && let Err(err) = cache::play_payload(handle, bytes, &preset, rng)
                    {
                        eprintln!("[audio] {err}");
                        if err.starts_with("sink init") {
                            AUDIO_AVAILABLE.store(false, Ordering::Release);
                            output = None;
                            last_retry = Instant::now();
                        }
                    }
                }
            }
        }
    });

    let _ = probe_rx.recv_timeout(Duration::from_millis(500));
    tx
}
