(() => {
  interface CoatSpec {
    name: string;
    sheen: string;
    leg: string;
    irisLight: string;
    irisDark: string;
    lid: string;
    earin: string;
    coat: string;
    belly: string;
    mask: string;
    paw: string;
    earout: string;
    tail: string;
    iris: string;
    pupil: string;
    nose: string;
    line: string;
    stripe: string;
    rim: string;
    stripeO: number;
  }

  interface KeyEntry {
    x: number;
    y: number;
    el: SVGGElement;
    t: ReturnType<typeof setTimeout> | number;
    m?: string;
    down?: SVGGElement | null;
  }

  interface TodoItem {
    id: string;
    t: string;
    done?: number;
  }

  interface LogEntry {
    at: number;
    d: string;
    h: number;
    m: number;
    t: string;
    ok?: boolean;
  }

  interface NipParticle {
    type: 'Leaf' | 'Leaf2' | 'Heart' | 'Spark' | 'Zee';
    t0: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    spin: number;
    g: number;
    drag: number;
    s: number;
    life: number;
    sway: number;
    swayF: number;
    fade: number;
    pop?: boolean;
    twinkle?: boolean;
    nap?: boolean;
    el?: SVGUseElement;
  }

  const COATS: Record<string, CoatSpec> = {
    black:   { name: 'Black',        sheen: 'rgba(255, 248, 236, .16)', leg: '#141318', irisLight: '#EEFF9D', irisDark: '#4E7E0B', lid: '#070609', earin: '#DC7867', coat: '#141318', belly: '#141318', mask: '#141318', paw: '#141318', earout: '#141318', tail: '#141318', iris: '#C4F43A', pupil: '#0A090D', nose: '#A86E66', line: '#F4EDE0', stripe: '#141318', rim: 'rgba(255, 248, 236, .22)', stripeO: 0 },
    tuxedo:  { name: 'Tuxedo',       sheen: 'rgba(255, 248, 236, .16)', leg: '#141318', irisLight: '#EEFF9D', irisDark: '#4E7E0B', lid: '#070609', earin: '#E99B94', coat: '#141318', belly: '#F7F2E7', mask: '#F7F2E7', paw: '#F7F2E7', earout: '#141318', tail: '#141318', iris: '#C4F43A', pupil: '#0A090D', nose: '#E88A84', line: '#F4EDE0', stripe: '#141318', rim: 'rgba(255, 248, 236, .22)', stripeO: 0 },
    ginger:  { name: 'Ginger',       sheen: 'rgba(255, 242, 222, .52)', leg: '#E38338', irisLight: '#E4F7A6', irisDark: '#4E7A1A', lid: '#6E3A14', earin: '#F1A08C', coat: '#E38338', belly: '#FFF2DF', mask: '#FFF2DF', paw: '#E38338', earout: '#E38338', tail: '#E38338', iris: '#A8DB48', pupil: '#2A1A0E', nose: '#E88386', line: '#2C221E', stripe: '#B85C1C', rim: 'rgba(22, 19, 24, .28)', stripeO: 0.85 },
    tabby:   { name: 'Grey tabby',   sheen: 'rgba(255, 255, 255, .42)', leg: '#8A919C', irisLight: '#FFF4A8', irisDark: '#8C7A12', lid: '#3E424A', earin: '#E9A0A8', coat: '#8A919C', belly: '#EFECE6', mask: '#EFECE6', paw: '#8A919C', earout: '#8A919C', tail: '#8A919C', iris: '#E8D64A', pupil: '#1E1F22', nose: '#E3848E', line: '#262429', stripe: '#525862', rim: 'rgba(22, 19, 24, .28)', stripeO: 0.8 },
    white:   { name: 'White',        sheen: 'rgba(140, 125, 110, .3)',  leg: '#F7F1E6', irisLight: '#D4EEFF', irisDark: '#2E6FA8', lid: '#8A7E74', earin: '#F09EA8', coat: '#F7F1E6', belly: '#F7F1E6', mask: '#F7F1E6', paw: '#F7F1E6', earout: '#F7F1E6', tail: '#F7F1E6', iris: '#7CC3F2', pupil: '#1C2B3A', nose: '#EA919C', line: '#524942', stripe: '#F7F1E6', rim: 'rgba(22, 19, 24, .28)', stripeO: 0 },
    siamese: { name: 'Siamese',      sheen: 'rgba(255, 255, 255, .35)', leg: '#4E3A2F', irisLight: '#D2EDFF', irisDark: '#2563A0', lid: '#3A2A21', earin: '#8C6254', coat: '#EFE3D2', belly: '#F8F1E6', mask: '#4E3A2F', paw: '#4E3A2F', earout: '#4E3A2F', tail: '#4E3A2F', iris: '#79C1F5', pupil: '#14202C', nose: '#2E2019', line: '#F4EDE0', stripe: '#EFE3D2', rim: 'rgba(22, 19, 24, .28)', stripeO: 0 },
    blue:    { name: 'Russian Blue', sheen: 'rgba(255, 255, 255, .32)', leg: '#7B8A9E', irisLight: '#D6FFE2', irisDark: '#1D7A45', lid: '#3B4453', earin: '#C89EA8', coat: '#7B8A9E', belly: '#7B8A9E', mask: '#7B8A9E', paw: '#7B8A9E', earout: '#7B8A9E', tail: '#7B8A9E', iris: '#5FD38C', pupil: '#131920', nose: '#4E5868', line: '#F2F4F7', stripe: '#7B8A9E', rim: 'rgba(22, 19, 24, .28)', stripeO: 0 },
  };
  Object.assign(COATS, {
    calico:        { ...COATS.white, name: 'Calico',          iris: '#BACE72' },
    tortoiseshell: { ...COATS.black, name: 'Tortoiseshell',   iris: '#D5AF55' },
    longhair:      { ...COATS.tabby, name: 'Fluffy longhair' },
  });

  const LINES = {
    ready: 'Click the clock to start.',
    focus: ['Typing with you.', "I'm guarding the timer.", 'Eyes on your work, not me.', "You're doing great. Mrrp.", "Click click. We're working."],
    paused: 'Paused. Click the clock to carry on.',
    lastMin: 'One more minute… then we nap.',
    breakSmall: 'Break! Stretch with me.',
    breakOver: "Break's over. Ready when you are.",
    pat: 'prrrr…',
    tap: 'Mrrp?',
    sleepy: 'zzz…',
  };

  const $ = (id: string): HTMLElement | null => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';

  const catEl = $('cat') as unknown as SVGSVGElement;
  const lyingEl = $('lyingCat') as unknown as SVGSVGElement;
  window.MOKA_SPRITES?.mountCatStage(catEl, lyingEl);

  const DESKTOP = !!(window.__PC_DESKTOP && window.webkit?.messageHandlers?.pc);
  const native = (o: unknown) => {
    try {
      window.webkit?.messageHandlers?.pc?.postMessage(o);
    } catch {}
  };
  if (DESKTOP) document.documentElement.classList.add('desktop');

  const store = {
    get<T>(k: string, d: T): T {
      try {
        if (DESKTOP) {
          const s = window.__PC_STORE || {};
          return k in s ? (JSON.parse(s[k]) as T) : d;
        }
        const v = localStorage.getItem(k);
        return v == null ? d : (JSON.parse(v) as T);
      } catch {
        return d;
      }
    },
    set(k: string, v: unknown) {
      try {
        const j = JSON.stringify(v);
        if (DESKTOP) {
          (window.__PC_STORE = window.__PC_STORE || {})[k] = j;
          native({ type: 'save', key: k, value: j });
          return;
        }
        localStorage.setItem(k, j);
      } catch {}
    },
  };

  interface SettingsMap {
    [key: string]: unknown;
    focus: number;
    short: number;
    long: number;
    every: number;
    size: string;
    coat: string;
    kb: string;
    mouse: string;
    clock: string;
    takeover: boolean;
    sound: boolean;
    auto: boolean;
    keypop: boolean;
    taskNote: string;
    note: string;
    noteColor: string;
    headwear: string;
    eyewear: string;
    neckwear: string;
    cursor: string;
  }

  const settings: SettingsMap = Object.assign(
    {
      focus: 25, short: 5, long: 15, every: 4,
      size: 'medium', coat: 'black', kb: 'classic', mouse: 'classic', clock: 'classic',
      takeover: true, sound: true, auto: false, keypop: false, taskNote: 'on',
      note: 'classic', noteColor: 'yellow', headwear: '', eyewear: '', neckwear: '',
      cursor: 'mochi',
    },
    store.get<Partial<SettingsMap>>('pc-settings', {})
  );

  const todayKey = new Date().toDateString();
  let today = store.get<{ date: string; count: number; minutes: number } | null>('pc-today', null);
  if (!today || today.date !== todayKey) today = { date: todayKey, count: 0, minutes: 0 };

  const dayISO = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const history: Record<string, { count: number; minutes: number }> = store.get('pc-history', {});
  if (today.count && !history[dayISO()]) history[dayISO()] = { count: today.count, minutes: today.minutes };

  let task = String(store.get('pc-task', '') || '');
  let log: LogEntry[] = store.get('pc-log', []);
  if (!Array.isArray(log)) log = [];
  let ask: number | null = store.get('pc-ask', null);
  let todos: TodoItem[] = store.get('pc-todos', []);
  if (!Array.isArray(todos)) todos = [];
  let credited = 0;

  const S = {
    mode: 'focus' as 'focus' | 'short' | 'long',
    running: false,
    endAt: 0,
    remaining: settings.focus * 60000,
    cycle: store.get('pc-cycle', 0),
    length: settings.focus * 60000,
  };
  S.length = S.remaining;

  const dur = (m: string) => (m === 'focus' ? settings.focus : m === 'short' ? settings.short : settings.long) * 60000;
  const fmt = (ms: number) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const left = () => (S.running ? S.endAt - Date.now() : S.remaining);

  // ---------- audio ----------
  let ctx: AudioContext | null = null;
  let purr: { src: AudioBufferSourceNode; lfo: OscillatorNode; out: GainNode } | null = null;
  function audio(): AudioContext | null {
    if (!settings.sound) return null;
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

  // ---------- wake lock ----------
  let lock: WakeLockSentinel | null = null;
  async function keepAwake(on: boolean) {
    try {
      if (on && !lock && navigator.wakeLock) lock = await navigator.wakeLock.request('screen');
      if (!on && lock) {
        await lock.release();
        lock = null;
      }
    } catch {
      lock = null;
    }
  }

  // ---------- keyboard model ----------
  const KB_ROWS: [string, number][][] = [
    [['Backquote', 1], ['Digit1', 1], ['Digit2', 1], ['Digit3', 1], ['Digit4', 1], ['Digit5', 1], ['Digit6', 1], ['Digit7', 1], ['Digit8', 1], ['Digit9', 1], ['Digit0', 1], ['Minus', 1], ['Equal', 1], ['Backspace', 1.5]],
    [['Tab', 1.5], ['KeyQ', 1], ['KeyW', 1], ['KeyE', 1], ['KeyR', 1], ['KeyT', 1], ['KeyY', 1], ['KeyU', 1], ['KeyI', 1], ['KeyO', 1], ['KeyP', 1], ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1]],
    [['CapsLock', 1.75], ['KeyA', 1], ['KeyS', 1], ['KeyD', 1], ['KeyF', 1], ['KeyG', 1], ['KeyH', 1], ['KeyJ', 1], ['KeyK', 1], ['KeyL', 1], ['Semicolon', 1], ['Quote', 1], ['Enter', 1.75]],
    [['ShiftLeft', 2.25], ['KeyZ', 1], ['KeyX', 1], ['KeyC', 1], ['KeyV', 1], ['KeyB', 1], ['KeyN', 1], ['KeyM', 1], ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 2.25]],
    [['Fn', 1], ['ControlLeft', 1], ['AltLeft', 1], ['MetaLeft', 1.25], ['Space', 5], ['MetaRight', 1.25], ['AltRight', 1], ['ArrowLeft', 1], ['ArrowUp', 1], ['ArrowRight', 1]],
  ];
  const ALIAS: Record<string, string> = {
    ArrowDown: 'ArrowUp', Escape: 'Backquote', Delete: 'Backspace', NumpadEnter: 'Enter', ControlRight: 'ControlLeft', IntlBackslash: 'Backquote',
    F1: 'Digit1', F2: 'Digit2', F3: 'Digit3', F4: 'Digit4', F5: 'Digit5', F6: 'Digit6', F7: 'Digit7', F8: 'Digit8', F9: 'Digit9', F10: 'Digit0', F11: 'Minus', F12: 'Equal',
    Numpad0: 'Digit0', Numpad1: 'Digit1', Numpad2: 'Digit2', Numpad3: 'Digit3', Numpad4: 'Digit4', Numpad5: 'Digit5', Numpad6: 'Digit6', Numpad7: 'Digit7', Numpad8: 'Digit8', Numpad9: 'Digit9',
    NumpadAdd: 'Equal', NumpadSubtract: 'Minus', NumpadMultiply: 'Digit8', NumpadDivide: 'Slash', NumpadDecimal: 'Period', NumpadEqual: 'Equal',
    Home: 'ArrowLeft', End: 'ArrowRight', PageUp: 'ArrowUp', PageDown: 'ArrowUp', Insert: 'Backspace', IntlYen: 'Backslash', IntlRo: 'Slash',
  };
  const ANY_KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'];
  const anyKey = (c: string) => {
    let h = 0;
    for (const ch of String(c)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return ANY_KEYS[h % ANY_KEYS.length];
  };
  const KB = { top: 252, bottom: 296, topL: 70, topR: 248, botL: 62, botR: 256 };
  const ACCENT = new Set(['Backquote', 'Enter']);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const keys: Record<string, KeyEntry> = {};
  const LABELS: Record<string, string> = {
    Space: 'space', Enter: 'return', NumpadEnter: 'return', Backspace: 'delete', Delete: 'delete', Tab: 'tab', CapsLock: 'caps',
    ShiftLeft: 'shift', ShiftRight: 'shift', MetaLeft: '⌘', MetaRight: '⌘', AltLeft: '⌥', AltRight: '⌥', ControlLeft: '⌃', ControlRight: '⌃',
    Fn: 'fn', Escape: 'esc', Home: 'home', End: 'end', PageUp: 'pg up', PageDown: 'pg dn', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backquote: '`', Minus: '-', Equal: '=',
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  };
  const keyLabel = (c: string) => LABELS[c] || (/^Key\d+$/.test(c) ? '•' : String(c).replace(/^Key|^Digit|^Numpad/, ''));

  (function buildKeyboard() {
    const r = 6, { top, bottom, topL, topR, botL, botR } = KB;
    const base = `M${topL + r} ${top} L${topR - r} ${top} Q${topR} ${top} ${topR + 0.6} ${top + r} L${botR - 0.4} ${bottom - r} Q${botR} ${bottom} ${botR - r} ${bottom} L${botL + r} ${bottom} Q${botL} ${bottom} ${botL + 0.4} ${bottom - r} L${topL - 0.6} ${top + r} Q${topL} ${top} ${topL + r} ${top} Z`;
    $('kbBase')?.setAttribute('d', base);
    $('kbEdge')?.setAttribute('d', base);
    $('kbEdge')?.setAttribute('transform', 'translate(0 6)');
    const g = $('keys');
    if (!g) return;
    function keySurface(face: string, leftPos: number, y: number, width: number, height: number) {
      const el = document.createElementNS(SVGNS, 'rect');
      for (const [name, value] of Object.entries({ class: face, x: leftPos, y, width, height, rx: 1.5 })) {
        el.setAttribute(name, String(value));
      }
      return el;
    }
    KB_ROWS.slice().reverse().forEach((row, ri) => {
      const y0 = top + 4.5 + ri * 7.6, h = 6.4, yc = y0 + h / 2;
      const t = (yc - top) / (bottom - top);
      const L = lerp(topL, botL, t) + 4.5, R = lerp(topR, botR, t) - 4.5;
      const unit = (R - L) / 14.5;
      let x = L;
      for (const [code, w] of row.slice().reverse()) {
        const kw = w * unit - 1.2;
        const k = document.createElementNS(SVGNS, 'g');
        k.dataset.code = code;
        k.setAttribute('class', ACCENT.has(code) ? 'key accent' : 'key');
        k.setAttribute('transform', `translate(${x + 0.7} ${y0})`);
        const wall = keySurface('wall', 0, 0.8, kw, h);
        const cap = document.createElementNS(SVGNS, 'g');
        cap.setAttribute('class', 'cap');
        cap.appendChild(keySurface('top', 0.55, -0.4, kw - 1.1, h - 0.85));
        const label = keyLabel(code);
        if (label.length === 1) {
          const legend = document.createElementNS(SVGNS, 'text');
          legend.setAttribute('x', String(kw / 2));
          legend.setAttribute('y', '3.4');
          legend.setAttribute('transform', `rotate(180 ${kw / 2} 2.4)`);
          legend.textContent = label;
          cap.appendChild(legend);
        }
        k.append(wall, cap);
        g.appendChild(k);
        keys[code] = { x: x + 0.7 + kw / 2, y: yc, el: k, t: 0 };
        x += w * unit;
      }
    });
  })();

  // ---------- hand-drawn look: fur texture, uneven edges, tufts, chalk lines, tapered whiskers ----------
  const f1 = (v: number) => v.toFixed(1);
  function mulberry(a: number) {
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  interface Pt {
    x: number;
    y: number;
  }
  function spline(pts: Pt[], closed: boolean) {
    const n = pts.length;
    const get = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
    let d = '';
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      d += ` C${f1(p1.x + (p2.x - p0.x) / 6)} ${f1(p1.y + (p2.y - p0.y) / 6)} ${f1(p2.x - (p3.x - p1.x) / 6)} ${f1(p2.y - (p3.y - p1.y) / 6)} ${f1(p2.x)} ${f1(p2.y)}`;
    }
    return d;
  }
  function ribbon(pts: Pt[], w0: number, w1: number, jit?: number[]) {
    const n = pts.length, L: Pt[] = [], R: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / m, ny = (b.x - a.x) / m;
      const u = i / (n - 1);
      const w = ((w0 + (w1 - w0) * Math.pow(u, 0.7)) * 0.5) * (1 - 0.12 * Math.sin(Math.PI * u)) + (jit ? jit[2 * i] : 0);
      const w2 = ((w0 + (w1 - w0) * Math.pow(u, 0.7)) * 0.5) * (1 - 0.12 * Math.sin(Math.PI * u)) + (jit ? jit[2 * i + 1] : 0);
      L.push({ x: pts[i].x + nx * w, y: pts[i].y + ny * w });
      R.push({ x: pts[i].x - nx * w2, y: pts[i].y - ny * w2 });
    }
    const dir = (a: Pt, b: Pt) => {
      const m = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / m, y: (b.y - a.y) / m };
    };
    const te = dir(pts[n - 2], pts[n - 1]), ts = dir(pts[1], pts[0]);
    const ce = { x: pts[n - 1].x + te.x * w1 * 0.8, y: pts[n - 1].y + te.y * w1 * 0.8 };
    const cs = { x: pts[0].x + ts.x * w0 * 0.8, y: pts[0].y + ts.y * w0 * 0.8 };
    R.reverse();
    return `M${f1(L[0].x)} ${f1(L[0].y)}` + spline(L, false) + ` Q${f1(ce.x)} ${f1(ce.y)} ${f1(R[0].x)} ${f1(R[0].y)}` + spline(R, false) + ` Q${f1(cs.x)} ${f1(cs.y)} ${f1(L[0].x)} ${f1(L[0].y)} Z`;
  }
  const TUFT: Record<string, (p: Pt) => boolean> = {
    cheeks: (p) => p.y > 98 && (p.x < 114 || p.x > 202),
    sides: (p) => p.y > 150 && p.y < 262 && (p.x < 108 || p.x > 212),
    thigh: (p) => p.x > 222 && p.y > 215,
    chest: (p) => p.y > 185 || (p.y > 125 && p.y < 135),
    tail: (p) => p.x < 270,
    napBack: (p) => p.y < 96 && p.x > 200 && p.x < 330,
    napHaunch: (p) => p.x > 340 && p.y < 180,
  };
  function roughen(el: SVGGeometryElement) {
    let L = 0;
    try {
      L = el.getTotalLength();
    } catch {}
    if (!L) return;
    const amp = +(el.dataset.amp || 0.8), rnd = mulberry(+(el.dataset.seed || 1));
    const n = Math.max(28, Math.round(L / 3.2));
    const waves = [0, 1, 2].map((i) => ({ f: 3 + i * 4 + Math.floor(rnd() * 3), p: rnd() * 6.283, a: 1 / (i + 1) }));
    const raw: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const q = el.getPointAtLength((L * i) / n);
      raw.push({ x: q.x, y: q.y });
    }
    const c = raw.reduce((acc, q) => ({ x: acc.x + q.x / n, y: acc.y + q.y / n }), { x: 0, y: 0 });
    const pts = raw.map((q, i) => {
      const a = raw[(i - 1 + n) % n], b = raw[(i + 1) % n];
      let tx = b.x - a.x, ty = b.y - a.y;
      const m = Math.hypot(tx, ty) || 1;
      tx /= m;
      ty /= m;
      let nx = ty, ny = -tx;
      if (nx * (q.x - c.x) + ny * (q.y - c.y) < 0) {
        nx = -nx;
        ny = -ny;
      }
      const w = (waves.reduce((acc, v) => acc + v.a * Math.sin((v.f * 6.283 * i) / n + v.p), 0) / 1.83) * amp;
      return { x: q.x + nx * w, y: q.y + ny * w, nx, ny, tx, ty, ox: q.x, oy: q.y };
    });
    if (el.dataset.tufts) {
      const [name, count] = el.dataset.tufts.split(':');
      const fn = TUFT[name];
      if (fn) {
        let cand = pts.map((_, i) => i).filter((i) => fn({ x: pts[i].ox, y: pts[i].oy }));
        for (let k = 0; k < +count && cand.length; k++) {
          const j = cand[Math.floor(rnd() * cand.length)];
          const p = pts[j], len = 2.6 + rnd() * 2.4, sgn = p.ty >= 0 ? 1 : -1;
          p.x += p.nx * len + p.tx * sgn * len * 0.8;
          p.y += p.ny * len + p.ty * sgn * len * 0.8;
          for (const o of [pts[(j - 1 + n) % n], pts[(j + 1) % n]]) {
            o.x -= o.nx * 0.6;
            o.y -= o.ny * 0.6;
          }
          cand = cand.filter((i) => Math.abs(i - j) > 3);
        }
      }
    }
    el.setAttribute('d', `M${f1(pts[0].x)} ${f1(pts[0].y)}` + spline(pts, true) + ' Z');
  }
  function roughenOpen(el: SVGGeometryElement, amp: number, seed: number) {
    let L = 0;
    try {
      L = el.getTotalLength();
    } catch {}
    if (!L) return;
    const rnd = mulberry(seed), n = Math.max(4, Math.round(L / 3)), pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const q = el.getPointAtLength((L * i) / n), q2 = el.getPointAtLength(Math.min(L, (L * i) / n + 0.5));
      const tx = q2.x - q.x, ty = q2.y - q.y, m = Math.hypot(tx, ty) || 1, w = (rnd() - 0.5) * 2 * amp;
      pts.push({ x: q.x - (ty / m) * w, y: q.y + (tx / m) * w });
    }
    el.setAttribute('d', `M${f1(pts[0].x)} ${f1(pts[0].y)}` + spline(pts, false));
  }

  (function handDrawn() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 160;
    const g = cv.getContext('2d')!, rnd = mulberry(42);
    g.lineCap = 'round';
    for (let i = 0; i < 1200; i++) {
      const x = rnd() * 160, y = rnd() * 160, len = 3 + rnd() * 6, a = Math.PI / 2 + (rnd() - 0.5) * 0.9, bend = (rnd() - 0.5) * 2;
      g.strokeStyle = rnd() < 0.35 ? `rgba(255,255,255,${(0.018 + rnd() * 0.035).toFixed(3)})` : `rgba(0,0,0,${(0.06 + rnd() * 0.09).toFixed(3)})`;
      g.lineWidth = 0.6 + rnd() * 0.7;
      for (const [ox, oy] of [[0, 0], [160, 0], [-160, 0], [0, 160], [0, -160]]) {
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(x + ox + (Math.cos(a) * len) / 2 + bend, y + oy + (Math.sin(a) * len) / 2, x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len);
        g.stroke();
      }
    }
    const pat = document.createElementNS(SVGNS, 'pattern');
    pat.setAttribute('id', 'furTex');
    pat.setAttribute('patternUnits', 'userSpaceOnUse');
    pat.setAttribute('width', '70');
    pat.setAttribute('height', '70');
    const img = document.createElementNS(SVGNS, 'image');
    img.setAttribute('href', cv.toDataURL('image/png'));
    img.setAttribute('width', '70');
    img.setAttribute('height', '70');
    pat.appendChild(img);
    catEl.querySelector('defs')?.appendChild(pat);

    const line = $('tailLine') as unknown as SVGGeometryElement | null;
    const tail = $('tailShape');
    if (line && tail) {
      const tl = line.getTotalLength(), tp: Pt[] = [];
      for (let i = 0; i <= 12; i++) {
        const q = line.getPointAtLength((tl * i) / 12);
        tp.push({ x: q.x, y: q.y });
      }
      tail.setAttribute('d', ribbon(tp, 13, 7));
      Object.assign(tail.dataset, { amp: '0.5', tufts: 'tail:2', seed: '23' });
      tail.classList.add('rough');
    }

    if (lyingEl) {
      const mkEl = (tag: string, at: Record<string, string | number>) => {
        const e = document.createElementNS(SVGNS, tag);
        for (const k in at) e.setAttribute(k, String(at[k]));
        return e;
      };
      const lerpN = (a: number, b: number, f: number) => a + (b - a) * f;
      const weave = $('napWeave');
      if (weave) {
        for (let j = 0; j < 4; j++) {
          const f = (j + 0.5) / 4;
          const d = `M${f1(lerpN(30, 52, f))} ${f1(lerpN(186, 258, f))} Q220 ${f1(lerpN(218, 292, f))} ${f1(lerpN(410, 388, f))} ${f1(lerpN(186, 258, f))}`;
          const off = j % 2 ? 0 : 17;
          weave.append(
            mkEl('path', { d, fill: 'none', stroke: '#5E3314', 'stroke-width': 15, 'stroke-dasharray': '22 12', 'stroke-dashoffset': off - 2, 'stroke-linecap': 'round', opacity: 0.55, transform: 'translate(0 2.5)' }),
            mkEl('path', { d, fill: 'none', stroke: '#C98A4E', 'stroke-width': 13.5, 'stroke-dasharray': '22 12', 'stroke-dashoffset': off, 'stroke-linecap': 'round' }),
            mkEl('path', { d, fill: 'none', stroke: '#EBBE86', 'stroke-width': 3, 'stroke-dasharray': '14 20', 'stroke-dashoffset': off - 4, 'stroke-linecap': 'round', opacity: 0.8, transform: 'translate(0 -3.6)' })
          );
        }
      }
      const braid = (gEl: Element | null, d: string, step: number, rx: number, ry: number, fill: string, edge: string) => {
        if (!gEl) return;
        const guide = mkEl('path', { d }) as unknown as SVGPathElement;
        gEl.append(guide);
        const L = guide.getTotalLength();
        guide.remove();
        for (let t = 0; t <= L; t += step) {
          const q = guide.getPointAtLength(t), q2 = guide.getPointAtLength(Math.min(L, t + 1)), q0 = guide.getPointAtLength(Math.max(0, t - 1));
          const a = (Math.atan2(q2.y - q0.y, q2.x - q0.x) * 180) / Math.PI + 38;
          const tr = `translate(${f1(q.x)} ${f1(q.y)}) rotate(${f1(a)})`;
          gEl.append(
            mkEl('ellipse', { rx, ry, fill, stroke: edge, 'stroke-width': 1.3, transform: tr }),
            mkEl('path', { d: `M${f1(-rx * 0.55)} ${f1(-ry * 0.35)} Q0 ${f1(-ry * 0.8)} ${f1(rx * 0.55)} ${f1(-ry * 0.35)}`, fill: 'none', stroke: '#F3D2A2', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.75, transform: tr })
          );
        }
      };
      braid($('napRimBack'), 'M30 186 A190 42 0 0 1 410 186', 9.5, 9, 5.6, '#BE814A', '#6E3F1B');
      braid($('napRimFront'), 'M30 186 Q 220 220 410 186', 9, 10.5, 6.4, '#D69A5C', '#6E3F1B');
    }

    const drawn = lyingEl ? [catEl, lyingEl] : [catEl];
    drawn.forEach((svgNode) => svgNode.querySelectorAll<SVGGeometryElement>('.rough').forEach(roughen));
    drawn.forEach((svgNode, k) => svgNode.querySelectorAll<SVGGeometryElement>('.rough-open').forEach((el, i) => roughenOpen(el, k ? 0.6 : 0.35, 100 + 50 * k + i)));

    document.querySelectorAll('.tex').forEach((el) => {
      const t = el.cloneNode(false) as SVGElement;
      t.removeAttribute('id');
      t.removeAttribute('class');
      t.removeAttribute('opacity');
      t.setAttribute('style', 'fill: url(#furTex); stroke: none');
      t.setAttribute('pointer-events', 'none');
      t.classList.add('furClone');
      el.after(t);
    });

    const patSrc = pat.outerHTML;
    const groups = new Map<ParentNode, SVGElement[]>();
    document.querySelectorAll<SVGElement>('.furClone').forEach((c) => {
      const k = c.parentNode;
      if (k) {
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(c);
      }
    });
    groups.forEach((clones) => {
      let b: { x: number; y: number; x2: number; y2: number } | null = null;
      for (const c of clones) {
        const r = (c as unknown as SVGGraphicsElement).getBBox();
        b = b
          ? { x: Math.min(b.x, r.x), y: Math.min(b.y, r.y), x2: Math.max(b.x2, r.x + r.width), y2: Math.max(b.y2, r.y + r.height) }
          : { x: r.x, y: r.y, x2: r.x + r.width, y2: r.y + r.height };
      }
      if (!b || b.x2 - b.x < 1) return;
      const w = b.x2 - b.x, h = b.y2 - b.y, k = 3;
      const src = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * k}" height="${h * k}" viewBox="${b.x} ${b.y} ${w} ${h}"><defs>${patSrc}</defs>${clones.map((c) => c.outerHTML).join('')}</svg>`;
      const im = new Image();
      im.onload = () => {
        const cv2 = document.createElement('canvas');
        cv2.width = Math.ceil(w * k);
        cv2.height = Math.ceil(h * k);
        cv2.getContext('2d')?.drawImage(im, 0, 0, cv2.width, cv2.height);
        const pic = document.createElementNS(SVGNS, 'image');
        pic.setAttribute('href', cv2.toDataURL('image/png'));
        pic.setAttribute('x', String(b!.x));
        pic.setAttribute('y', String(b!.y));
        pic.setAttribute('width', String(w));
        pic.setAttribute('height', String(h));
        pic.setAttribute('preserveAspectRatio', 'none');
        pic.setAttribute('pointer-events', 'none');
        clones[0].before(pic);
        clones.forEach((c) => c.remove());
      };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src);
    });

    drawn.forEach((svgNode, k) =>
      svgNode.querySelectorAll<SVGGeometryElement>('.chalk').forEach((el, i) => {
        roughenOpen(el, 0.5, 200 + 20 * k + i);
        const dust = el.cloneNode(false) as SVGElement;
        dust.removeAttribute('class');
        dust.setAttribute('stroke-width', k ? '4' : '2.6');
        dust.setAttribute('opacity', '.18');
        el.before(dust);
        el.setAttribute('stroke-width', k ? '2.1' : '1.25');
        el.setAttribute('stroke-dasharray', '11 1.6 5 1.2');
        el.setAttribute('opacity', '.9');
      })
    );

    drawn.forEach((svgNode) =>
      svgNode.querySelectorAll<HTMLElement>('.whiskers').forEach((gw) => {
        for (const spec of (gw.dataset.w || '').split(' ').filter(Boolean)) {
          const [x1, y1, x2, y2, bend] = spec.split(',').map(Number);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend, pts: Pt[] = [];
          for (let i = 0; i <= 6; i++) {
            const u = i / 6, v = 1 - u;
            pts.push({ x: v * v * x1 + 2 * v * u * mx + u * u * x2, y: v * v * y1 + 2 * v * u * my + u * u * y2 });
          }
          const w = document.createElementNS(SVGNS, 'path');
          w.setAttribute('d', ribbon(pts, +(gw.dataset.wide || 1.6), 0.2));
          gw.appendChild(w);
        }
      })
    );

    catEl.querySelectorAll<HTMLElement>('.fibers').forEach((gf, k) => {
      const cx = +(gf.dataset.cx || 0), cy = +(gf.dataset.cy || 0), r = mulberry(300 + k);
      let d = '';
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283 + r() * 0.2, r0 = 5 + r() * 1.5, r1 = 9 + r() * 4;
        d += `M${f1(cx + Math.cos(a) * r0)} ${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1)} `;
      }
      const fp = document.createElementNS(SVGNS, 'path');
      fp.setAttribute('d', d);
      gf.appendChild(fp);
    });
  })();

  // ---------- break cat animated tail ----------
  const napTail = (() => {
    const line = $('napTailLine') as unknown as SVGGeometryElement | null;
    const shape = $('napTailShape');
    const fur = $('napTailFur');
    if (!line || !shape || !fur) return { start() {} };
    const N = 16, L = line.getTotalLength(), base: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const q = line.getPointAtLength((L * i) / N);
      base.push({ x: q.x, y: q.y });
    }
    const seg: number[] = [], ang: number[] = [];
    for (let i = 0; i < N; i++) {
      seg.push(Math.hypot(base[i + 1].x - base[i].x, base[i + 1].y - base[i].y));
      ang.push(Math.atan2(base[i + 1].y - base[i].y, base[i + 1].x - base[i].x));
    }
    const rnd = mulberry(37), jit = Array.from({ length: 2 * (N + 1) }, () => (rnd() - 0.5) * 1.6);
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let flickAt = 3, raf = 0, lastT = 0;
    function pose(t: number) {
      if (t > flickAt + 2) flickAt = t + 3 + Math.random() * 5;
      const f = t - flickAt, env = f > 0 && f < 1.8 ? Math.sin((Math.PI * f) / 1.8) : 0;
      const pts: Pt[] = [base[0]];
      let bend = 0;
      for (let i = 0; i < N; i++) {
        const u = (i + 1) / N;
        bend += 0.03 * Math.sin(t * 1.1 - u * 2.6) * u + env * 0.12 * Math.sin(f * 6.5 - u * 3.2) * u * u;
        const a = ang[i] + bend, p = pts[i];
        pts.push({ x: p.x + Math.cos(a) * seg[i], y: p.y + Math.sin(a) * seg[i] });
      }
      const d = ribbon(pts, 25, 15, jit);
      shape!.setAttribute('d', d);
      fur!.setAttribute('d', d);
    }
    function loop(ms: number) {
      if ($('overlay')?.hidden || document.hidden) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      if (ms - lastT < 33) return;
      lastT = ms;
      pose(ms / 1000);
    }
    pose(0);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) napTail.start();
    });
    return {
      start() {
        if (calm.matches) {
          pose(0);
          return;
        }
        if (!raf) raf = requestAnimationFrame(loop);
      },
    };
  })();

  const ARM_LEN = 110;
  // ---------- split SVG layers for cheap per-part compositing ----------
  (function splitLayers() {
    const base = catEl;
    base.classList.add('catLayer');
    const mk = (id: string) => {
      const l = document.createElementNS(SVGNS, 'svg');
      for (const a of ['viewBox', 'overflow']) {
        const val = base.getAttribute(a);
        if (val) l.setAttribute(a, val);
      }
      l.id = id;
      l.setAttribute('class', 'catLayer extra');
      l.setAttribute('aria-hidden', 'true');
      return l;
    };
    const tailL = mk('layerTail'), tailG = document.createElementNS(SVGNS, 'g');
    tailG.id = 'catGTail';
    const tailNode = $('tail');
    if (tailNode) tailG.append(tailNode);
    tailL.append(tailG);
    base.before(tailL);

    const keysL = mk('layerKeys'), keyHi = document.createElementNS(SVGNS, 'g');
    keyHi.id = 'keyHi';
    keyHi.setAttribute('pointer-events', 'none');
    keysL.append(keyHi);

    const head = mk('layerHead'), eyes = mk('layerEyes'), desk = mk('layerDesk'), mouse = mk('layerMouse'), top = mk('layerTop');
    const headG = document.createElementNS(SVGNS, 'g');
    headG.id = 'catGHead';
    const headNode = $('head');
    if (headNode) headG.append(headNode);
    head.append(headG);

    const eyesG = document.createElementNS(SVGNS, 'g');
    eyesG.id = 'catGEyes';
    const openEyes = document.querySelector('#head .eyes-open');
    if (openEyes) eyesG.append(openEyes);
    eyesG.insertAdjacentHTML('beforeend', '<g pointer-events="none"><use data-wear="headwear"/><use data-wear="eyewear"/></g>');
    eyes.append(eyesG);

    const neckwear = mk('layerNeckwear');
    neckwear.innerHTML = '<g id="neckwearPose" pointer-events="none"><g mask="url(#deskNeckOpening)"><use data-wear="neckwear" transform="translate(0 4)"/></g></g>';

    const kbEl = $('keyboard'), padEl = $('pad'), tomEl = $('tomato'), msEl = $('mouse');
    if (kbEl && padEl && tomEl) desk.append(kbEl, padEl, tomEl);
    if (msEl) mouse.append(msEl);

    const limbs: SVGSVGElement[] = [];
    for (const s of ['L', 'R'] as const) {
      const arm = mk('layerArm' + s), paw = mk('layerPaw' + s);
      const ag = document.createElementNS(SVGNS, 'g');
      ag.setAttribute('transform', 'translate(2 0)');
      ag.setAttribute('pointer-events', 'none');
      const pg = document.createElementNS(SVGNS, 'g');
      pg.setAttribute('transform', 'translate(2 0)');
      pg.setAttribute('pointer-events', 'none');
      const straight: Pt[] = [];
      for (let i = 0; i <= 8; i++) straight.push({ x: 0, y: (ARM_LEN * i) / 8 });
      const d = ribbon(straight, 28, 16);
      for (const id of ['arm' + s, 'arm' + s + 't']) {
        const el = $(id);
        if (el) {
          el.setAttribute('d', d);
          ag.append(el);
        }
      }
      const o = $('arm' + s + 'o');
      if (o) {
        o.setAttribute('d', `M-9 ${ARM_LEN * 0.42} Q-8.1 ${ARM_LEN * 0.66} -6.8 ${ARM_LEN * 0.86}`);
        ag.append(o);
      }
      const pw = $('paw' + s);
      if (pw) {
        pw.removeAttribute('transform');
        pg.append(pw);
      }
      arm.append(ag);
      paw.append(pg);
      limbs.push(arm, paw);
    }
    [...base.children].filter((el) => el.matches('#keyPop, #zzz')).forEach((el) => top.append(el));
    [...base.children].filter((el) => el.matches('g[pointer-events="none"]') && !el.children.length).forEach((el) => el.remove());
    base.after(head, eyes, desk, keysL, mouse, ...limbs, neckwear, top);
  })();

  // ---------- cat ----------
  const catWrap = $('catWrap')!, bubble = $('bubble')!;
  let bubbleTimer: ReturnType<typeof setTimeout> | null = null, lastActivity = Date.now(), lastYawn = 0, lastLine = 0;
  function say(text: string, ms?: number) {
    bubble.classList.add('fade');
    setTimeout(() => {
      bubble.textContent = text;
      bubble.classList.remove('fade');
    }, 160);
    if (bubbleTimer) clearTimeout(bubbleTimer);
    if (ms) bubbleTimer = setTimeout(() => say(restingLine()), ms);
  }
  function restingLine() {
    if (S.mode === 'focus') {
      if (!S.running) return S.remaining === dur('focus') ? LINES.ready : LINES.paused;
      return left() < 60000 ? LINES.lastMin : LINES.focus[Math.floor(Math.random() * LINES.focus.length)];
    }
    return S.running ? LINES.breakSmall : 'Break paused.';
  }
  const has = (cls: string) => catWrap.classList.contains(cls);
  function setCat(cls: string, on: boolean) {
    catWrap.classList.toggle(cls, on);
    if (cls !== 'blink' && cls !== 'still') {
      busyUntil = Math.max(busyUntil || 0, performance.now() + 1500);
      nextFrame(0);
    }
  }
  function oneShot(cls: string, ms: number) {
    setCat(cls, true);
    setTimeout(() => setCat(cls, false), ms);
  }

  function scheduleBlink() {
    setTimeout(() => {
      if (!has('sleep') && settings.eyewear !== 'shades') oneShot('blink', 140);
      scheduleBlink();
    }, 2400 + Math.random() * 4000);
  }
  function scheduleTwitch() {
    setTimeout(() => {
      oneShot('twitch', 220);
      scheduleTwitch();
    }, 6000 + Math.random() * 9000);
  }
  function wake(mouseOnly = false) {
    if (!mouseOnly) poke();
    lastActivity = Date.now();
    if (has('sleep') && !(S.mode !== 'focus' && S.running)) {
      setCat('sleep', false);
      say(restingLine());
    }
  }

  // Paws, mouse and gaze
  const now = () => performance.now();
  const P: Record<'L' | 'R', { x: number; y: number; tx: number; ty: number; lift: number; last: number; sx: number; sy: number; pawL: HTMLElement; armL: HTMLElement; pawT?: string; armTr?: string }> = {
    L: { x: 0, y: 0, tx: 0, ty: 0, lift: 0, last: -1e9, sx: 141, sy: 158, pawL: $('layerPawL')!, armL: $('layerArmL')! },
    R: { x: 0, y: 0, tx: 0, ty: 0, lift: 0, last: -1e9, sx: 179, sy: 158, pawL: $('layerPawR')!, armL: $('layerArmR')! },
  };
  const padElNode = $('pad') as unknown as SVGGraphicsElement;
  const padPosition = padElNode.transform.baseVal.getItem(0).matrix;
  const PAD = { x: padPosition.e, y: padPosition.f };
  const tomatoCenter = { x: 290, y: 262 };
  $('tomato')?.setAttribute('transform', `translate(${tomatoCenter.x - 28} ${tomatoCenter.y - 262})`);
  const M = { x: PAD.x, y: PAD.y, tx: PAD.x, ty: PAD.y, click: 0, btn: 0, wheel: 0, last: -1e9, nx: 0.5, ny: 0.5 };
  let gazeKey: KeyEntry | null = null, gazeUntil = 0, typingBob = 0, lastTyping = -Infinity;
  let pawTomatoUntil = 0, tomatoGazeUntil = 0, tomatoPaw = { x: tomatoCenter.x - 7, y: tomatoCenter.y - 12 };
  let pointer = { x: 160, y: 260 };
  let swatLook: { x: number; y: number; front?: boolean } | null = null;
  let swatSide: 'reach' | 'reachL' = 'reach';
  const eyeOff = { x: 0, y: 0 };
  let headA = 0, headDy = 0, lean = 0, popT = -1e9, lastHeadT = '';
  let kCache = 0;
  const layerK = () => kCache || (kCache = (catEl.clientWidth || catEl.getBoundingClientRect().width || 316) / 316);
  new ResizeObserver(() => {
    kCache = 0;
    P.L.pawT = P.L.armTr = P.R.pawT = P.R.armTr = '';
    syncWalkKitSoon();
  }).observe(catEl);

  const headLayers = [$('layerHead')!, $('layerEyes')!, $('layerNeckwear')!];
  const headPoses = [$('catGHead')!, $('catGEyes')!, $('neckwearPose')!];
  const lookEls = document.querySelectorAll('.catLayer .look');
  const pupils = document.querySelectorAll('.catLayer .pupil');
  const head = $('head')!, mouseG = $('mouse')!;

  function homeOf(side: 'L' | 'R') {
    const k = side === 'L' ? keys.KeyJ : keys.KeyF;
    return { x: k.x + (side === 'L' ? -2 : 2), y: k.y + 2 };
  }
  function leftOnMouse(t: number) {
    return M.last > lastTyping && t - lastTyping > 350 && t - M.last < 800;
  }
  for (const s of ['L', 'R'] as const) {
    const h = homeOf(s);
    Object.assign(P[s], { x: h.x, y: h.y, tx: h.x, ty: h.y });
  }

  function svgPoint(cx: number, cy: number) {
    const m = catEl.getScreenCTM();
    if (!m) return { x: 170, y: 150 };
    const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  function keyMatrix(el: Element) {
    let m = new DOMMatrix();
    for (let e: Node | null = el; e && (e as Element).tagName !== 'svg'; e = e.parentNode) {
      const tl = (e as SVGGraphicsElement).transform?.baseVal;
      if (tl && tl.numberOfItems) {
        const t = tl.consolidate()!.matrix;
        m = new DOMMatrix([t.a, t.b, t.c, t.d, t.e, t.f]).multiply(m);
      }
    }
    return `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
  }
  function pressKey(k: KeyEntry) {
    if (k.down) k.down.remove();
    const c = k.el.cloneNode(true) as SVGGElement;
    c.classList.add('down');
    c.setAttribute('transform', k.m || (k.m = keyMatrix(k.el)));
    const w = c.querySelector('.wall');
    if (w) {
      w.setAttribute('y', '-0.4');
      w.setAttribute('height', String(+(w.getAttribute('height') || 0) + 1.2));
    }
    $('keyHi')?.append(c);
    k.down = c;
    clearTimeout(k.t);
    k.t = setTimeout(() => {
      c.remove();
      if (k.down === c) k.down = null;
    }, 190);
  }

  const napping = () => S.mode !== 'focus' && S.running && has('sleep');
  function catKey(code: string) {
    if (nipBusy(code)) return;
    if (napping()) {
      if (!has('twitch')) oneShot('twitch', 300);
      return;
    }
    if (DESKTOP && settings.sound) native({ type: 'keyboardSound' });
    const label = keyLabel(code);
    const resolved = ALIAS[code] || code;
    const k = keys[resolved] || keys[anyKey(resolved)];
    if (!k) return;
    const side: 'L' | 'R' = k.x < 160 ? 'L' : 'R';
    const p = P[side], t = now();
    lastTyping = t;
    const jump = Math.hypot(k.x - p.x, k.y - p.y);
    p.tx = k.x;
    p.ty = k.y + 1.5;
    p.lift = 8 + Math.min(10, jump * 0.25);
    p.last = t;
    pressKey(k);
    gazeKey = k;
    gazeUntil = t + 600;
    typingBob = 1;
    if (settings.keypop) {
      const popText = $('keyPopText'), popBox = $('keyPopBox'), popG = $('keyPop');
      if (popText && popBox && popG) {
        popText.textContent = label;
        const w = Math.max(20, label.length * 6.6 + 10);
        popBox.setAttribute('width', String(w));
        popBox.setAttribute('x', String(-w / 2));
        popG.setAttribute('transform', `translate(${(k.x + (side === 'L' ? -20 : 20)).toFixed(1)} ${(k.y - 24).toFixed(1)})`);
      }
      popT = t;
    }
    if (has('sleep')) wake();
    else lastActivity = Date.now();
    nipWatch(code);
  }
  $('keys')?.addEventListener('pointerdown', (e) => {
    const key = (e.target as Element).closest<SVGGElement>('.key');
    if (!key || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    if (key.dataset.code) catKey(key.dataset.code);
  });

  function catMouseMove(nx: number, ny: number) {
    if (Math.abs(nx - M.nx) + Math.abs(ny - M.ny) > 0.0015) M.last = now();
    M.nx = nx;
    M.ny = ny;
    M.tx = PAD.x + (Math.min(1, Math.max(0, nx)) - 0.5) * 22;
    M.ty = PAD.y + (Math.min(1, Math.max(0, ny)) - 0.5) * 7;
  }
  function catClick(btn: number) {
    if (napping()) return;
    M.last = now();
    if (!leftOnMouse(M.last)) return;
    M.click = 1;
    M.btn = btn ? 1 : 0;
    P.L.lift = 5;
  }
  function catScroll(dir: number) {
    if (napping()) return;
    M.last = now();
    if (leftOnMouse(M.last)) M.wheel = dir > 0 ? 1 : -1;
  }

  // Skip unchanged SVG attributes to keep WebKitGTK repaints cheap.
  {
    const set = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (k: string, v: string) {
      if (this.getAttribute(k) !== String(v)) set.call(this, k, v);
    };
  }
  let lastFrame = 0, busyUntil = 0, lookUntil = 0;
  let loopTimer: ReturnType<typeof setTimeout> | number = 0, framePending = false;
  function nextFrame(ms: number) {
    clearTimeout(loopTimer);
    loopTimer = setTimeout(() => {
      if (!framePending) {
        framePending = true;
        requestAnimationFrame(() => {
          framePending = false;
          frame();
        });
      }
    }, Math.max(0, ms));
  }
  function poke() {
    const idle = performance.now() > busyUntil;
    busyUntil = performance.now() + 2500;
    if (idle) nextFrame(0);
  }
  function pokeLook() {
    const idle = performance.now() > lookUntil;
    lookUntil = performance.now() + 1200;
    if (idle) nextFrame(0);
  }
  ['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, poke, { passive: true }));

  function frame() {
    const pt = performance.now();
    const active = pt < busyUntil || !!swatLook || !!wind, looking = pt < lookUntil;
    const still = !active && pt > busyUntil + 12000 && !has('sleep');
    if (catWrap.classList.contains('still') !== still) catWrap.classList.toggle('still', still);
    const iv = active ? 33 : looking ? 33 : still ? 500 : 200;
    if (pt - lastFrame < iv - 4) {
      nextFrame(iv - (pt - lastFrame));
      return;
    }
    lastFrame = pt;
    const t = now(), sleeping = has('sleep');

    for (const s of ['L', 'R'] as const) {
      const p = P[s];
      if (t - p.last > 800) {
        const h = homeOf(s);
        p.tx = h.x;
        p.ty = h.y;
      }
      if (s === 'R' && t < pawTomatoUntil) {
        p.tx = tomatoPaw.x;
        p.ty = tomatoPaw.y;
        p.last = t - 500;
      }
      const onMouse = s === 'L' && leftOnMouse(t) && !sleeping;
      p.x += ((onMouse ? M.x : p.tx) - p.x) * 0.38;
      p.y += ((onMouse ? M.y - 3 : p.ty) - p.y) * 0.38;
      p.lift *= 0.72;
      const px = p.x, py = p.y - p.lift;
      const ang = (lean * Math.PI) / 180, ox = p.sx - 160, oy = p.sy - 280;
      const sx = 160 + ox * Math.cos(ang) - oy * Math.sin(ang), sy = 280 + ox * Math.sin(ang) + oy * Math.cos(ang);
      const k = layerK(), dx = px - sx, dy = py - 2 - sy;
      const pawT = `translate(${((px - 2) * k).toFixed(2)}px, ${(py * k).toFixed(2)}px)`;
      const armT = `translate(${((sx - 2) * k).toFixed(2)}px, ${(sy * k).toFixed(2)}px) rotate(${((-Math.atan2(dx, dy) * 180) / Math.PI).toFixed(2)}deg) scaleY(${(Math.hypot(dx, dy) / ARM_LEN).toFixed(4)})`;
      if (p.pawT !== pawT) {
        p.pawT = pawT;
        p.pawL.style.transform = pawT;
      }
      if (p.armTr !== armT) {
        p.armTr = armT;
        p.armL.style.transform = armT;
      }
    }

    if (leftOnMouse(t) && !sleeping) {
      M.x += (M.tx - M.x) * 0.3;
      M.y += (M.ty - M.y) * 0.3;
    }
    M.click *= 0.8;
    M.wheel *= 0.82;
    mouseG.setAttribute('transform', `translate(${M.x.toFixed(1)} ${M.y.toFixed(1)}) scale(1 ${(1 - M.click * 0.05).toFixed(3)})`);
    $('mouseL')?.setAttribute('opacity', M.btn === 0 ? (M.click * 0.9).toFixed(2) : '0');
    $('mouseR')?.setAttribute('opacity', M.btn === 1 ? (M.click * 0.9).toFixed(2) : '0');
    $('wheel')?.setAttribute('transform', `translate(0 ${(M.wheel * 1.8).toFixed(2)})`);
    $('wheel')?.setAttribute('fill', Math.abs(M.wheel) > 0.1 ? '#F2A33A' : '#8F887D');
    $('keyPop')?.setAttribute('opacity', Math.max(0, Math.min(1, 1 - (t - popT - 450) / 250)).toFixed(2));

    const leanT = t < pawTomatoUntil ? 8 : leftOnMouse(t) && !sleeping ? -5 : 0;
    lean += (leanT - lean) * 0.08;
    $('catG')?.setAttribute('transform', `rotate(${lean.toFixed(2)} 160 280)`);
    const headLean = `rotate(${lean.toFixed(2)} 160 280)`;
    for (const pose of headPoses) pose.setAttribute('transform', headLean);
    $('catGTail')?.setAttribute('transform', `rotate(${lean.toFixed(2)} 160 280)`);

    const target = swatLook ? swatLook : t < tomatoGazeUntil ? tomatoCenter : gazeKey && t < gazeUntil ? gazeKey : pointer;
    const dx = target.x - 159, dy = target.y - 96, dist = Math.hypot(dx, dy) || 1;
    const m = Math.min(1, dist / 90) * 7.5;
    if (!(swatLook && swatLook.front)) eyeOff.x += ((dx / dist) * m * 0.85 - eyeOff.x) * 0.3;
    const front = !!(swatLook && swatLook.front);
    if (front) eyeOff.x += (0 - eyeOff.x) * 0.3;
    const ty = front ? 0 : swatLook ? Math.max(-6, (dy / dist) * 7) : Math.max(-6, Math.min(5.5, (dy / dist) * m * 0.9));
    eyeOff.y += (ty - eyeOff.y) * 0.3;
    const tr = `translate(${eyeOff.x.toFixed(2)} ${eyeOff.y.toFixed(2)})`;
    lookEls.forEach((el) => el.setAttribute('transform', tr));
    const close = dist < 70 || has('pat');
    pupils.forEach((el) => {
      el.setAttribute('rx', close ? '7.6' : '6.8');
      el.setAttribute('ry', close ? '9.2' : '8.4');
    });

    typingBob *= 0.9;
    const aT = sleeping ? 9 : Math.max(-3.5, Math.min(3.5, dx / 40));
    const dyT = swatLook ? Math.max(-2.5, Math.min(0, (dy / dist) * 3)) : sleeping ? 12 : (target === gazeKey ? 4 : 0) + typingBob * 1.5;
    headA += (aT - headA) * 0.1;
    headDy += (dyT - headDy) * 0.12;
    const ht = `translateY(${((headDy / 312) * 100).toFixed(2)}%) rotate(${headA.toFixed(2)}deg)`;
    if (ht !== lastHeadT) {
      lastHeadT = ht;
      for (const layer of headLayers) layer.style.transform = ht;
    }
    nipFrame(t);
    if (!still && !(sleeping && pt > busyUntil + 4000)) nextFrame(iv);
  }
  requestAnimationFrame(frame);

  // ---------- catnip ----------
  const NIP_T = { tilt: 0.78, burst: 1.5, mash: 1.55, mashEnd: 3.6, bliss: 3.9, sleep: 6.8, land: 7.65, wake: 10.2, wakeLen: 0.9 };
  const NIP: {
    buf: string;
    pre: number;
    preT: number;
    t0: number;
    woke: number;
    hold: number | null;
    parts: NipParticle[];
    fx: SVGSVGElement | null;
    dirty: boolean;
    mouth: string | null;
    cls: string;
    snd: Record<string, number>;
  } = { buf: '', pre: 0, preT: -1e9, t0: -1, woke: -1, hold: null, parts: [], fx: null, dirty: false, mouth: null, cls: '', snd: {} };

  const nipOn = () => NIP.t0 >= 0;
  const nipClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const nipLerp = (a: number, b: number, u: number) => a + (b - a) * u;
  const nipSm = (t: number, a: number, b: number) => {
    const u = nipClamp((t - a) / (b - a));
    return u * u * (3 - 2 * u);
  };
  const nipBack = (u: number, s = 1.9) => 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2);
  const nipInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const nipKick = (t: number, t0: number, amp: number, f: number, d: number) =>
    t < t0 ? 0 : amp * Math.exp(-d * (t - t0)) * Math.cos(2 * Math.PI * f * (t - t0));
  const nipPulse = (t: number, a: number, len: number) =>
    t < a || t > a + len ? 0 : Math.sin((Math.PI * (t - a)) / len);
  const nipWakeAt = () => (NIP.woke >= 0 ? NIP.woke : NIP_T.wake);
  const nipEnd = () => nipWakeAt() + NIP_T.wakeLen + 0.35;

  function nipBusy(code: string) {
    if (!nipOn()) return false;
    const tau = (now() - NIP.t0) / 1000;
    if (tau > NIP_T.land + 0.3 && NIP.woke < 0 && NIP.hold == null && !/^(Shift|Caps|Meta|Control|Alt|Fn)/.test(code)) {
      NIP.woke = Math.max(tau, NIP_T.land + 0.6);
    }
    return true;
  }
  function nipWatch(code: string) {
    if (nipOn() || /^(Shift|Caps|Meta|Control|Alt|Fn)/.test(code)) return;
    const m = /^Key([A-Z])$/.exec(code);
    NIP.buf = (NIP.buf + (m ? m[1].toLowerCase() : ' ')).slice(-6);
    const b = NIP.buf;
    if (b === 'catnip') {
      nipStart(0);
      return;
    }
    NIP.pre = b.endsWith('catni') ? 3 : b.endsWith('catn') ? 2 : b.endsWith('cat') ? 1 : 0;
    NIP.preT = now();
  }

  const NIP_FX = `
    <defs>
      <linearGradient id="nipLeafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6df7c"/><stop offset="1" stop-color="#5f9f40"/></linearGradient>
      <linearGradient id="nipLeafG2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d3eca6"/><stop offset="1" stop-color="#7fb456"/></linearGradient>
      <g id="nipLeaf"></g><g id="nipLeaf2"></g>
      <g id="nipHeart"><path d="M0 9 C-14 0 -13 -13 -5 -13 C-2 -13 0 -10 0 -8 C0 -10 2 -13 5 -13 C13 -13 14 0 0 9Z" fill="#ff86a8" stroke="#2a2420" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="-5.5" cy="-7" rx="3" ry="2" fill="#fff" opacity=".75" transform="rotate(-30 -5.5 -7)"/></g>
      <g id="nipSpark"><path d="M0 -14 Q2.2 -2.2 14 0 Q2.2 2.2 0 14 Q-2.2 2.2 -14 0 Q-2.2 -2.2 0 -14Z" fill="#ffd45c" stroke="#2a2420" stroke-width="2.4" stroke-linejoin="round"/></g>
      <g id="nipZee"><text text-anchor="middle" dominant-baseline="central" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="700" font-size="40" fill="#b79bd0" stroke="#2a2420" stroke-width="3" paint-order="stroke">z</text></g>
    </defs>
    <g class="nip-parts"></g>
    <g class="nip-bang" opacity="0">
      <g fill="none" stroke="#2a2420" stroke-width="7" stroke-linecap="round"><path d="M-62 -40 L-90 -70"/><path d="M-30 -66 L-38 -104"/><path d="M62 -40 L90 -70"/></g>
      <text text-anchor="middle" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="800" font-size="150" fill="#e8624a" stroke="#2a2420" stroke-width="8" paint-order="stroke" stroke-linejoin="round">!</text>
    </g>
    <g class="nip-huh" opacity="0"><text text-anchor="middle" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="800" font-size="100" fill="#fff" stroke="#2a2420" stroke-width="7" paint-order="stroke" stroke-linejoin="round">?</text></g>`;
  const NIP_LEAF = (() => {
    const side = (s: number) => {
      const out: [number, number][] = [];
      for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        out.push([
          s * (17 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 1.05) * (1 - 0.1 * u) + 2.1 * Math.abs(Math.sin(u * Math.PI * 6.5)) * Math.sin(Math.PI * u)),
          23 - u * 46,
        ]);
      }
      return out;
    };
    const all = [...side(1), ...side(-1).reverse()];
    return 'M' + all.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z';
  })();
  const NIP_FACE = `
    <defs><radialGradient id="nipBlushG"><stop offset="0" stop-color="#ff7fa8" stop-opacity=".95"/><stop offset=".6" stop-color="#ff7fa8" stop-opacity=".55"/><stop offset="1" stop-color="#ff7fa8" stop-opacity="0"/></radialGradient></defs>
    <g class="nip-blush" pointer-events="none">
      <ellipse cx="123" cy="117" rx="12.5" ry="6.6" fill="url(#nipBlushG)"/><ellipse cx="195" cy="117" rx="12.5" ry="6.6" fill="url(#nipBlushG)"/>
      <path d="M118 114.5 l-2.6 4.6 M123.5 114.5 l-2.6 4.6 M129 114.5 l-2.6 4.6 M190 114.5 l-2.6 4.6 M195.5 114.5 l-2.6 4.6 M201 114.5 l-2.6 4.6" stroke="#ffd2e0" stroke-width="1.5" stroke-linecap="round"/>
    </g>
    <g class="nip-m nip-o" pointer-events="none"><ellipse cx="159" cy="123.5" rx="3.6" ry="4.6" fill="#3B1420" stroke="#120b10" stroke-width="1"/><ellipse cx="159" cy="125.6" rx="2.2" ry="1.6" fill="#E27C8E"/></g>
    <g class="nip-m nip-open" pointer-events="none"><g class="jaw">
      <path d="M149.5 119 Q159 122.2 168.5 119 Q168.6 131.5 159 133.5 Q149.4 131.5 149.5 119Z" fill="#3B1420" stroke="#120b10" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M152.5 128.6 Q159 124.2 165.5 128.6 Q163.4 132.6 159 133 Q154.6 132.6 152.5 128.6Z" fill="#E27C8E"/>
      <path d="M151.3 119.8 L153.2 124 L155 120.4Z M166.7 119.8 L164.8 124 L163 120.4Z" fill="#FFF8EE"/>
    </g></g>
    <g class="nip-m nip-w" pointer-events="none">
      <path d="M156.6 119.8 h4.8 v3.4 a2.4 2.4 0 0 1 -4.8 0z" fill="#E87F97" stroke="#7a2b3b" stroke-width=".7"/>
      <path d="M151 118.6 q4 4.8 8 0 q4 4.8 8 0" fill="none" style="stroke: var(--c-iris-light, #d9cfdd)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>
    </g>`;

  function nipSetup() {
    if (NIP.fx) return;
    document.querySelectorAll('.catLayer .eyes-open .eye > g[clip-path]').forEach((g, i) => {
      const cx = i ? 184 : 134, rot = i ? 9 : -9, sx = cx + 6.3;
      g.querySelector('.look')?.insertAdjacentHTML(
        'beforeend',
        `<g class="nip-spark"><circle cx="${sx}" cy="90" r="4.4" fill="#fff"/><circle cx="${cx - 5.4}" cy="103.4" r="2.1" fill="#fff"/><circle cx="${sx + 4.6}" cy="98.4" r="1.1" fill="#fff" opacity=".9"/></g>`
      );
      g.insertAdjacentHTML(
        'beforeend',
        `<g transform="rotate(${rot} ${cx} 96)"><g class="nip-lid"><path d="M${cx - 26} 40 H${cx + 26} V82.6 Q${cx} 86.4 ${cx - 26} 82.6Z" style="fill: var(--c-mask)"/><path d="M${cx - 24} 82.8 Q${cx} 86.6 ${cx + 24} 82.8" fill="none" stroke="#000" stroke-width="2.2" opacity=".6"/></g></g>`
      );
    });
    head.insertAdjacentHTML('beforeend', NIP_FACE);
    const fx = document.createElementNS(SVGNS, 'svg');
    fx.id = 'layerNip';
    fx.setAttribute('class', 'catLayer extra');
    fx.setAttribute('aria-hidden', 'true');
    const vb = catEl.getAttribute('viewBox');
    if (vb) fx.setAttribute('viewBox', vb);
    fx.setAttribute('overflow', 'visible');
    fx.innerHTML = NIP_FX;
    for (const [id, g] of [['nipLeaf', 'nipLeafG'], ['nipLeaf2', 'nipLeafG2']]) {
      const el = fx.querySelector('#' + id);
      if (el) {
        el.innerHTML = `<path d="M0 22 Q2 30 -1 36" fill="none" stroke="#2a2420" stroke-width="3" stroke-linecap="round"/><path d="${NIP_LEAF}" fill="url(#${g})" stroke="#2a2420" stroke-width="2.8" stroke-linejoin="round"/><path d="M0 21 Q1 0 0 -19 M0 8 L-8 1 M0 8 L8 1 M0 -4 L-6 -10 M0 -4 L6 -10" fill="none" stroke="#f3fbe2" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
      }
    }
    catWrap.append(fx);
    NIP.fx = fx;
  }

  function nipAdd(p: Partial<NipParticle> & { type: NipParticle['type']; t0: number; x: number; y: number; vx: number; vy: number; life: number }) {
    NIP.parts.push(Object.assign({ rot: 0, spin: 0, g: 0, drag: 1.2, s: 0.3, sway: 0, swayF: 1.4, fade: 0.35 }, p));
  }
  function nipPlan() {
    const T = NIP_T, r = Math.random, kb = Object.values(keys).filter((k) => k.y > 0);
    NIP.parts = [];
    for (let i = 0; i < 18; i++) {
      const k = kb[Math.floor(r() * kb.length)], side = k.x < 160 ? -1 : 1;
      nipAdd({ type: r() < 0.5 ? 'Leaf' : 'Leaf2', t0: T.burst + r() * 0.08, x: k.x, y: k.y - 4, vx: side * (30 + r() * 140), vy: -(260 + r() * 200), g: 560, drag: 1.5, rot: r() * 360, spin: (r() - 0.5) * 900, s: 0.32 + r() * 0.22, life: 2.1 + r() * 0.6, sway: 8 });
    }
    for (let i = 0; i < 7; i++) {
      const a = r() * Math.PI * 2;
      nipAdd({ type: 'Spark', t0: T.burst + r() * 0.1, x: 160, y: 232, vx: Math.cos(a) * 190, vy: Math.sin(a) * 150 - 60, drag: 3, s: 0.32 + r() * 0.3, life: 0.85, spin: 300 });
    }
    let tm = T.mash, i = 0;
    while (tm < T.mashEnd) {
      const k = kb[Math.floor(r() * kb.length)], side = k.x < 160 ? -1 : 1;
      if (i % 2 === 0) nipAdd({ type: i % 4 ? 'Leaf' : 'Leaf2', t0: tm, x: k.x, y: k.y - 4, vx: side * (20 + r() * 110), vy: -(250 + r() * 170), g: 640, drag: 1.3, rot: r() * 360, spin: (r() - 0.5) * 1000, s: 0.28 + r() * 0.2, life: 1.8, sway: 6 });
      if (i % 7 === 3) nipAdd({ type: 'Spark', t0: tm, x: k.x + side * 18, y: k.y - 20, vx: side * 60, vy: -150, drag: 2.5, s: 0.3 + r() * 0.2, life: 0.7, spin: 300 });
      tm += 0.058 + r() * 0.03;
      i++;
    }
    for (let j = 0; j < 8; j++) {
      const side = j % 2 ? 1 : -1;
      nipAdd({ type: 'Heart', t0: T.bliss + 0.15 + j * 0.34, x: 159 + side * (62 + r() * 40), y: 92 - r() * 25, vx: side * 9, vy: -60 - r() * 25, drag: 0, s: 0.42 + r() * 0.3, life: 1.9, sway: 7, swayF: 1.3, pop: true });
    }
    for (let j = 0; j < 9; j++) {
      nipAdd({ type: r() < 0.5 ? 'Leaf' : 'Leaf2', t0: T.bliss - 0.1 + j * 0.3 + r() * 0.2, x: 20 + r() * 280, y: -14, vx: (r() - 0.5) * 16, vy: 62 + r() * 30, drag: 0, rot: r() * 360, spin: (r() - 0.5) * 150, s: 0.3 + r() * 0.14, life: 4.4, sway: 18 + r() * 12, swayF: 0.5 + r() * 0.4, fade: 0.7 });
    }
    for (let j = 0; j < 10; j++) {
      const a = r() * Math.PI * 2, d = 82 + r() * 50;
      nipAdd({ type: 'Spark', t0: T.bliss + r() * 2.8, x: 159 + Math.cos(a) * d, y: 92 + Math.sin(a) * d * 0.7, vx: 0, vy: -6, drag: 0, s: 0.22 + r() * 0.22, life: 0.9, spin: 90, twinkle: true });
    }
    for (let j = 0; j < 10; j++) {
      nipAdd({ type: 'Zee', t0: T.land + 0.3 + j * 0.55, x: 214, y: 168, vx: 26, vy: -54, drag: 0, s: 0.34 + (j % 3) * 0.1, life: 2, sway: 5, swayF: 1.1, pop: true, nap: true });
    }
  }
  function nipParticles(tau: number) {
    if (!NIP.fx) return;
    const box = NIP.fx.querySelector('.nip-parts')!;
    for (const p of NIP.parts) {
      const a = tau - p.t0;
      const dead = a < 0 || a > p.life || (p.nap && p.t0 > nipWakeAt());
      if (dead) {
        if (p.el && p.el.style.display !== 'none') p.el.style.display = 'none';
        continue;
      }
      if (!p.el) {
        p.el = document.createElementNS(SVGNS, 'use');
        p.el.setAttribute('href', '#nip' + p.type);
        box.append(p.el);
      }
      const e = p.drag ? (1 - Math.exp(-p.drag * a)) / p.drag : a;
      const x = p.x + p.vx * e + Math.sin(2 * Math.PI * p.swayF * a + p.t0 * 3) * p.sway * Math.min(1, a * 2);
      const y = p.y + p.vy * e + (0.5 * p.g * a * a) / (1 + p.drag * a * 0.5);
      const rot = p.rot + p.spin * e + (p.sway ? Math.sin(2 * Math.PI * p.swayF * a) * 18 : 0);
      let s = p.s;
      if (p.pop) s *= nipBack(nipClamp(a / 0.28), 2.4);
      if (p.twinkle) s *= Math.sin((Math.PI * a) / p.life);
      else if (p.type === 'Spark') s *= 1 - Math.pow(a / p.life, 2);
      p.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s.toFixed(3)})`);
      p.el.setAttribute('opacity', nipClamp(Math.min(a / 0.06, (p.life - a) / p.fade)).toFixed(3));
      p.el.style.display = '';
    }
  }

  function nipPose(tau: number) {
    const T = NIP_T, W = nipWakeAt(), v: Record<string, string> = {};
    let pup = nipLerp(1.3, 1.56, nipBack(nipClamp(tau / 0.22), 2.2)) + (tau < 0.9 ? 0.02 * Math.sin(tau * 40) : 0);
    pup = nipLerp(pup, 1, nipSm(tau, W + 0.1, W + 0.6));
    v['--nip-pup'] = pup.toFixed(3);
    v['--nip-spk'] = (nipClamp(tau / 0.12) * (1 - nipSm(tau, W + 0.2, W + 0.6))).toFixed(3);
    v['--nip-spks'] = (nipBack(nipClamp(tau / 0.25), 3) * (1 + 0.1 * Math.sin(tau * 9))).toFixed(3);
    v['--nip-blink'] = (1 - 0.92 * (nipPulse(tau, 0.98, 0.2) + nipPulse(tau, W + 0.02, 0.22) + nipPulse(tau, W + 0.55, 0.16))).toFixed(3);
    v['--nip-lid'] = (19 * nipSm(tau, W, W + 0.1) * (1 - nipSm(tau, W + 0.5, W + 0.85))).toFixed(2);
    let gx = 0, gy = 0;
    const mashing = nipSm(tau, T.mash, T.mash + 0.08) * (1 - nipSm(tau, T.mashEnd, T.mashEnd + 0.12));
    if (mashing > 0) {
      gx = mashing * (6 * Math.sin(tau * 23) + 2 * Math.sin(tau * 61));
      gy = mashing * (-1 + 1.5 * Math.sin(tau * 37));
    }
    gy -= 3 * nipSm(tau, W + 0.1, W + 0.3) * (1 - nipSm(tau, W + 0.6, W + 0.9));
    v['--nip-gx'] = gx.toFixed(2);
    v['--nip-gy'] = gy.toFixed(2);

    let eL = 3, eR = -3, eLy = -8, eRy = -8;
    const j = nipKick(tau, 0, 0.6, 7, 6);
    eLy -= 5 * j;
    eRy -= 5 * j;
    eL += mashing * 10 * Math.sin(tau * 30);
    eR += mashing * 10 * Math.sin(tau * 30 + 1.3);
    const relax = nipSm(tau, T.bliss, T.bliss + 0.4);
    eL = nipLerp(eL, -14 + 3 * Math.sin(tau * 3.4), relax);
    eR = nipLerp(eR, 14 + 3 * Math.sin(tau * 3.4 + 1), relax);
    eLy = nipLerp(eLy, 3, relax);
    eRy = nipLerp(eRy, 3, relax);
    const droop = nipSm(tau, T.sleep, T.land) * (1 - nipSm(tau, W, W + 0.35));
    eL = nipLerp(eL, -24, droop);
    eR = nipLerp(eR, 24, droop);
    eLy = nipLerp(eLy, 6, droop);
    eRy = nipLerp(eRy, 6, droop);
    const back = nipSm(tau, W, W + 0.4);
    eL = nipLerp(eL, 0, back) + 14 * nipPulse(tau, W + 0.35, 0.14);
    eR = nipLerp(eR, 0, back) - 10 * nipPulse(tau, W + 0.5, 0.14);
    eLy = nipLerp(eLy, 0, back);
    eRy = nipLerp(eRy, 0, back);
    Object.assign(v, { '--nip-eL': eL.toFixed(2) + 'deg', '--nip-eR': eR.toFixed(2) + 'deg', '--nip-eLy': eLy.toFixed(2), '--nip-eRy': eRy.toFixed(2) });

    let hr = 0, hx = 0, hy = 0, br = 0, bx = 0, by = 0, bsx = 1, bsy = 1;
    const stun = 1 - nipSm(tau, T.burst - 0.08, T.burst);
    hy += (-6 * nipBack(nipClamp(tau / 0.2), 3) - 3) * stun;
    bsy += 0.03 * nipClamp(tau / 0.15) * stun;
    bsx -= 0.012 * nipClamp(tau / 0.15) * stun;
    hx += 0.6 * Math.sin(tau * 70) * stun * (1 - nipSm(tau, T.tilt, T.tilt + 0.2));
    const tilt = nipBack(nipClamp((tau - T.tilt) / 0.45), 1.6) * (1 - nipSm(tau, T.burst - 0.1, T.burst + 0.02));
    hr += 17 * tilt;
    hx += 3 * tilt;
    if (mashing > 0) {
      const ph = (tau - T.mash) * 6.2;
      hr += mashing * (9 * Math.sin(2 * Math.PI * ph) + 3 * Math.sin(2 * Math.PI * ph * 2.3));
      hy += mashing * (2 - 4 * Math.abs(Math.sin(Math.PI * ph * 2)));
      by -= mashing * 5 * Math.abs(Math.sin(Math.PI * ph * 2));
      bsy += mashing * 0.025 * Math.sin(4 * Math.PI * ph);
      bsx -= mashing * 0.012 * Math.sin(4 * Math.PI * ph);
      br += mashing * 2.4 * Math.sin(2 * Math.PI * ph);
    }
    const bl = nipSm(tau, T.bliss - 0.05, T.bliss + 0.6) * (1 - nipSm(tau, T.sleep, T.sleep + 0.5));
    if (bl > 0) {
      const ph = 2 * Math.PI * 0.62 * (tau - T.bliss);
      hr += bl * 12 * Math.sin(ph);
      hx += bl * 5 * Math.sin(ph);
      hy += bl * (1.5 + 1.5 * Math.cos(2 * ph));
      br += bl * 3 * Math.sin(ph - 0.5);
    }
    if (tau > T.sleep) {
      const d = nipInOut(nipClamp((tau - T.sleep) / (T.land - T.sleep))) * (1 - nipBack(nipClamp((tau - W) / 0.45), 1.4));
      const u = nipClamp((tau - T.sleep) / (T.land - T.sleep));
      hy += 80 * d + nipKick(tau, T.land, -3.5, 2.4, 6) * (tau < W ? 1 : 0);
      hx += -8 * d;
      hr += -15 * d + (tau < W ? 11 * Math.sin(Math.PI * u) * (1 - d) : 0);
      by += 9 * d;
      bsy -= 0.07 * d;
      bsx += 0.035 * d;
      br += -2 * d;
      hr += 1.2 * Math.sin((2 * Math.PI * tau) / 3.2) * d;
      hy += 0.8 * Math.sin((2 * Math.PI * tau) / 3.2) * d;
      hr += 9 * Math.exp(-5 * Math.max(0, tau - W - 0.35)) * Math.sin(2 * Math.PI * 3.2 * Math.max(0, tau - W - 0.35)) * (tau > W + 0.35 ? 1 : 0);
    }
    const brR = (br * Math.PI) / 180;
    hx += 82 * Math.sin(brR);
    hy += 82 * (1 - Math.cos(brR));
    Object.assign(v, {
      '--nip-hr': hr.toFixed(2) + 'deg', '--nip-hx': hx.toFixed(2), '--nip-hy': hy.toFixed(2), '--nip-br': br.toFixed(2) + 'deg',
      '--nip-bx': bx.toFixed(2), '--nip-by': by.toFixed(2), '--nip-bsx': bsx.toFixed(4), '--nip-bsy': bsy.toFixed(4),
    });

    let tr = 6.5 * Math.sin((2 * Math.PI * tau) / 3.4), ts = 1;
    const puff = nipBack(nipClamp(tau / 0.2), 2.5) * (1 - nipSm(tau, T.burst, T.burst + 0.3));
    tr = nipLerp(tr, -24 + 1.6 * Math.sin(tau * 60), puff);
    ts = nipLerp(1, 1.16, puff);
    tr = nipLerp(tr, 20 * Math.sin(2 * Math.PI * 3.1 * tau), mashing);
    tr = nipLerp(tr, 9 * Math.sin(2 * Math.PI * 0.5 * (tau - T.bliss)), bl);
    tr = nipLerp(tr, 12, droop);
    v['--nip-tr'] = tr.toFixed(2) + 'deg';
    v['--nip-ts'] = ts.toFixed(3);

    v['--nip-blush'] = (nipSm(tau, T.mash + 0.3, T.mash + 0.8) * (0.75 + 0.25 * relax) * (1 - nipSm(tau, W + 0.6, W + 0.9))).toFixed(3);
    v['--nip-jaw'] = (0.55 + 0.45 * Math.abs(Math.sin((tau - T.mash) * 19))).toFixed(3);
    const mouth = tau < T.burst ? 'o' : tau < T.bliss - 0.1 ? 'open' : tau < W + 0.7 ? 'w' : null;
    return { v, mouth, happy: tau >= T.bliss - 0.1 && tau < T.sleep + 0.45, sleep: tau >= T.sleep + 0.45 && tau < W + 0.02, front: tau > T.sleep + 0.2 && tau < W + 0.4 };
  }
  function nipPrePose(age: number, lvl: number) {
    const v: Record<string, string> = {}, fade = 1 - nipSm(age, 1.3, 1.9);
    let eL = 0, eR = 16 * nipPulse(age, 0, 0.14) + 9 * nipPulse(age, 0.2, 0.12), eLy = 0, eRy = 0, pup = 1, hy = 0;
    if (lvl >= 2) {
      eL += 5;
      eR -= 5;
      eLy -= 3;
      eRy -= 3;
      pup += 0.18;
      hy -= 3;
    }
    if (lvl >= 3) {
      pup += 0.12;
      hy -= 2;
    }
    Object.assign(v, {
      '--nip-eL': (eL * fade).toFixed(2) + 'deg', '--nip-eR': (eR * fade).toFixed(2) + 'deg',
      '--nip-eLy': (eLy * fade).toFixed(2), '--nip-eRy': (eRy * fade).toFixed(2),
      '--nip-pup': (1 + (pup - 1) * fade).toFixed(3), '--nip-hy': (hy * fade).toFixed(2),
    });
    return v;
  }

  const NIP_VARS = ['pup', 'spk', 'spks', 'blink', 'lid', 'gx', 'gy', 'eL', 'eR', 'eLy', 'eRy', 'hr', 'hx', 'hy', 'br', 'bx', 'by', 'bsx', 'bsy', 'tr', 'ts', 'blush', 'jaw'];
  function nipClear() {
    const r = document.documentElement;
    for (const k of NIP_VARS) r.style.removeProperty('--nip-' + k);
    r.classList.remove('nip', 'nip-happy', 'nip-sleep', 'nip-gaze', 'nip-front');
    delete r.dataset.nipMouth;
    NIP.mouth = null;
    NIP.cls = '';
    NIP.dirty = false;
  }
  function nipApply(v: Record<string, string>) {
    const r = document.documentElement;
    r.style.setProperty('--nip-k', layerK().toFixed(4));
    for (const k in v) r.style.setProperty(k, v[k]);
    NIP.dirty = true;
  }

  function nipStart(at = 0, hold = false) {
    nipSetup();
    if (nipOn()) nipStop();
    NIP.t0 = now() - (at || 0) * 1000;
    NIP.woke = -1;
    NIP.buf = '';
    NIP.pre = 0;
    NIP.hold = hold ? at : null;
    NIP.snd = {};
    nipPlan();
    document.documentElement.classList.add('nip', 'nip-gaze');
    setCat('sleep', false);
    setCat('pat', false);
    busyUntil = now() + 1000;
    nextFrame(0);
  }
  function nipStop() {
    NIP.t0 = -1;
    NIP.hold = null;
    for (const p of NIP.parts) if (p.el) p.el.remove();
    NIP.parts = [];
    if (NIP.fx) {
      NIP.fx.querySelector('.nip-bang')?.setAttribute('opacity', '0');
      NIP.fx.querySelector('.nip-huh')?.setAttribute('opacity', '0');
    }
    purrStop();
    nipClear();
  }

  function nipFrame(t: number) {
    if (!nipOn()) {
      const age = (t - NIP.preT) / 1000;
      if (NIP.pre && age < 2) {
        nipApply(nipPrePose(age, NIP.pre));
        busyUntil = Math.max(busyUntil, t + 300);
      } else if (NIP.dirty) nipClear();
      return;
    }
    const tau = NIP.hold != null ? NIP.hold : (t - NIP.t0) / 1000;
    if (tau > nipEnd()) {
      nipStop();
      return;
    }
    busyUntil = Math.max(busyUntil, t + 300);
    const T = NIP_T, W = nipWakeAt();
    const once = (k: string, at: number, f: () => void) => {
      if (tau >= at && !NIP.snd[k]) {
        NIP.snd[k] = 1;
        if (tau - at < 0.5) f();
      }
    };
    once('mrrp', T.burst, () => meow(true));
    once('purr', T.bliss + 0.3, purrStart);
    once('nap', T.land, purrStop);
    once('wake', W + 0.3, () => meow(true));

    const p = nipPose(tau);
    nipApply(p.v);
    const r = document.documentElement;
    if (p.mouth !== NIP.mouth) {
      if (p.mouth) r.dataset.nipMouth = p.mouth;
      else delete r.dataset.nipMouth;
      NIP.mouth = p.mouth;
    }
    const cls = `${p.happy}${p.sleep}${p.front}`;
    if (cls !== NIP.cls) {
      r.classList.toggle('nip-happy', p.happy);
      r.classList.toggle('nip-sleep', p.sleep);
      r.classList.toggle('nip-front', p.front);
      NIP.cls = cls;
    }
    if (NIP.fx) {
      const bang = NIP.fx.querySelector('.nip-bang'), huh = NIP.fx.querySelector('.nip-huh');
      bang?.setAttribute('opacity', tau < T.tilt ? nipClamp((T.tilt - tau) / 0.12).toFixed(3) : '0');
      bang?.setAttribute('transform', `translate(236 52) rotate(${(14 + nipKick(tau, 0, 10, 5, 6)).toFixed(2)}) scale(${(0.3 * nipBack(nipClamp(tau / 0.22), 3)).toFixed(3)})`);
      huh?.setAttribute('opacity', tau >= T.tilt + 0.15 && tau < T.burst - 0.05 ? '1' : '0');
      huh?.setAttribute('transform', `translate(242 58) translate(0 ${(Math.sin(tau * 6) * 2).toFixed(2)}) rotate(16) scale(${(0.3 * nipBack(nipClamp((tau - T.tilt - 0.15) / 0.25), 3)).toFixed(3)})`);
    }
    nipParticles(tau);
  }

  function hearts(x: number, y: number) {
    const h = document.createElement('span');
    h.className = 'heart';
    h.textContent = '♥';
    h.style.left = x + 'px';
    h.style.top = y - 10 + 'px';
    h.style.setProperty('--dx', Math.random() * 40 - 20 + 'px');
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 1200);
  }

  let dragRaf = 0;
  let pendingDragDx = 0;
  let pendingDragDy = 0;
  let activeLift = false;
  const sendDragDelta = (rawDx: number, rawDy: number) => {
    pendingDragDx = Math.round(rawDx);
    pendingDragDy = Math.round(rawDy);
    if (dragRaf) return;
    dragRaf = requestAnimationFrame(() => {
      dragRaf = 0;
      if (!activeLift) return;
      if (pendingDragDx !== 0 || pendingDragDy !== 0) {
        native({ type: 'dragDelta', dx: pendingDragDx, dy: pendingDragDy });
      }
    });
  };

  let throughSent: boolean | null = false;
  const emptyAt = (el: Element | null) =>
    !el ||
    el === document.documentElement ||
    el === document.body ||
    (el.tagName === 'svg' && (el.classList.contains('catLayer') || el.id === 'lyingCat')) ||
    el.matches('main.app, section.stage, #catWrap');
  const onCat = (el: Element | null) => !!(el && el.closest && el.tagName !== 'svg' && el.closest('.catLayer, #lyingCat'));

  function makePattable(
    el: HTMLElement | SVGElement | null,
    onStart: () => void,
    onEnd: (held: number, lifted: boolean) => void,
    onLift?: (() => void) | null,
    filter?: ((e: PointerEvent) => boolean) | null
  ) {
    if (!el) return;
    let down = 0, iv: ReturnType<typeof setInterval> | null = null, lifted = false, patting = false;
    let moveFn: ((ev: PointerEvent) => void) | null = null;
    el.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      if (DESKTOP && !onCat(pe.target as Element | null)) return;
      patting = !filter || filter(pe);
      if (!patting && !DESKTOP) return;
      pe.preventDefault();
      try {
        el.setPointerCapture(pe.pointerId);
      } catch {}
      down = Date.now();
      lifted = false;
      const x0 = pe.clientX, y0 = pe.clientY;
      let x = x0, y = y0;
      moveFn = (ev: PointerEvent) => {
        x = ev.clientX;
        y = ev.clientY;
        if (onLift && DESKTOP && !lifted && Math.hypot(x - x0, y - y0) > 5) {
          lifted = true;
          activeLift = true;
          pendingDragDx = pendingDragDy = 0;
          document.documentElement.classList.add('carrying');
          if (iv) clearInterval(iv);
          purrStop();
          native({ type: 'drag', on: true });
          onLift();
        }
        if (lifted) sendDragDelta(x - x0, y - y0);
      };
      el.addEventListener('pointermove', moveFn as EventListener);
      if (patting) {
        onStart();
        hearts(x, y);
        iv = setInterval(() => {
          if (Date.now() - down > 250) purrStart();
          hearts(x, y);
        }, 380);
      }
    });
    const end = () => {
      if (!down) return;
      if (iv) clearInterval(iv);
      if (moveFn) el.removeEventListener('pointermove', moveFn as EventListener);
      const held = Date.now() - down;
      down = 0;
      if (lifted) {
        activeLift = false;
        document.documentElement.classList.remove('carrying');
        native({ type: 'drag', on: false });
      }
      purrStop();
      if (patting || lifted) onEnd(held, lifted);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  }

  makePattable(
    catWrap,
    () => {
      if (napping()) {
        oneShot('twitch', 300);
        say('Zzz… purr…', 1600);
        return;
      }
      wake();
      setCat('sleep', false);
      setCat('pat', true);
      say(LINES.pat);
    },
    (held, lifted) => {
      setCat('pat', false);
      if (napping()) {
        if (lifted) say('Mrrp… zzz…', 1600);
        return;
      }
      if (lifted) say('Thanks… I guess.', 1800);
      else if (held < 250) {
        meow(true);
        say(LINES.tap, 1600);
      } else say(restingLine());
    },
    () => {
      setCat('pat', false);
      say('Hey! Put me down.');
    },
    (e) => !!(e.target as Element | null)?.closest('.pattable')
  );

  // ---------- coat & accessories ----------
  let kitTimer: ReturnType<typeof setTimeout> | null = null;
  function syncWalkKitSoon() {
    if (!DESKTOP) return;
    if (kitTimer) clearTimeout(kitTimer);
    kitTimer = setTimeout(() => {
      if (window.PC?.walkKit) native({ type: 'walkKit', kit: window.PC.walkKit() });
    }, 30);
  }

  function applyCoat(key: string) {
    const c = COATS[key] || COATS.black;
    settings.coat = COATS[key] ? key : 'black';
    document.documentElement.dataset.coat = settings.coat;
    document.documentElement.dataset.cursor = 'mochi';
    const r = document.documentElement.style;
    for (const [p, v] of Object.entries(c)) {
      if (p === 'name') continue;
      r.setProperty('--c-' + p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), String(v));
    }
    document.querySelectorAll('.coat').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.coat === settings.coat)));
    syncWalkKitSoon();
  }
  if (DESKTOP) native({ type: 'coats', items: Object.entries(COATS).map(([id, coat]) => ({ id, name: coat.name })) });

  const wardrobeSlots = ['headwear', 'eyewear', 'neckwear'] as const;
  if (['sprout', 'ballcap'].includes(settings.headwear)) settings.headwear = 'tophat';
  if (['wizard', 'strawberry', 'partyhat'].includes(settings.headwear)) settings.headwear = 'bucket';
  if (settings.eyewear === 'hearts') settings.eyewear = 'hexframes';
  const fittedHats = new Set(['beanie', 'bucket', 'chef', 'sunhat']);
  function applyAccessory(slot: string, value: string) {
    const sel = $(slot) as HTMLSelectElement | null;
    const val = value || '';
    if (sel) sel.value = val;
    (settings as Record<string, unknown>)[slot] = val;
    if (slot === 'headwear') document.documentElement.classList.toggle('fitted-hat', fittedHats.has(val));
    if (slot === 'eyewear') document.documentElement.classList.toggle('wear-shades', val === 'shades');
    document.querySelectorAll(`[data-wear="${slot}"]`).forEach((layer) => {
      if (val) layer.setAttribute('href', '#' + val);
      else layer.removeAttribute('href');
    });
    syncWalkKitSoon();
  }
  function accessory(slot: string, value = '') {
    if (slot === 'clear') wardrobeSlots.forEach((key) => applyAccessory(key, ''));
    else if (wardrobeSlots.includes(slot as (typeof wardrobeSlots)[number])) applyAccessory(slot, value);
    else return;
    save();
    render();
  }
  for (const slot of wardrobeSlots) {
    applyAccessory(slot, String(settings[slot] || ''));
    $(slot)?.addEventListener('change', (ev) => accessory(slot, (ev.target as HTMLSelectElement).value));
  }
  $('clearWardrobe')?.addEventListener('click', () => accessory('clear'));

  // ---------- desk ----------
  const DESK = {
    kb: {
      classic: null,
      snow:     [['#FFFFFF', '#E9EDF2'], '#B9C1CC', '#7D8896', ['#8EC5FF', '#5C9FE8'], '#3E78B8', ['#FFFFFF', '#F1F3F6', '#E2E6EC'], ['#D5DAE1', '#BFC5CE', '#A7AEB9'], '#C9CFD8'],
      sakura:   [['#FFE4EA', '#F9CCD7'], '#E39AAE', '#B4566F', ['#F27A98', '#DE5C7E'], '#A8405C', ['#F4A9BB', '#EC93A9', '#E07F98'], ['#D27089', '#BE5F78', '#A44F66'], '#E89AAE'],
      matcha:   [['#E9F2DF', '#D6E5C6'], '#A7BF92', '#55703F', ['#6E9A55', '#557F40'], '#3E5F2D', ['#93B37E', '#7FA26A', '#6D9058'], ['#62824F', '#557344', '#466038'], '#87A872'],
      ocean:    [['#EAF4FF', '#CFE3F7'], '#8FAAC8', '#4F6A8A', ['#FF8A6B', '#EE6A48'], '#B6462B', ['#3B5A86', '#2E4A72', '#233B5E'], ['#253D61', '#1B2F4D', '#121F35'], '#4A6A96'],
      retro:    [['#EDE6D6', '#D9D0BC'], '#A79D86', '#6E6656', ['#D9534F', '#B83B37'], '#82231F', ['#E8DFC8', '#DCD2B8', '#CBBFA2'], ['#BDB197', '#A89C82', '#91866D'], '#B5AA90'],
      carbon:   [['#4A4850', '#36343B'], '#1E1D22', '#B9B4C2', ['#6EE7B7', '#3CC796'], '#1F8A63', ['#2A2930', '#1F1E24', '#16151A'], ['#141317', '#0D0C10', '#060608'], '#3A3842'],
      lavender: [['#F1EBFC', '#E1D6F7'], '#B9A7E0', '#6B55A6', ['#9F84E6', '#8668D6'], '#5E43A8', ['#B8A3E8', '#A891DE', '#9680D2'], ['#8670C2', '#7660B0', '#634F98'], '#AE99E2'],
    },
    mouse: {
      classic: null,
      black: [['#6B6873', '#45434B', '#2E2C33', '#1B1A1F'], '#121115', '#18171B', '#3A3840', '#77727F', ['#55525C', '#2E2C33']],
      pink:  [['#FFF4F6', '#FFD3DD', '#F4AFC0', '#D98A9E'], '#B66B7E', '#D58FA0', '#EAB0BF', '#B86A7E', ['#F4A9BB', '#CF7F95']],
      mint:  [['#F4FFF9', '#CDEFDD', '#A8DCC0', '#82C2A0'], '#5E9E7D', '#7FB898', '#A4D6BA', '#5E9E7D', ['#8FCFAE', '#629F82']],
      blue:  [['#F2F8FF', '#CFE2FA', '#A8C6EE', '#7FA4D6'], '#5C7FB1', '#7F9FCC', '#A7C2E8', '#55779F', ['#8DB2E3', '#6286B8']],
      lilac: [['#FBF7FF', '#E6DAF7', '#CDB9EE', '#AE97D8'], '#8670B2', '#A28DCB', '#CDB9EE', '#7D67A8', ['#B9A3E6', '#8E77C2']],
      navy:  [['#E6EEF9', '#9FB4D3', '#5C77A0', '#3A527A'], '#25385A', '#4A628A', '#8BA2C6', '#2E4468', ['#3F5880', '#253A5C']],
      peach: [['#FFF8F2', '#FFDCC6', '#F7BC9C', '#DE9A78'], '#B8735A', '#D9997C', '#F0BFA6', '#B36F55', ['#F4A882', '#CF8160']],
    },
    clock: {
      classic: null,
      ocean:    [['#4A6A96', '#2E4A72'], '#1B2F4D', '#DCEBFA', '#8FAAC8', '#23395B', '#5A7AA6', '#8EC5FF', '#8EC5FF'],
      alarm:    [['#F7F3EC', '#DDD4C4'], '#9C9284', '#2B2A30', '#141317', '#FFB547', '#3F3D44', '#FFB547', '#C9BFAF', '<path d="M3 7 A8 8 0 0 1 14 0 Z" fill="#C9BFAF" stroke="#9C9284" stroke-width=".8"/><path d="M53 7 A8 8 0 0 0 42 0 Z" fill="#C9BFAF" stroke="#9C9284" stroke-width=".8"/><path d="M10 37 L6 42 M46 37 L50 42" stroke="#9C9284" stroke-width="2.4" stroke-linecap="round"/>'],
      wood:     [['#C99566', '#A7714A'], '#7A4E30', '#3A2618', '#2A1A10', '#FFB066', '#5E3E27', '#FFB066', '#8A5A36', '', 0, false, true],
      night:    [['#3A3842', '#24232A'], '#111015', '#0F0E12', '#000000', '#FF5A4E', '#2C2A33', '#FF5A4E', '#FF5A4E', '', 0, true],
      mint:     [['#BFEBD6', '#93D6B6'], '#5FA888', '#1F3B32', '#13261F', '#7CF2C0', '#7FC4A4', '#2E8C66', '#2E8C66', '', 0, true],
      lavender: [['#E3D8F8', '#C9B8EE'], '#9A84C7', '#FBF8FF', '#B9A7E0', '#6B55A6', '#D9CCF2', '#8668D6', '#8668D6'],
      cat:      [['#FFE1E8', '#F7C3D0'], '#D38A9E', '#FFF8FA', '#E8B4C2', '#B5506B', '#F3C6D2', '#E8728F', '#E8728F', '<path d="M6 7 L9 -4 L19 5Z M50 7 L47 -4 L37 5Z" fill="#F7C3D0" stroke="#D38A9E" stroke-width=".8" stroke-linejoin="round"/><path d="M9.6 1.5 L11 -1 L15 4Z M46.4 1.5 L45 -1 L41 4Z" fill="#E8728F" opacity=".7"/>'],
    },
  } as const;
  const padSvg = ([top, side]: readonly [string, string]) =>
    `<ellipse cx="0" cy="7" rx="26" ry="9" fill="${side}"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="${top}"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/>`;

  const desk = (() => {
    const stopsOf = (id: string) => [...document.querySelectorAll(`#${id} stop`)];
    const mouseRot = mouseG.querySelector('g[transform="rotate(8)"]')!;
    const mouseIn = mouseRot.querySelector('g')!;
    const clockBox = $('tomatoSkin')!.parentNode as Element;
    const clockRects = clockBox.querySelectorAll(':scope > rect');
    const el = {
      mouseBase: mouseRot.querySelector(':scope > path')!,
      mouseSeam: mouseIn.querySelector('path:not([id])')!,
      mouseWell: mouseIn.querySelector('rect:not([id])')!,
      clockShine: clockBox.querySelector(':scope > path')!,
      clockScreen: clockRects[1],
      clockTrack: clockRects[2],
      clockBtn: clockBox.querySelector(':scope > circle')!,
    };
    const orig = {
      stops: Object.fromEntries(['gKey', 'gAccentKey', 'gKb', 'gKbEdge', 'gMouse', 'gClockCream'].map((id) => [id, stopsOf(id).map((s) => s.getAttribute('stop-color'))])),
      pad: $('pad')!.innerHTML,
      attrs: (
        [
          [$('kbBase')!, 'stroke'], [el.mouseBase, 'fill'], [el.mouseSeam, 'stroke'], [el.mouseWell, 'fill'], [$('wheel')!, 'fill'],
          [$('tomatoSkin')!, 'stroke'], [$('tomatoSkin')!, 'rx'], [el.clockScreen, 'fill'], [el.clockScreen, 'stroke'], [el.clockTrack, 'fill'],
[$('clockText')!, 'fill'], [$('clockText')!, 'style'], [$('clockBar')!, 'fill'], [el.clockBtn, 'fill'], [el.clockShine, 'opacity'],
        ] as [Element, string][]
      ).map(([e, a]) => [e, a, e == null ? null : e.getAttribute(a)] as [Element, string, string | null]),
    };
    const css = document.createElement('style');
    document.head.append(css);
    const stops = (id: string, cs: readonly string[]) => stopsOf(id).forEach((s, i) => s.setAttribute('stop-color', cs[i] || orig.stops[id][i] || ''));
    const set = (e: Element, a: string, v: string | number) => { if (!e) return; e.setAttribute(a, String(v)); };
    function apply() {
      for (const k of Object.keys(DESK) as (keyof typeof DESK)[]) {
        if (!(String(settings[k]) in DESK[k])) settings[k] = 'classic';
      }
      for (const [id, cs] of Object.entries(orig.stops)) stops(id, cs.map((x) => x || ''));
      for (const [e, a, v] of orig.attrs) {
        if (!e) continue;
        if (v === null) e.removeAttribute(a);
        else e.setAttribute(a, v);
      }
      $('pad')!.innerHTML = orig.pad;
      document.querySelectorAll('.desk-extra').forEach((e) => e.remove());
      css.textContent = '';

      const k = (DESK.kb as Record<string, any>)[settings.kb];
      if (k) {
        const [top, wall, leg, acc, accWall, body, edge, line] = k;
        stops('gKey', top);
        stops('gAccentKey', acc);
        stops('gKb', body);
        stops('gKbEdge', edge);
        set($('kbBase')!, 'stroke', line);
        css.textContent += `.key .wall{fill:${wall}}.key.accent .wall{fill:${accWall}}.key text{fill:${leg}}`;
      }
      const m = (DESK.mouse as Record<string, any>)[settings.mouse];
      if (m) {
        const [shell, base, seam, well, wheel, pad] = m;
        stops('gMouse', shell);
        set(el.mouseBase, 'fill', base);
        set(el.mouseSeam, 'stroke', seam);
        set(el.mouseWell, 'fill', well);
        set($('wheel')!, 'fill', wheel);
        $('pad')!.innerHTML = padSvg(pad);
      }
      const c = (DESK.clock as Record<string, any>)[settings.clock];
      if (c) {
        const [skin, line, screen, screenLine, digits, track, bar, btn, extra, rx, glow, dimShine] = c;
        stops('gClockCream', skin);
        set($('tomatoSkin')!, 'stroke', line);
        if (rx) set($('tomatoSkin')!, 'rx', rx);
        set(el.clockScreen, 'fill', screen);
        set(el.clockScreen, 'stroke', screenLine);
        set(el.clockTrack, 'fill', track);
        set($('clockText')!, 'fill', digits);
        set($('clockBar')!, 'fill', bar);
        if (bar) {
          const c = $('.tomato-cap-path');
          if (c) set(c, 'fill', bar);
        }
        if (line) {
          document.querySelectorAll<SVGRectElement>('.tomato-foot').forEach((f) => set(f, 'fill', line));
        }
        set(el.clockBtn, 'fill', btn);
        if (glow) set($('clockText')!, 'style', `font-variant-numeric: tabular-nums; filter: drop-shadow(0 0 1.5px ${digits})`);
        if (glow || dimShine) set(el.clockShine, 'opacity', '.15');
        if (dimShine) {
          const gEl = document.createElementNS(SVGNS, 'path');
          gEl.setAttribute('class', 'desk-extra');
          gEl.setAttribute('d', 'M3 12 C18 10 36 14 53 11 M3 30 C20 32 34 28 53 31');
          gEl.setAttribute('stroke', '#8E5C38');
          gEl.setAttribute('stroke-width', '.7');
          gEl.setAttribute('fill', 'none');
          gEl.setAttribute('opacity', '.7');
          $('tomatoSkin')!.after(gEl);
        }
        if (extra) {
          const gEl = document.createElementNS(SVGNS, 'g');
          gEl.setAttribute('class', 'desk-extra');
          gEl.innerHTML = extra;
          clockBox.prepend(gEl);
        }
      }
    }
    return { apply };
  })();

  // ---------- timer ----------
  const timeEl = $('time')!, overlay = $('overlay')!;
  function save() {
    store.set('pc-settings', settings);
    store.set('pc-today', today);
    store.set('pc-cycle', S.cycle);
  }
  function renderPaws() {}
  function renderToday() {}
  let lastState = '';
  const setText = (el: Element | null, v: string) => {
    if (el && el.textContent !== v) el.textContent = v;
  };
  function render() {
    const ms = left();
    renderTomato(ms);
    if (settings.note === 'progress' && taskNote) renderNoteProgress();
    setText(timeEl, fmt(ms));
    setText($('clockText'), fmt(ms));
    $('clockBar')?.setAttribute('width', (Math.max(0, Math.min(1, ms / dur(S.mode))) * 44).toFixed(2));
    setText($('ovTime'), fmt(ms));
    setText($('ovToggle'), S.running ? 'Pause' : 'Resume');
    if (!overlay.hidden) {
      const bar = $('ovBar');
      if (bar) bar.style.width = (Math.max(0, Math.min(1, ms / dur(S.mode))) * 100).toFixed(2) + '%';
    }
    if (document.body.dataset.mode !== S.mode) document.body.dataset.mode = S.mode;
    const title = S.running || ms !== dur(S.mode) ? `${fmt(ms)} ${S.mode === 'focus' ? 'Focus' : 'Break'} · OpenMoka` : 'OpenMoka';
    if (document.title !== title) document.title = title;
    const showOv = S.mode !== 'focus' && S.running && settings.takeover;
    if (showOv && overlay.hidden) {
      if (DESKTOP) native({ type: 'expand' });
      document.documentElement.classList.add('expanded');
      throughSent = false;
      openOverlay();
      napTail.start();
    }
    if (!showOv && !overlay.hidden) {
      overlay.hidden = true;
      document.documentElement.classList.remove('expanded');
      throughSent = false;
      if (DESKTOP) native({ type: 'compact' });
    }
    document.documentElement.classList.toggle('running', S.running);
    if (DESKTOP) {
      const st = { type: 'state', time: fmt(ms), mode: S.mode, running: S.running, fresh: !S.running && ms === dur(S.mode), settings };
      const j = JSON.stringify(st);
      if (j !== lastState) {
        lastState = j;
        native(st);
      }
    }
  }

  // ---------- tomato kitchen timer ----------
  const tomato = $('tomato')!;
  const marks: { k: number; el: SVGElement }[] = [];
  (function buildBand() {
    const g = $('bandMarks');
    if (!g) return;
    for (let k = 0; k < 60; k++) {
      const el = document.createElementNS(SVGNS, k % 5 ? 'line' : 'text');
      if (k % 5) {
        el.setAttribute('y1', '-1.6');
        el.setAttribute('y2', '1.6');
        el.setAttribute('stroke', '#6B5A49');
        el.setAttribute('stroke-width', '.55');
      } else {
        el.textContent = String(k);
        el.setAttribute('y', '2.1');
        el.setAttribute('text-anchor', 'middle');
        el.setAttribute('font-family', 'Nunito, ui-rounded, system-ui, sans-serif');
        el.setAttribute('font-weight', '800');
        el.setAttribute('font-size', '5.6');
        el.setAttribute('fill', k === 0 ? '#C2321F' : '#3B3128');
      }
      g.appendChild(el);
      marks.push({ k, el });
    }
  })();
  (function buildCalyx() {
    const angles = [-95, -50, -8, 35, 80, 128];
    const leaf: string[] = [], shade: string[] = [], veins: string[] = [];
    const cx = 28, cy = 247;
    angles.forEach((deg, i) => {
      const a = (deg * Math.PI) / 180, len = 6.5 + (i % 2 ? 2.4 : 0), wid = 2.6 + (i % 2 ? 0.5 : 0);
      const dx = Math.cos(a), dy = Math.sin(a) * 0.52, px = -dy, py = dx;
      const tip = { x: cx + dx * len, y: cy + dy * len };
      const curl = Math.sin(a) > 0 ? 1.8 : 0.4;
      const m1 = { x: cx + dx * len * 0.45 + px * wid, y: cy + dy * len * 0.45 + py * wid * 0.6 };
      const m2 = { x: cx + dx * len * 0.45 - px * wid, y: cy + dy * len * 0.45 - py * wid * 0.6 };
      leaf.push(`M${cx} ${cy} Q${m1.x.toFixed(2)} ${m1.y.toFixed(2)} ${tip.x.toFixed(2)} ${(tip.y + curl).toFixed(2)} Q${m2.x.toFixed(2)} ${m2.y.toFixed(2)} ${cx} ${cy} Z`);
      shade.push(`M${cx} ${cy + 1} Q${m1.x.toFixed(2)} ${(m1.y + 1.4).toFixed(2)} ${tip.x.toFixed(2)} ${(tip.y + curl + 1.4).toFixed(2)} Q${m2.x.toFixed(2)} ${(m2.y + 1.4).toFixed(2)} ${cx} ${cy + 1} Z`);
      veins.push(`M${cx} ${cy} L${(cx + dx * len * 0.8).toFixed(2)} ${(cy + dy * len * 0.8 + (Math.sin(a) > 0 ? 1.6 : 0.4)).toFixed(2)}`);
    });
    $('calyx')?.setAttribute('d', leaf.join(' '));
    $('calyxShade')?.setAttribute('d', shade.join(' '));
    $('calyxVeins')?.setAttribute('d', veins.join(' '));
  })();

  function hiss() {
    const a = audio();
    if (!a || !settings.sound) return;
    const t = a.currentTime, n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const f = a.createBiquadFilter(), g = a.createGain();
    n.buffer = b;
    f.type = 'highpass';
    f.frequency.value = 2600;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    n.connect(f).connect(g).connect(a.destination);
    n.start(t);
    n.stop(t + 0.5);
  }
  const noNoClip = new Audio('nono.mp3');
  noNoClip.preload = 'auto';
  noNoClip.volume = 0.8;
  function noNo() {
    try {
      if (!settings.sound) return;
      noNoClip.currentTime = 0;
      noNoClip.play().catch(() => {});
    } catch {}
  }
  function catSwat(stage: string) {
    wake();
    if (stage === 'warn') {
      setCat('angry', true);
      if (settings.sound) meow(true);
      gazeUntil = 0;
    } else if (stage === 'leave') {
      setCat(swatSide, true);
    } else if (stage === 'hit') {
      hiss();
    } else if (stage === 'nono') {
      swatLook = { x: 159, y: 96, front: true };
      oneShot('nono', 950);
      if (settings.sound) noNo();
      setTimeout(() => {
        setCat('angry', false);
        swatLook = null;
      }, 1000);
    } else if (stage === 'back') {
      setCat(swatSide, false);
      swatLook = { x: 159, y: 96, front: true };
      oneShot('nono', 950);
      if (settings.sound) noNo();
      setTimeout(() => {
        setCat('angry', false);
        swatLook = null;
      }, 1000);
    } else {
      setCat('angry', false);
      setCat('reach', false);
      setCat('reachL', false);
      setCat('away', false);
      swatLook = null;
    }
  }
  function catTapsTomato() {
    const t = performance.now();
    tomatoPaw = { x: tomatoCenter.x - 7, y: tomatoCenter.y - 12 };
    pawTomatoUntil = t + 650;
    tomatoGazeUntil = t + 1000;
    P.R.lift = 10;
    tomato.classList.remove('tapped');
    void tomato.getBoundingClientRect();
    tomato.classList.add('tapped');
    poke();
  }
  function renderTomato(ms: number) {
    const Mval = ms / 60000;
    if (marks[0]) marks[0].el.textContent = Mval > 30 ? '60' : '0';
    for (const { k, el } of marks) {
      let d = ((k - Mval) % 60 + 60) % 60;
      if (d > 30) d -= 60;
      const th = (d * 6 * Math.PI) / 180, c = Math.cos(th);
      if (c < 0.12) {
        el.setAttribute('opacity', '0');
        continue;
      }
      const x = 28 + 21.4 * Math.sin(th), u = (x - 28) / 21.4, y = 266 + 4.2 * (1 - u * u);
      el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${c.toFixed(3)} 1)`);
      el.setAttribute('opacity', Math.min(1, c * 1.3).toFixed(2));
    }
  }
  function tick() {
    const a = audio();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = 'square';
    o.frequency.value = 1800;
    g.gain.setValueAtTime(0.05, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + 0.04);
  }

  let wind: { y: number; moved: boolean; startMin: number } | null = null;
  function setMins(mins: number) {
    mins = Math.max(1, Math.min(120, mins));
    if (mins === Math.round(S.remaining / 60000)) return;
    if (S.running) pause();
    tick();
    P.R.lift = 3;
    applySetting(S.mode === 'focus' ? 'focus' : S.mode === 'short' ? 'short' : 'long', mins);
    S.remaining = S.length = mins * 60000;
    tomatoGazeUntil = performance.now() + 900;
    render();
  }
  tomato.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    audio();
    try {
      tomato.setPointerCapture(e.pointerId);
    } catch {}
    wind = { y: e.clientY, moved: false, startMin: Math.round(left() / 60000) };
    tomatoGazeUntil = performance.now() + 1200;
  });
  tomato.addEventListener('pointermove', (e) => {
    if (!wind) return;
    const dy = wind.y - e.clientY;
    if (Math.abs(dy) > 4) wind.moved = true;
    if (!wind.moved) return;
    setMins(wind.startMin + Math.round(dy / 8));
  });
  let wheelAcc = 0, wheelSay: ReturnType<typeof setTimeout> | number = 0;
  tomato.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      wheelAcc += -e.deltaY;
      const steps = Math.trunc(wheelAcc / 12);
      if (!steps) return;
      wheelAcc -= steps * 12;
      setMins(Math.round(S.remaining / 60000) + steps);
      clearTimeout(wheelSay);
      wheelSay = setTimeout(() => say(`${fmt(S.remaining)} on the clock. Click it to start.`, 2400), 500);
    },
    { passive: false }
  );
  tomato.addEventListener('pointerup', () => {
    if (!wind) return;
    const w = wind;
    wind = null;
    if (w.moved) {
      say(`${fmt(S.remaining)} on the clock. Click it to start.`, 2400);
      return;
    }
    catTapsTomato();
    if (S.running) {
      pause();
      oneShot('twitch', 300);
    } else start();
  });
  tomato.addEventListener('pointercancel', () => {
    wind = null;
  });
  tomato.addEventListener('dblclick', () => {
    setMode(S.mode);
    tomato.classList.remove('knocked');
    say('Reset. Drag me up or down, or click to start.', 2200);
  });

  function start() {
    audio();
    if (S.running) return;
    if (S.mode === 'focus' && ask != null) setAsk(null);
    if (S.mode === 'focus' && S.remaining >= S.length) {
      credited = 0;
      promptTask();
    }
    S.running = true;
    S.endAt = Date.now() + S.remaining;
    void keepAwake(true);
    if (S.mode === 'focus') {
      setCat('sleep', false);
      say(restingLine());
      lastLine = Date.now();
    } else {
      setCat('sleep', true);
      say(LINES.breakSmall);
    }
    render();
  }
  function pause() {
    if (!S.running) return;
    S.remaining = Math.max(0, S.endAt - Date.now());
    S.running = false;
    void keepAwake(false);
    say(restingLine());
    render();
  }
  function setMode(m: 'focus' | 'short' | 'long') {
    S.mode = m;
    S.running = false;
    S.remaining = S.length = dur(m);
    tomato.classList.remove('knocked');
    void keepAwake(false);
    renderPaws();
    render();
  }
  function complete(skipped: boolean) {
    if (S.mode === 'focus') {
      if (!skipped) {
        if (today!.date !== new Date().toDateString()) today = { date: new Date().toDateString(), count: 0, minutes: 0 };
        S.cycle++;
        today!.count++;
        today!.minutes += Math.max(1, Math.round(S.length / 60000));
        renderToday();
        history[dayISO()] = { count: today!.count, minutes: today!.minutes };
        const cutoff = dayISO(new Date(Date.now() - 366 * 864e5));
        for (const k of Object.keys(history)) if (k < cutoff) delete history[k];
        store.set('pc-history', history);
        logSession();
      }
      const next = !skipped && S.cycle % settings.every === 0 ? 'long' : 'short';
      setMode(next);
      chime();
      tomato.classList.add('ringing');
      setTimeout(() => {
        tomato.classList.remove('ringing');
        tomato.classList.add('knocked');
        P.R.tx = tomatoCenter.x - 14;
        P.R.ty = tomatoCenter.y;
        P.R.lift = 14;
        P.R.last = performance.now();
        poke();
      }, 1250);
      start();
    } else {
      if (S.mode === 'long') S.cycle = 0;
      tomato.classList.remove('knocked');
      setMode('focus');
      setCat('sleep', false);
      oneShot('yawn', 2200);
      meow(false);
      if (settings.auto) {
        start();
        say("Back to it. I'm typing.", 3000);
      } else say(LINES.breakOver);
    }
    save();
    renderPaws();
    render();
  }

  // ---------- sticky task note ----------
  const TASK_MAX = 120;
  const taskNote = $('taskNote')!, taskMini = $('taskMini')!;
  const NOTE_STYLES = ['classic', 'hand', 'pin', 'progress', 'stack'];
  const NOTE_COLORS: Record<string, string[]> = {
    yellow: ['#FFEC9E', '#FFE27A', '#F5D262', '#EDC54F', '#4A3B12'],
    pink:   ['#FFD6E0', '#FFB8C9', '#F7A6B9', '#EE93A8', '#5E2232'],
    mint:   ['#D4F5E2', '#B5EBCB', '#A1DEBB', '#8ED1AA', '#1F4A33'],
    blue:   ['#D8E9FF', '#BCD8FB', '#A9CAF2', '#95BAE8', '#1E3756'],
    peach:  ['#FFE1CC', '#FFC9A3', '#F7B88C', '#EEA676', '#5A2E12'],
  };
  function applyNoteLook() {
    if (!NOTE_STYLES.includes(settings.note)) settings.note = 'classic';
    if (!NOTE_COLORS[settings.noteColor]) settings.noteColor = 'yellow';
    for (const el of [taskNote, taskMini]) {
      el.dataset.style = settings.note;
      NOTE_COLORS[settings.noteColor].forEach((c, i) => el.style.setProperty(i < 4 ? `--p${i + 1}` : '--nink', c));
    }
    fitMini();
  }
  function renderNoteProgress() {
    if (settings.note !== 'progress') return;
    const on = S.mode === 'focus' && (S.running || left() < S.length);
    taskNote.classList.toggle('running', on);
    const done = taskNote.classList.contains('asking') || taskNote.classList.contains('finished');
    const frac = on ? Math.max(0, Math.min(1, 1 - left() / (S.length || 1))) : done ? 1 : 0;
    const w = (frac * 100).toFixed(1) + '%';
    if ($('taskBar')) $('taskBar')!.style.width = w;
    if ($('taskMiniBar')) $('taskMiniBar')!.style.width = w;
    if (!on) return;
    if ($('taskLeft')) $('taskLeft')!.textContent = `${Math.max(1, Math.ceil(left() / 60000))} min left`;
    if ($('taskRound')) $('taskRound')!.textContent = `${(S.cycle % settings.every) + 1}/${settings.every}`;
  }
  let noteOpen = false, noteTimer: ReturnType<typeof setTimeout> | null = null, prompting = false, editing = false;
  let finishing: string | null = null, finishTimer: ReturnType<typeof setTimeout> | null = null;
  function openNote(ms?: number) {
    if (noteTimer) clearTimeout(noteTimer);
    taskNote.classList.remove('leaving');
    noteOpen = true;
    renderTask();
    if (ms) noteTimer = setTimeout(closeNote, ms);
  }
  function closeNote() {
    if (noteTimer) clearTimeout(noteTimer);
    if (!noteOpen || finishing || editing) return;
    taskNote.classList.add('leaving');
    noteTimer = setTimeout(() => {
      taskNote.classList.remove('leaving');
      noteOpen = false;
      renderTask();
    }, 280);
  }
  function renderTask() {
    const pending = ask != null && log.some((e) => e.at === ask);
    if ((task || pending) && finishing) {
      if (finishTimer) clearTimeout(finishTimer);
      finishing = null;
      taskNote.classList.remove('finished', 'leaving');
    }
    if (task || pending) stopPrompt();
    if (!task && !pending && !finishing && !editing) noteOpen = false;
    taskNote.classList.toggle('open', noteOpen);
    taskNote.classList.toggle('asking', pending);
    const n = today!.date === new Date().toDateString() ? today!.count : 0;
    taskNote.dataset.done = taskMini.dataset.done = String(Math.min(2, n));
    if ($('taskCount')) $('taskCount')!.textContent = String(n);
    if ($('taskMiniCount')) $('taskMiniCount')!.textContent = String(n);
    const entry = pending ? log.find((e) => e.at === ask) : null;
    taskMini.hidden = !DESKTOP || settings.taskNote === 'off' || noteOpen || !!finishing || !(task || pending || prompting);
    taskMini.classList.toggle('asking', pending);
    taskMini.classList.toggle('prompt', !task && !pending);
    const miniText = $('taskMiniText')!;
    miniText.textContent = pending && entry ? entry.t : task || 'Task?';
    delete miniText.dataset.full;
    taskMini.title = pending && entry ? `Did you finish “${entry.t}”?` : task || 'Add what you’re working on';
    fitMini();
    renderNoteProgress();
    const ovTask = $('ovTask');
    if (ovTask) {
      ovTask.hidden = !pending;
      if (pending && entry && $('ovTaskQ')) $('ovTaskQ')!.textContent = `Did you finish “${entry.t}”?`;
    }
    const label = taskNote.querySelector('.tn-k');
    if (finishing) {
      $('taskText')!.textContent = finishing;
      if (label) label.textContent = 'Nice!';
      return;
    }
    $('taskText')!.textContent = pending && entry ? entry.t : task;
    if (label) label.textContent = editing && editMode === 'todo' ? 'New to-do' : pending ? 'Finished?' : 'Working on';
  }
  function fitMini() {
    const el = $('taskMiniText');
    if (!el) return;
    const full = el.dataset.full ?? el.textContent ?? '';
    el.dataset.full = full;
    el.textContent = full;
    el.style.fontSize = '';
    if (taskMini.hidden) return;
    const over = () =>
      el.scrollWidth > el.clientWidth ||
      el.scrollHeight > el.clientHeight + parseFloat(el.style.fontSize || getComputedStyle(el).fontSize) * 0.4;
    let size = parseFloat(getComputedStyle(el).fontSize);
    const min = size * 0.75;
    while (size > min && over()) {
      size -= 0.5;
      el.style.fontSize = size + 'px';
    }
    const words = full.split(' ');
    while (words.length > 1 && over()) {
      words.pop();
      el.textContent = words.join(' ') + '…';
    }
  }
  if (document.fonts) void document.fonts.ready.then(fitMini);

  function setTask(t: string) {
    task = String(t || '').replace(/\s+/g, ' ').trim().slice(0, TASK_MAX);
    store.set('pc-task', task);
    renderTask();
    if (task && !S.running) say('Got it. Start the clock when you’re ready.', 3000);
  }
  function setAsk(at: number | null) {
    ask = at;
    store.set('pc-ask', ask);
    renderTask();
  }
  function logSession() {
    const m = Math.max(credited ? 0 : 1, Math.round((S.length - credited) / 60000)), at = Date.now();
    credited = 0;
    const t = task;
    log.push({ at, d: dayISO(), h: new Date(at - S.length).getHours(), m, t });
    const cutoff = dayISO(new Date(at - 60 * 864e5));
    log = log.filter((e) => e && e.d >= cutoff).slice(-1000);
    store.set('pc-log', log);
    setAsk(t ? at : null);
  }
  function showFinished(t: string, then?: () => void) {
    if (!DESKTOP || settings.taskNote === 'off') {
      if (then) then();
      return;
    }
    if (finishTimer) clearTimeout(finishTimer);
    if (noteTimer) clearTimeout(noteTimer);
    finishing = t;
    noteOpen = true;
    taskNote.classList.remove('leaving', 'editing');
    taskNote.classList.add('finished');
    finishTimer = setTimeout(() => {
      taskNote.classList.add('leaving');
      finishTimer = setTimeout(() => {
        finishing = null;
        noteOpen = false;
        taskNote.classList.remove('finished', 'leaving');
        renderTask();
        if (then) then();
      }, 300);
    }, 2600);
  }
  function finishTaskNow() {
    if (!task) return;
    const at = Date.now(), inFocus = S.mode === 'focus' && (S.running || left() < S.length);
    const worked = inFocus ? Math.max(0, S.length - left() - credited) : 0;
    credited += worked;
    log.push({ at, d: dayISO(), h: new Date(at - worked).getHours(), m: Math.round(worked / 60000), t: task, ok: true });
    const cutoff = dayISO(new Date(at - 60 * 864e5));
    log = log.filter((x) => x && x.d >= cutoff).slice(-1000);
    store.set('pc-log', log);
    const t = task;
    task = '';
    store.set('pc-task', task);
    todoFinished(t, at);
    editing = false;
    showFinished(t, () => {
      if (!nextTodo() && S.running && S.mode === 'focus') promptTask();
    });
    renderTask();
    say('Nice! One thing off the list.', 2600);
  }

  // ---------- to-dos ----------
  const todoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function saveTodos() {
    const today0 = new Date().setHours(0, 0, 0, 0);
    todos = todos.filter((x) => x && x.t && (!x.done || x.done >= today0)).slice(-100);
    store.set('pc-todos', todos);
  }
  function todoFinished(t: string, at: number) {
    if (t) todos.push({ id: todoId(), t, done: at || Date.now() });
    saveTodos();
  }
  function nextTodo() {
    if (task) return false;
    const i = todos.findIndex((x) => !x.done);
    if (i < 0) return false;
    const [n] = todos.splice(i, 1);
    saveTodos();
    task = n.t;
    store.set('pc-task', task);
    renderTask();
    return true;
  }
  function todo(c: { op?: string; id?: string; t?: string }) {
    if (!c || typeof c !== 'object') return;
    if (c.op === 'park') {
      if (!task) return;
      todos.unshift({ id: todoId(), t: task });
      saveTodos();
      task = '';
      store.set('pc-task', task);
      renderTask();
      return;
    }
    const i = todos.findIndex((x) => x.id === c.id), x = todos[i];
    if (c.op === 'add') {
      const t = String(c.t || '').replace(/\s+/g, ' ').trim().slice(0, TASK_MAX);
      if (!t) return;
      const pending = ask != null && log.some((e) => e.at === ask);
      if (!task && !pending && !finishing && !todos.some((it) => !it.done)) {
        setTask(t);
        return;
      }
      todos.push({ id: todoId(), t });
    } else if (!x) return;
    else if (c.op === 'pick' && !x.done) {
      todos.splice(i, 1);
      if (task) todos.unshift({ id: todoId(), t: task });
      saveTodos();
      setTask(x.t);
      return;
    } else if (c.op === 'done' && !x.done) {
      const at = Date.now();
      log.push({ at, d: dayISO(), h: new Date(at).getHours(), m: 0, t: x.t, ok: true });
      store.set('pc-log', log);
      x.done = at;
      say('Nice! One thing off the list.', 2600);
    } else if (c.op === 'undo' && x.done) {
      const e = log.find((en) => en.at === x.done && en.t === x.t);
      if (e) {
        if (e.m) e.ok = false;
        else log.splice(log.indexOf(e), 1);
        store.set('pc-log', log);
      }
      delete x.done;
    } else if (c.op === 'del') {
      todos.splice(i, 1);
    }
    saveTodos();
  }
  saveTodos();

  function answerTask(done: boolean) {
    const e = ask != null && log.find((x) => x.at === ask);
    if (!e) {
      if (done) finishTaskNow();
      return;
    }
    e.ok = !!done;
    store.set('pc-log', log);
    if (done) {
      task = '';
      store.set('pc-task', task);
      todoFinished(e.t, e.at);
      showFinished(e.t, nextTodo);
    }
    setAsk(null);
    if (!done) closeNote();
    const line = done ? 'Nice! One thing off the list.' : 'No rush. We’ll keep at it next round.';
    say(line, 3500);
    if (!overlay.hidden && $('ovNote')) $('ovNote')!.textContent = line;
  }
  const editTask = () => {
    if (DESKTOP) native({ type: 'openPanel', focus: 'task' });
    else {
      const t = prompt('What are you working on?', task);
      if (t != null) setTask(t);
    }
  };
  for (const el of [taskMini, taskNote]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
  taskMini.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.tm-done')) {
      finishTaskNow();
      return;
    }
    if (ask != null) {
      openNote(2000);
      return;
    }
    if (prompting) {
      stopPrompt();
      renderTask();
    }
    if (DESKTOP) startEdit();
    else editTask();
  });

  const taskInput = $('taskInput') as HTMLTextAreaElement;
  let editMode: 'task' | 'todo' = 'task';
  function startEdit(mode: 'task' | 'todo' = 'task') {
    if (noteTimer) clearTimeout(noteTimer);
    if (finishTimer) clearTimeout(finishTimer);
    finishing = null;
    taskNote.classList.remove('leaving', 'finished');
    editMode = mode;
    stopPrompt();
    editing = true;
    noteOpen = true;
    renderTask();
    taskNote.classList.add('editing');
    const open = mode === 'todo' ? [] : todos.filter((x) => !x.done).slice(0, 4);
    const picks = $('taskPicks')!;
    picks.replaceChildren(
      ...open.map((x) => {
        const b = document.createElement('button');
        b.className = 'tn-pick';
        b.dataset.id = x.id;
        b.title = x.t;
        const t = document.createElement('span');
        t.textContent = x.t;
        b.append(t);
        return b;
      })
    );
    if (open.length) {
      const or = document.createElement('span');
      or.className = 'tn-or';
      or.textContent = 'or type a new one';
      picks.append(or);
    }
    taskNote.classList.toggle('has-picks', open.length > 0);
    taskInput.value = mode === 'todo' ? '' : task;
    taskInput.placeholder = mode === 'todo' ? 'Add a to-do…' : 'Type a task…';
    native({ type: 'typing', on: true });
    fitInput();
    setTimeout(() => {
      taskInput.focus();
      taskInput.select();
    }, 30);
  }
  function endEdit(keep: boolean) {
    if (!editing) return;
    editing = false;
    taskNote.classList.remove('editing', 'has-picks');
    const mode = editMode;
    editMode = 'task';
    if (keep && mode === 'todo') {
      const t = taskInput.value.replace(/\s+/g, ' ').trim();
      if (t) {
        const was = task;
        todo({ op: 'add', t });
        if (task === was) say('Added to your list.', 2200);
      }
      renderTask();
    } else if (keep) setTask(taskInput.value);
    taskInput.blur();
    native({ type: 'typing', on: false });
    closeNote();
  }
  taskInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      endEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      endEdit(false);
    }
  });
  taskInput.addEventListener('blur', () => endEdit(true));
  $('taskPicks')?.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('.tn-pick')) e.preventDefault();
  });
  $('taskPicks')?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.tn-pick');
    if (!b) return;
    endEdit(false);
    todo({ op: 'pick', id: b.dataset.id });
  });
  function fitInput() {
    taskInput.style.height = '';
    taskInput.style.height = taskInput.scrollHeight + 'px';
  }
  taskInput.addEventListener('input', fitInput);
  taskNote.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('.tn-ask, .tn-edit, .tn-in, .tn-picks')) closeNote();
  });
  $('taskEdit')?.addEventListener('click', () => {
    editTask();
    closeNote();
  });

  function noteAt(x: number, y: number): Element | null {
    if (!DESKTOP) return null;
    const mine = (el: Element) => taskNote.contains(el) || taskMini.contains(el);
    const hit = document.elementsFromPoint(x, y).find((el) => mine(el) || (el instanceof SVGElement && el.tagName !== 'svg'));
    return hit && mine(hit) ? hit : null;
  }
  catWrap.addEventListener('click', (e) => {
    if (taskNote.contains(e.target as Node) || taskMini.contains(e.target as Node)) return;
    const hit = noteAt(e.clientX, e.clientY);
    if (hit && hit === taskInput) taskInput.focus();
    else if (hit && hit.closest('.tm-done')) finishTaskNow();
    else if (hit) (hit.closest<HTMLElement>('button, .task-note, .task-mini'))?.click();
  });

  let promptTimer: ReturnType<typeof setTimeout> | null = null;
  function stopPrompt() {
    if (promptTimer) clearTimeout(promptTimer);
    prompting = false;
    taskMini.classList.remove('leaving');
  }
  function promptTask() {
    if (!DESKTOP || task || settings.taskNote === 'off') return;
    stopPrompt();
    prompting = true;
    renderTask();
    promptTimer = setTimeout(() => {
      taskMini.classList.add('leaving');
      promptTimer = setTimeout(() => {
        stopPrompt();
        renderTask();
      }, 300);
    }, 6000);
  }
  $('taskYes')?.addEventListener('click', () => answerTask(true));
  $('taskNo')?.addEventListener('click', () => answerTask(false));
  $('ovTaskYes')?.addEventListener('click', () => answerTask(true));
  $('ovTaskNo')?.addEventListener('click', () => answerTask(false));

  // ---------- overlay ----------
  let endStage = 0, endTimer: ReturnType<typeof setTimeout> | null = null;
  function openOverlay() {
    endStage = 0;
    if ($('ovSkip')) $('ovSkip')!.textContent = 'Skip break';
    if ($('endBreakBtn')) $('endBreakBtn')!.textContent = 'End break early';
    if ($('ovNote')) $('ovNote')!.textContent = 'Press and hold the cat to pat it.';
    overlay.classList.remove('oneeye');
    const long = S.mode === 'long';
    if ($('ovTitle')) $('ovTitle')!.textContent = long ? 'Long break' : 'Break time';
    if ($('ovText')) {
      $('ovText')!.textContent = long
        ? `You finished ${settings.every} focus sessions. The cat says you get a real rest.`
        : 'The cat is lying on your work. Stand up, stretch, drink some water.';
    }
    overlay.hidden = false;
    const wrap = overlay.querySelector<HTMLElement>('.ov-cat-wrap');
    if (wrap) {
      wrap.style.animation = 'none';
      void wrap.offsetWidth;
      wrap.style.animation = '';
    }
    setTimeout(() => ($('ovSkip') || $('endBreakBtn'))?.focus({ preventScroll: true }), 50);
  }
  const onSkipBreak = () => {
    if (endStage === 0) {
      endStage = 1;
      meow(true);
      overlay.classList.add('oneeye');
      if ($('ovSkip')) $('ovSkip')!.textContent = 'End break anyway';
      if ($('endBreakBtn')) $('endBreakBtn')!.textContent = 'End break anyway';
      if ($('ovNote')) $('ovNote')!.textContent = 'The cat opens one eye. Are you sure? You need this break.';
      if (endTimer) clearTimeout(endTimer);
      endTimer = setTimeout(() => {
        endStage = 0;
        overlay.classList.remove('oneeye');
        if ($('ovSkip')) $('ovSkip')!.textContent = 'Skip break';
        if ($('endBreakBtn')) $('endBreakBtn')!.textContent = 'End break early';
        if ($('ovNote')) $('ovNote')!.textContent = 'Press and hold the cat to pat it.';
      }, 6000);
    } else {
      if (endTimer) clearTimeout(endTimer);
      complete(true);
    }
  };
  $('ovToggle')?.addEventListener('click', () => (S.running ? pause() : start()));
  $('ovSkip')?.addEventListener('click', onSkipBreak);
  $('endBreakBtn')?.addEventListener('click', onSkipBreak);

  makePattable(
    lyingEl,
    () => {
      overlay.classList.add('ov-pat');
      if ($('ovNote')) $('ovNote')!.textContent = 'prrrr…';
    },
    (held) => {
      overlay.classList.remove('ov-pat');
      if (held < 250) meow(true);
      if ($('ovNote')) $('ovNote')!.textContent = 'Press and hold the cat to pat it.';
    }
  );

  // ---------- settings ----------
  const fields: Record<string, [string, number, number]> = { setFocus: ['focus', 1, 120], setShort: ['short', 1, 60], setLong: ['long', 1, 90], setEvery: ['every', 2, 8] };
  const toggles: Record<string, string> = { setTakeover: 'takeover', setSound: 'sound', setAuto: 'auto', setKeyPop: 'keypop' };
  const SIZES: Record<string, number> = { small: 0.8, medium: 1, large: 1.25 };
  const applySize = () => {
    kCache = 0;
    P.L.pawT = P.L.armTr = P.R.pawT = P.R.armTr = '';
    document.documentElement.style.setProperty('--catScale', String(SIZES[settings.size] || 1));
    syncWalkKitSoon();
  };
  document.documentElement.dataset.cursor = 'mochi';

  function applySetting(key: string, value: unknown) {
    if (key === 'note') {
      if (NOTE_STYLES.includes(String(value))) {
        settings.note = String(value);
        applyNoteLook();
        renderTask();
        save();
      }
      return;
    }
    if (key === 'taskNote') {
      if (value === 'on' || value === 'off') {
        settings.taskNote = value;
        if (value === 'off') {
          stopPrompt();
          noteOpen = false;
        }
        renderTask();
        save();
      }
      return;
    }
    if (key === 'noteColor') {
      if (NOTE_COLORS[String(value)]) {
        settings.noteColor = String(value);
        applyNoteLook();
        save();
      }
      return;
    }
    if (key === 'size') {
      if (SIZES[String(value)]) {
        settings.size = String(value);
        applySize();
        save();
        render();
      }
      return;
    }
    if (key in DESK) {
      const table = (DESK as Record<string, Record<string, unknown>>)[key];
      if (String(value) in table) {
        (settings as Record<string, unknown>)[key] = String(value);
        desk.apply();
        save();
        render();
      }
      return;
    }
    const f = Object.entries(fields).find(([, [k]]) => k === key);
    if (f) {
      const [id, [, min, max]] = f;
      const v = Math.min(max, Math.max(min, Math.round(Number(value) || Number(settings[key]))));
      settings[key] = v;
      const el = $(id) as HTMLInputElement | null;
      if (el) el.value = String(v);
      if (!S.running && key !== 'every') S.remaining = S.length = dur(S.mode);
    } else {
      const t = Object.entries(toggles).find(([, k]) => k === key);
      if (!t) return;
      settings[key] = !!value;
      const el = $(t[0]) as HTMLInputElement | null;
      if (el) el.checked = !!value;
      if (key === 'sound' && !value) purrStop();
    }
    save();
    renderPaws();
    render();
  }

  // Time bar drag (with smooth Linux dragDelta fallback)
  let timeDragging = false;
  let timeStartX = 0, timeStartY = 0;
  let timeDragRaf = 0, timeDx = 0, timeDy = 0;
  $('time')?.addEventListener('pointerdown', (e) => {
    if (!DESKTOP) return;
    const pe = e as PointerEvent;
    timeDragging = true;
    timeStartX = pe.clientX;
    timeStartY = pe.clientY;
    timeDx = timeDy = 0;
    try {
      $('time')?.setPointerCapture(pe.pointerId);
    } catch {}
    document.documentElement.classList.add('carrying', 'grabbing');
    native({ type: 'drag', on: true });
  });
  $('time')?.addEventListener('pointermove', (e) => {
    if (!timeDragging || !DESKTOP) return;
    const pe = e as PointerEvent;
    timeDx = Math.round(pe.clientX - timeStartX);
    timeDy = Math.round(pe.clientY - timeStartY);
    if (timeDragRaf) return;
    timeDragRaf = requestAnimationFrame(() => {
      timeDragRaf = 0;
      if (timeDragging && (timeDx !== 0 || timeDy !== 0)) {
        native({ type: 'dragDelta', dx: timeDx, dy: timeDy });
      }
    });
  });
  const endTimeDrag = () => {
    if (!timeDragging) return;
    timeDragging = false;
    document.documentElement.classList.remove('carrying', 'grabbing');
    if (DESKTOP) native({ type: 'drag', on: false });
  };
  window.addEventListener('pointerup', endTimeDrag);
  window.addEventListener('pointercancel', endTimeDrag);

  window.PC = {
    toggle() {
      S.running ? pause() : start();
    },
    reset() {
      setMode(S.mode);
      say(restingLine());
    },
    skip() {
      audio();
      complete(true);
    },
    mode(m: 'focus' | 'short' | 'long') {
      setMode(m);
      setCat('sleep', false);
      say(m === 'focus' ? LINES.ready : 'Press Start for your break.');
    },
    accessory,
    coat(k: string) {
      applyCoat(k);
      save();
      render();
    },
    set: applySetting,
    setTask,
    answerTask,
    todo,
    quickAdd() {
      if (DESKTOP) startEdit('todo');
    },
    done() {
      if (ask != null && log.some((e) => e.at === ask)) answerTask(true);
      else if (task) finishTaskNow();
      else say('No task to finish yet.', 2200);
    },
    look(x: number, y: number, inside: boolean, nx?: number, ny?: number) {
      pokeLook();
      pointer = svgPoint(x, y);
      const el = inside ? document.elementFromPoint(x, y) : null;
      cursorOver = onCat(el) && !noteAt(x, y);
      sendCursor();
      if (nx != null && ny != null) catMouseMove(nx, ny);
      document.documentElement.classList.toggle('hover', !!inside);
      const through = (!inside || emptyAt(el)) && !editing && !document.documentElement.classList.contains('carrying');
      if (through !== throughSent) {
        throughSent = through;
        native({ type: 'through', on: through });
      }
      const onNote = inside && noteAt(x, y);
      taskMini.classList.toggle('hov', !!(onNote && taskMini.contains(onNote)));
      wake(true);
    },
    key(code: string) {
      poke();
      catKey(code);
    },
    catnip(at?: number, hold?: boolean) {
      poke();
      nipStart(at || 0, !!hold);
    },
    catnipStop() {
      nipStop();
    },
    click(btn: number) {
      catClick(btn);
      wake();
    },
    scroll(dir: number) {
      catScroll(dir);
      wake();
    },
    swat(stage: string) {
      catSwat(stage);
    },
    armOut(side: string, look?: { x: number; y: number; front?: boolean }, angry?: boolean) {
      wake();
      setCat(side === 'L' ? 'reachL' : 'reach', true);
      setCat('angry', !!angry);
      swatLook = look || null;
      poke();
    },
    armIn() {
      setCat('reach', false);
      setCat('reachL', false);
      swatLook = null;
      poke();
    },
    nono() {
      swatLook = { x: 159, y: 96, front: true };
      oneShot('nono', 950);
      setTimeout(() => {
        setCat('angry', false);
        swatLook = null;
      }, 1000);
    },
    swatAim(dx: number, dy: number) {
      const d = Math.hypot(dx, dy) || 1;
      swatLook = { x: 159 + (dx / d) * 300, y: 96 + (dy / d) * 300 };
      swatSide = dx < 0 ? 'reachL' : 'reach';
    },
    walkKit() {
      const c = catEl.cloneNode(true) as SVGSVGElement;
      for (const sel of ['#keyboard', '#pad', '#mouse', '#tomato', '#keyPop', '#zzz', 'ellipse[fill="url(#gSoftShadow)"]']) {
        c.querySelectorAll(sel).forEach((e) => e.remove());
      }
      c.querySelector('#head')?.removeAttribute('transform');
      c.querySelectorAll('.look').forEach((e) => e.removeAttribute('transform'));
      const r = catEl.getBoundingClientRect();
      return {
        svg: c.innerHTML,
        vars: document.documentElement.getAttribute('style') || '',
        coat: settings.coat,
        rect: { x: r.left, y: r.top, w: r.width, h: r.height },
        paws: { L: { x: P.L.x, y: P.L.y }, R: { x: P.R.x, y: P.R.y } },
      };
    },
  };

  // Fallback local mouse hover when running without external tracker events
  let lastLocalPointerSent = 0;
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!DESKTOP) {
        pointer = svgPoint(e.clientX, e.clientY);
        catMouseMove(e.clientX / innerWidth, e.clientY / innerHeight);
        wake();
      } else {
        window.PC?.look(e.clientX, e.clientY, true, e.clientX / Math.max(1, innerWidth), e.clientY / Math.max(1, innerHeight));
        const tNow = performance.now();
        if (tNow - lastLocalPointerSent >= 45) {
          lastLocalPointerSent = tNow;
          native({ type: 'pointerLocal', x: e.clientX, y: e.clientY, over: true });
        }
      }
    },
    { passive: true }
  );
  if (DESKTOP) {
    document.documentElement.addEventListener('pointerleave', () => {
      document.documentElement.classList.remove('hover');
      cursorOver = false;
      sendCursor();
      native({ type: 'pointerLocal', over: false });
    });
  }
  if (!DESKTOP) {
    window.addEventListener('pointerdown', (e) => {
      if (!(e.target as Element).closest('.catLayer .pattable')) catClick(e.button === 2 ? 1 : 0);
    });
    window.addEventListener('wheel', (e) => catScroll(e.deltaY), { passive: true });
  }
  document.addEventListener('keydown', (e) => {
    if (!DESKTOP && !e.repeat) catKey(e.code);
    wake();
    if (e.code !== 'Space') return;
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON' || t.tagName === 'SUMMARY')) return;
    if (!overlay.hidden) return;
    e.preventDefault();
    S.running ? pause() : start();
  });

  // ---------- loop ----------
  function tickMain() {
    const n = Date.now();
    if (S.running && n >= S.endAt) {
      complete(false);
      return;
    }
    if (S.running && S.mode === 'focus') {
      const ms = S.endAt - n;
      if (ms < 60000 && n - lastYawn > 14000) {
        lastYawn = n;
        oneShot('yawn', 2200);
        say(LINES.lastMin);
      } else if (ms >= 60000 && n - lastLine > 45000) {
        lastLine = n;
        say(restingLine());
      }
    }
    if (!S.running && n - lastActivity > 90000 && !has('sleep') && !document.documentElement.classList.contains('awake')) {
      setCat('sleep', true);
      say(LINES.sleepy);
    }
    render();
  }
  (function tickLoop() {
    tickMain();
    setTimeout(tickLoop, S.running ? 250 : 1000);
  })();

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && S.running) void keepAwake(true);
  });

  // ---------- cursor state ----------
  let cursorOver = false, cursorSent = '';
  function sendCursor() {
    if (!DESKTOP) return;
    const pressed = document.documentElement.classList.contains('grabbing');
    const key = `${cursorOver}|${pressed}`;
    if (key !== cursorSent) {
      cursorSent = key;
      native({ type: 'cursor', over: cursorOver || pressed, pressed });
    }
  }
  const press = (e: PointerEvent) => {
    if (onCat(e.target as Element | null)) {
      document.documentElement.classList.add('grabbing');
      sendCursor();
    }
  };
  const release = () => {
    document.documentElement.classList.remove('grabbing', 'carrying');
    sendCursor();
  };
  window.addEventListener('pointerdown', press, true);
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', release);

  applyCoat(settings.coat);
  applySize();
  desk.apply();
  applyNoteLook();
  renderPaws();
  renderToday();
  renderTask();
  if (S.remaining !== dur('focus')) S.remaining = S.length = dur('focus');
  render();
  scheduleBlink();
  scheduleTwitch();
  syncWalkKitSoon();
})();
