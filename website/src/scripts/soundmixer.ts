import { $, $$, demoBaseUrl } from './dom';

type SoundId = 'rain' | 'thunder' | 'ocean' | 'birds' | 'grass' | 'paddy' | 'stream' | 'fire' | 'white' | 'brown';

const SOUND_FILES: Partial<Record<SoundId, string>> = {
  rain: 'rain.mp3',
  thunder: 'thunder.mp3',
  ocean: 'ocean.mp3',
  birds: 'birds.mp3',
  grass: 'grass.mp3',
  paddy: 'paddy.mp3',
  stream: 'stream.mp3',
};

const MIX_LEVELS: Record<string, { label: string; levels: Partial<Record<SoundId, number>> }> = {
  'rainy-night': { label: 'Rainy night', levels: { rain: 50, thunder: 30, fire: 25 } },
  'deep-focus': { label: 'Deep focus', levels: { brown: 45, rain: 40 } },
  seaside: { label: 'Seaside', levels: { ocean: 55, birds: 15 } },
  countryside: { label: 'Countryside', levels: { birds: 40, grass: 40, paddy: 20 } },
  'by-fire': { label: 'By the fire', levels: { fire: 55, rain: 20 } },
  'evening-fields': { label: 'Evening fields', levels: { paddy: 50, grass: 25 } },
};

const ALL_SOUND_IDS: SoundId[] = ['rain', 'thunder', 'ocean', 'birds', 'grass', 'paddy', 'stream', 'fire', 'white', 'brown'];

interface SynthVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export function initAmbientMixer(catFrames: HTMLIFrameElement[]): void {
  const soundTiles = $$<HTMLButtonElement>('[data-sound]');
  const mixButtons = $$<HTMLButtonElement>('[data-mix]');
  const soundToggle = $<HTMLButtonElement>('[data-sound-toggle]');
  const soundStatus = $<HTMLElement>('[data-sound-status]');
  const masterRange = $<HTMLInputElement>('[data-sound-master]');
  const masterOut = $<HTMLElement>('[data-sound-master-out]');
  if (!soundTiles.length && !mixButtons.length && !soundToggle) return;

  const levels: Record<SoundId, number> = {
    rain: 0, thunder: 0, ocean: 0, birds: 0, grass: 0,
    paddy: 0, stream: 0, fire: 0, white: 0, brown: 0,
  };
  const fileAudios = new Map<SoundId, HTMLAudioElement>();
  const synthVoices = new Map<SoundId, SynthVoice>();
  let audioCtx: AudioContext | null = null;
  let playing = false;
  let master = masterRange ? Number(masterRange.value) / 100 : 0.65;
  let activeMix: string | null = null;

  function ensureAudioCtx(): AudioContext | null {
    if (audioCtx) return audioCtx;
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    return audioCtx;
  }

  function makeNoiseBuffer(ctx: AudioContext, id: SoundId): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 4);
    const fade = Math.floor(ctx.sampleRate * 0.15);
    const raw = new Float32Array(length + fade);
    if (id === 'brown') {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        raw[i] = last * 3.2;
      }
    } else if (id === 'fire') {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        const pop = Math.random() < 0.0008 ? (Math.random() * 2 - 1) * 1.6 : 0;
        raw[i] = last * 2.2 + pop * 0.8 + white * 0.04;
      }
    } else {
      for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1;
    }
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      if (i < fade) {
        const t = i / fade;
        data[i] = raw[i] * t + raw[i + length] * (1 - t);
      } else {
        data[i] = raw[i];
      }
    }
    return buffer;
  }

  function ensureSynth(id: SoundId): SynthVoice | null {
    const ctx = ensureAudioCtx();
    if (!ctx) return null;
    const existing = synthVoices.get(id);
    if (existing) return existing;
    const source = ctx.createBufferSource();
    source.buffer = makeNoiseBuffer(ctx, id);
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    if (id === 'white') {
      source.connect(gain);
    } else {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = id === 'brown' ? 420 : 1800;
      source.connect(filter).connect(gain);
    }
    gain.connect(ctx.destination);
    source.start();
    const voice: SynthVoice = { source, gain };
    synthVoices.set(id, voice);
    return voice;
  }

  function ensureFileAudio(id: SoundId): HTMLAudioElement | null {
    const file = SOUND_FILES[id];
    if (!file) return null;
    let el = fileAudios.get(id);
    if (!el) {
      el = new Audio(`${demoBaseUrl(catFrames)}/sounds/ambient/${file}`);
      el.loop = true;
      el.preload = 'auto';
      fileAudios.set(id, el);
    }
    return el;
  }

  function applySound(id: SoundId) {
    const level = levels[id];
    const volume = Math.min(1, (level / 100) * master * 0.8);
    if (SOUND_FILES[id]) {
      const el = ensureFileAudio(id);
      if (!el) return;
      if (playing && level > 0) {
        el.volume = volume;
        if (el.paused) void el.play().catch(() => undefined);
      } else {
        el.pause();
      }
      return;
    }
    const ctx = audioCtx;
    const voice = playing && level > 0 ? ensureSynth(id) : synthVoices.get(id);
    if (voice && ctx) {
      voice.gain.gain.setTargetAtTime(playing ? (level / 100) * master * 0.22 : 0, ctx.currentTime, 0.05);
    }
  }

  const applyMixer = () => ALL_SOUND_IDS.forEach(applySound);

  function updateSoundUI() {
    soundTiles.forEach((tile) => {
      const id = tile.dataset.sound as SoundId;
      tile.setAttribute('aria-pressed', String((levels[id] ?? 0) > 0));
    });
    mixButtons.forEach((button) => {
      const on = button.dataset.mix === activeMix;
      button.classList.toggle('on', on);
      button.setAttribute('aria-pressed', String(on));
    });
    if (soundToggle) soundToggle.textContent = playing ? 'Pause ambience' : 'Play ambience';
    const active = ALL_SOUND_IDS.filter((id) => levels[id] > 0);
    if (soundStatus) {
      if (playing) {
        const mixLabel = activeMix ? MIX_LEVELS[activeMix]?.label : '';
        soundStatus.textContent = mixLabel
          ? `${mixLabel} mix · playing locally`
          : `${active.length} sound${active.length === 1 ? '' : 's'} · playing locally`;
      } else if (active.length) {
        soundStatus.textContent = 'Paused · press play to listen';
      } else {
        soundStatus.textContent = 'Pick a sound or a mix';
      }
    }
    if (masterOut && masterRange) masterOut.textContent = `${masterRange.value}%`;
  }

  function startPlaying() {
    const ctx = ensureAudioCtx();
    if (ctx) void ctx.resume().catch(() => undefined);
    playing = true;
    applyMixer();
    updateSoundUI();
  }

  function stopPlaying() {
    playing = false;
    fileAudios.forEach((el) => el.pause());
    if (audioCtx) {
      synthVoices.forEach((voice) => voice.gain.gain.setTargetAtTime(0, audioCtx!.currentTime, 0.04));
    }
    updateSoundUI();
  }

  function setActiveMix(id: string) {
    const mix = MIX_LEVELS[id];
    if (!mix) return;
    ALL_SOUND_IDS.forEach((soundId) => {
      levels[soundId] = mix.levels[soundId] ?? 0;
    });
    activeMix = id;
    if (!playing) startPlaying();
    else {
      applyMixer();
      updateSoundUI();
    }
  }

  soundTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      const id = tile.dataset.sound as SoundId;
      if (!id) return;
      const wasOn = (levels[id] ?? 0) > 0;
      levels[id] = wasOn ? 0 : 55;
      activeMix = null;
      if (!wasOn && !playing && ALL_SOUND_IDS.some((soundId) => levels[soundId] > 0)) startPlaying();
      else {
        applyMixer();
        updateSoundUI();
      }
    });
  });

  mixButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const id = button.dataset.mix;
      if (!id) return;
      if (activeMix === id && playing) stopPlaying();
      else setActiveMix(id);
    });
  });

  soundToggle?.addEventListener('click', () => {
    if (playing) stopPlaying();
    else if (!ALL_SOUND_IDS.some((id) => levels[id] > 0)) setActiveMix('rainy-night');
    else startPlaying();
  });

  masterRange?.addEventListener('input', () => {
    master = Number(masterRange.value) / 100;
    if (masterOut) masterOut.textContent = `${masterRange.value}%`;
    if (playing) applyMixer();
  });
  updateSoundUI();
}
