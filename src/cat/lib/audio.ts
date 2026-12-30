export interface CatAudio {
  audio: () => AudioContext | null;
  chime: () => void;
  meow: (short: boolean) => void;
  purrStart: () => void;
  purrStop: () => void;
}

export function createCatAudio(isSoundEnabled: () => boolean): CatAudio {
  let ctx: AudioContext | null = null;
  let purr: { src: AudioBufferSourceNode; lfo: OscillatorNode; out: GainNode } | null = null;

  function audio(): AudioContext | null {
    if (!isSoundEnabled()) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    } catch {
      return null;
    }
    return ctx;
  }

  function chime() {
    const a = audio();
    if (!a) return;
    [784, 988, 1175].forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.16;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 1);
    });
  }

  function meow(short: boolean) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime, len = short ? 0.28 : 0.7;
    const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(short ? 620 : 520, t);
    o.frequency.linearRampToValueAtTime(short ? 820 : 860, t + len * 0.35);
    o.frequency.linearRampToValueAtTime(short ? 700 : 430, t + len);
    f.type = 'bandpass';
    f.Q.value = 2.2;
    f.frequency.setValueAtTime(900, t);
    f.frequency.linearRampToValueAtTime(1700, t + len * 0.4);
    f.frequency.linearRampToValueAtTime(1000, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.05);
    g.gain.setValueAtTime(0.22, t + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(f).connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }

  function purrStart() {
    const a = audio();
    if (!a || purr) return;
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const am = a.createGain();
    am.gain.value = 0.5;
    const lfo = a.createOscillator();
    lfo.frequency.value = 23;
    const lfoG = a.createGain();
    lfoG.gain.value = 0.5;
    lfo.connect(lfoG).connect(am.gain);
    const out = a.createGain();
    out.gain.setValueAtTime(0, a.currentTime);
    out.gain.linearRampToValueAtTime(0.55, a.currentTime + 0.25);
    src.connect(lp).connect(am).connect(out).connect(a.destination);
    src.start();
    lfo.start();
    purr = { src, lfo, out };
  }

  function purrStop() {
    if (!purr || !ctx) return;
    const p = purr;
    purr = null;
    p.out.gain.cancelScheduledValues(ctx.currentTime);
    p.out.gain.setValueAtTime(p.out.gain.value, ctx.currentTime);
    p.out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    setTimeout(() => {
      try {
        p.src.stop();
        p.lfo.stop();
      } catch {}
    }, 400);
  }

  return { audio, chime, meow, purrStart, purrStop };
}
