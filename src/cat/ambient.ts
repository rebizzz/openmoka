// Procedural fire / white / brown noise generator + seamless loop nature player.
// Designed to run both inside AudioWorkletGlobalScope and on the main page.
import { IS_DESKTOP, onCatCommand } from '../shared/bridge';

const createAmbientSynthClass = () => {
  let seed = (Date.now() ^ 0x5bd1e995) >>> 0 || 1;
  const TAU = Math.PI * 2;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const white = () => rand() * 2 - 1;
  const between = (lo: number, hi: number) => lo + (hi - lo) * rand();

  const makeBrown = () => {
    let acc = 0;
    return () => {
      acc = (acc + white() * 0.02) * 0.998;
      return acc * 3;
    };
  };

  class LowPass {
    y = 0;
    alpha: number;
    constructor(sr: number, freq: number) {
      this.alpha = 1 - Math.exp((-TAU * freq) / sr);
    }
    step(x: number) {
      this.y += (x - this.y) * this.alpha;
      return this.y;
    }
  }

  class BandPass {
    b0: number;
    b2: number;
    a1: number;
    a2: number;
    x1 = 0;
    x2 = 0;
    y1 = 0;
    y2 = 0;
    constructor(sr: number, freq: number, q: number) {
      const w = (TAU * freq) / sr;
      const al = Math.sin(w) / (2 * q);
      const c = Math.cos(w);
      const a0 = 1 + al;
      this.b0 = al / a0;
      this.b2 = -al / a0;
      this.a1 = (-2 * c) / a0;
      this.a2 = (1 - al) / a0;
    }
    step(x: number) {
      const y = this.b0 * x + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
      this.x2 = this.x1;
      this.x1 = x;
      this.y2 = this.y1;
      this.y1 = y;
      return y;
    }
  }

  const makeDrift = (sr: number, lo: number, hi: number, minS: number, maxS: number, glideS: number) => {
    let val = between(lo, hi);
    let target = val;
    let left = 0;
    const rate = 1 / (glideS * sr);
    return () => {
      if (--left <= 0) {
        target = between(lo, hi);
        left = between(minS, maxS) * sr;
      }
      val += (target - val) * rate;
      return val;
    };
  };

  const makeCrackle = (sr: number, amp: number, decay: number, filter: BandPass) => {
    const k = Math.exp(-1 / (decay * sr));
    let env = 1;
    return (): number | null => {
      env *= k;
      return env < 1e-4 ? null : filter.step(white()) * env * amp;
    };
  };

  const GENERATORS: Record<string, (sr: number) => () => number> = {
    white: () => () => white() * 0.078,
    brown: () => {
      const b = makeBrown();
      return () => b() * 0.317;
    },
    fire: (sr: number) => {
      const b = makeBrown();
      const roar = new LowPass(sr, 160);
      const flicker = makeDrift(sr, 0.6, 1, 1, 3, 0.8);
      const hiss = new BandPass(sr, 5000, 0.6);
      const pops: Array<() => number | null> = [];
      return () => {
        if (rand() < 3.5 / sr) {
          pops.push(
            makeCrackle(sr, between(0.3, 0.9), between(0.003, 0.012), new BandPass(sr, between(1500, 5000), 1.2))
          );
        }
        if (rand() < 0.12 / sr) {
          for (let i = 0; i < 3; i++) {
            pops.push(makeCrackle(sr, between(0.1, 0.35), 0.004, new BandPass(sr, between(2500, 6000), 1.5)));
          }
        }
        let sample = roar.step(b()) * 0.9 * flicker() + hiss.step(white()) * 0.04;
        for (let i = pops.length - 1; i >= 0; i--) {
          const v = pops[i]();
          if (v === null) pops.splice(i, 1);
          else sample += v;
        }
        return sample * 0.491;
      };
    },
  };

  const IDS = Object.keys(GENERATORS);

  return class AmbientSynth {
    sr: number;
    channels: Record<string, () => number> = {};
    target: Record<string, number> = {};
    gain: Record<string, number> = {};
    smooth: number;
    dc: LowPass;

    constructor(sr: number) {
      this.sr = sr;
      this.smooth = 1 / (0.3 * sr);
      this.dc = new LowPass(sr, 20);
    }

    set(levels: Record<string, number>) {
      for (const id of IDS) {
        const v = Number(levels && levels[id]) || 0;
        this.target[id] = Math.max(0, Math.min(1, v));
      }
    }

    render(out: Float32Array, len: number) {
      out.fill(0, 0, len);
      for (const id of IDS) {
        const w = this.target[id] || 0;
        const goal = w * w;
        let g = this.gain[id] || 0;
        if (g === 0 && goal === 0) continue;
        const fn = this.channels[id] || (this.channels[id] = GENERATORS[id](this.sr));
        const k = this.smooth;
        for (let i = 0; i < len; i++) {
          g += (goal - g) * k;
          out[i] += fn() * g;
        }
        if (goal === 0 && g < 1e-5) g = 0;
        this.gain[id] = g;
      }
      for (let i = 0; i < len; i++) {
        out[i] -= this.dc.step(out[i]);
      }
    }
  };
};

if (typeof window !== 'undefined') {
  interface TrackState {
    g: GainNode;
    src: AudioBufferSourceNode | null;
    want: number;
    timer: number;
  }

  window.__amb = {
    FILES: { rain: 1, thunder: 1, ocean: 1, birds: 1, grass: 1, paddy: 1, stream: 1 } as Record<string, number>,
    ctx: null as AudioContext | null,
    out: null as DynamicsCompressorNode | null,
    node: null as AudioNode | null,
    port: null as MessagePort | null,
    synth: null as { set: (l: Record<string, number>) => void } | null,
    booting: null as Promise<void> | null,
    tracks: {} as Record<string, TrackState>,
    buffers: {} as Record<string, Promise<AudioBuffer>>,
    levels: {} as Record<string, number>,
    playing: false,
    sleepTimer: 0,

    async start() {
      const AC = window.AudioContext || window.webkitAudioContext!;
      const ctx = (this.ctx = new AC());
      const out = (this.out = ctx.createDynamicsCompressor());
      out.threshold.value = -6;
      out.knee.value = 6;
      out.ratio.value = 12;
      out.attack.value = 0.003;
      out.release.value = 0.25;
      out.connect(ctx.destination);

      try {
        const workletCode = `const AmbientSynth = (${createAmbientSynthClass.toString()})();
          registerProcessor('moka-ambient', class extends AudioWorkletProcessor {
            constructor() {
              super();
              this.s = new AmbientSynth(sampleRate);
              this.port.onmessage = (ev) => this.s.set(ev.data);
            }
            process(_, outs) {
              const ch0 = outs[0][0];
              this.s.render(ch0, ch0.length);
              for (let c = 1; c < outs[0].length; c++) outs[0][c].set(ch0);
              return true;
            }
          });`;
        const dataUrl = 'data:application/javascript;base64,' + btoa(unescape(encodeURIComponent(workletCode)));
        const blobUrl = URL.createObjectURL(new Blob([workletCode], { type: 'application/javascript' }));
        let ok = false;
        for (const u of [dataUrl, blobUrl]) {
          try {
            await ctx.audioWorklet.addModule(u);
            ok = true;
            break;
          } catch {}
        }
        if (!ok) throw new Error('AudioWorklet unavailable');
        const wn = new AudioWorkletNode(ctx, 'moka-ambient', {
          numberOfInputs: 0,
          outputChannelCount: [2],
        });
        this.node = wn;
        this.port = wn.port;
      } catch {
        const Synth = createAmbientSynthClass();
        const s = (this.synth = new Synth(ctx.sampleRate));
        const sp = ctx.createScriptProcessor(4096, 0, 1);
        sp.onaudioprocess = (ev) => {
          const ch = ev.outputBuffer.getChannelData(0);
          s.render(ch, ch.length);
        };
        this.node = sp;
      }
      this.node.connect(out);
    },

    fetchBytes(url: string): Promise<ArrayBuffer> {
      return fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.arrayBuffer();
        })
        .catch(
          () =>
            new Promise<ArrayBuffer>((resolve, reject) => {
              const xhr = new XMLHttpRequest();
              xhr.open('GET', url);
              xhr.responseType = 'arraybuffer';
              xhr.onload = () => (xhr.response && xhr.response.byteLength ? resolve(xhr.response) : reject());
              xhr.onerror = reject;
              xhr.send();
            })
        );
    },

    makeLoopBuffer(buf: AudioBuffer): AudioBuffer {
      const ctx = this.ctx!;
      const sr = buf.sampleRate;
      const trim = Math.round(0.1 * sr);
      const avail = buf.length - 2 * trim;
      const xfade = Math.min(Math.round(4 * sr), Math.floor(avail / 4));
      const len = avail - xfade;
      const out = ctx.createBuffer(buf.numberOfChannels, len, sr);
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const src = buf.getChannelData(c).subarray(trim, trim + avail);
        const dst = out.getChannelData(c);
        for (let i = 0; i < len - xfade; i++) dst[i] = src[xfade + i];
        for (let j = 0; j < xfade; j++) {
          const t = j / xfade;
          dst[len - xfade + j] =
            src[avail - xfade + j] * Math.cos((t * Math.PI) / 2) + src[j] * Math.sin((t * Math.PI) / 2);
        }
      }
      return out;
    },

    loadTrack(id: string): Promise<AudioBuffer> {
      if (this.buffers[id]) return this.buffers[id];
      const base = 'sounds/ambient/';
      this.buffers[id] = this.fetchBytes(`${base}${id}.mp3`)
        .then(
          (ab: ArrayBuffer) =>
            new Promise<AudioBuffer>((ok, fail) => this.ctx!.decodeAudioData(ab, ok, fail))
        )
        .then((decoded: AudioBuffer) => this.makeLoopBuffer(decoded))
        .catch((err: unknown) => {
          delete this.buffers[id];
          throw err;
        });
      return this.buffers[id];
    },

    apply() {
      const ctx = this.ctx!;
      const now = ctx.currentTime;
      const lv = this.levels;
      const active = this.playing;

      const synthLevels: Record<string, number> = {};
      for (const id of ['white', 'brown', 'fire']) synthLevels[id] = active ? lv[id] || 0 : 0;
      if (this.port) this.port.postMessage(synthLevels);
      else if (this.synth) this.synth.set(synthLevels);

      for (const id in this.FILES) {
        const v = active ? Math.max(0, Math.min(1, Number(lv[id]) || 0)) : 0;
        const gain = v * v * this.FILES[id];
        let tr = this.tracks[id];
        if (!tr && gain > 0) {
          tr = this.tracks[id] = { g: ctx.createGain(), src: null, want: gain, timer: 0 };
          tr.g.gain.value = 0;
          tr.g.connect(this.out!);
          this.loadTrack(id)
            .then((buf: AudioBuffer) => {
              if (this.tracks[id] !== tr) return;
              const s = (tr.src = ctx.createBufferSource());
              s.buffer = buf;
              s.loop = true;
              s.connect(tr.g);
              s.start(0, Math.random() * buf.duration);
              tr.g.gain.setTargetAtTime(tr.want, ctx.currentTime, 0.5);
            })
            .catch(() => {
              if (this.tracks[id] === tr) {
                tr.g.disconnect();
                delete this.tracks[id];
              }
            });
        } else if (tr) {
          tr.want = gain;
          window.clearTimeout(tr.timer);
          if (tr.src) tr.g.gain.setTargetAtTime(gain, now, gain > 0 ? 0.25 : 0.4);
          if (gain === 0) {
            tr.timer = window.setTimeout(() => {
              if (this.tracks[id] !== tr || tr.want > 0) return;
              try {
                tr.src && tr.src.stop();
              } catch {}
              tr.g.disconnect();
              delete this.tracks[id];
            }, 3000);
          }
        }
      }
    },

    set(levels: Record<string, number>, play: boolean) {
      this.levels = levels || {};
      const any = Object.values(this.levels).some((x) => Number(x) > 0);
      this.playing = !!(play && any);
      if (this.playing) {
        window.clearTimeout(this.sleepTimer);
        if (!this.ctx) this.booting = this.start();
        Promise.resolve(this.booting).then(() => {
          if (this.ctx!.state === 'suspended') {
            this.ctx!.resume().catch(() => {});
            const unlock = () => {
              if (this.playing && this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().then(() => this.apply()).catch(() => {});
              }
            };
            window.addEventListener('pointerdown', unlock, { once: true });
            window.addEventListener('keydown', unlock, { once: true });
          }
          this.apply();
        });
      } else if (this.ctx) {
        Promise.resolve(this.booting).then(() => {
          this.apply();
          window.clearTimeout(this.sleepTimer);
          this.sleepTimer = window.setTimeout(() => {
            if (!this.playing && this.ctx) this.ctx.suspend();
          }, 2500);
        });
      }
    },
  } as any;

  if (IS_DESKTOP) {
    void onCatCommand((command) => {
      if (command.type === 'ambient') {
        window.__amb?.set(command.levels, command.play);
      }
    });
  }
}
