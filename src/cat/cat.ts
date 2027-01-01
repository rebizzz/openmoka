import {
  IS_DESKTOP,
  loadStore,
  onCatCommand,
  onCatInput,
  sendPc,
  type CatCommand,
  type CatInput,
} from '../shared/bridge';
import { ALIAS, COATS, LINES, type KeyEntry } from './data';
import { createCatAudio } from './lib/audio';
import { anyKey, buildKeyboard, keyLabel } from './lib/keyboard';
import { applyHandDrawn, ARM_LEN, createBreakTail, splitCatLayers } from './lib/layers';
import { createCatnip } from './catnip';
import { createDesk, isDeskKey, isDeskValue } from './desk';
import { createOverlay } from './overlay';
import { createPatter } from './pat';
import { createTask, type TaskState, type TaskSettings } from './task';

void (async () => {
  const $ = (id: string): HTMLElement | null => document.getElementById(id);

  const catEl = $('cat') as unknown as SVGSVGElement;
  const lyingEl = $('lyingCat') as unknown as SVGSVGElement;
  window.MOKA_SPRITES?.mountCatStage(catEl, lyingEl);

  const DESKTOP = IS_DESKTOP;
  const params = new URLSearchParams(location.search);
  const EMBED = !DESKTOP && params.get('embed') === '1';
  if (DESKTOP) document.documentElement.classList.add('desktop');
  else if (EMBED) document.documentElement.classList.add('embed');
  if (!DESKTOP && params.get('awake') !== null) document.documentElement.classList.add('awake');

  const initialStore = DESKTOP ? await loadStore() : {};
  const store = {
    get<T>(k: string, d: T): T {
      try {
        if (DESKTOP) {
          return k in initialStore ? (JSON.parse(initialStore[k]) as T) : d;
        }
        if (EMBED) return d;
        const v = localStorage.getItem(k);
        return v == null ? d : (JSON.parse(v) as T);
      } catch {
        return d;
      }
    },
    set(k: string, v: unknown) {
      if (EMBED) return;
      try {
        const j = JSON.stringify(v);
        if (DESKTOP) {
          initialStore[k] = j;
          sendPc({ type: 'save', key: k, value: j });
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
    theme: string;
  }

  const settings: SettingsMap = Object.assign(
    {
      focus: 25, short: 5, long: 15, every: 4,
      size: 'medium', coat: 'black', kb: 'classic', mouse: 'classic', clock: 'classic',
      takeover: true, sound: true, auto: false, keypop: false, taskNote: 'on',
      note: 'classic', noteColor: 'yellow', headwear: '', eyewear: '', neckwear: '',
      cursor: 'mochi', theme: 'paper',
    },
    store.get<Partial<SettingsMap>>('pc-settings', {})
  );
  const clampSetting = (key: 'focus' | 'short' | 'long' | 'every', min: number, max: number, fallback: number) => {
    const n = Number(settings[key]);
    settings[key] = Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  };
  clampSetting('focus', 1, 120, 25);
  clampSetting('short', 1, 60, 5);
  clampSetting('long', 1, 90, 15);
  clampSetting('every', 2, 8, 4);
  if (!['small', 'medium', 'large'].includes(String(settings.size))) settings.size = 'medium';
  if (!['paper', 'midnight', 'ocean'].includes(String(settings.theme))) settings.theme = 'paper';
  if (!['on', 'off'].includes(String(settings.taskNote))) settings.taskNote = 'on';

  const todayKey = new Date().toDateString();
  const storedToday = store.get<{ date: string; count: number; minutes: number } | null>('pc-today', null);
  const today = !storedToday || storedToday.date !== todayKey
    ? { date: todayKey, count: 0, minutes: 0 }
    : storedToday;

  const dayISO = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const history: Record<string, { count: number; minutes: number }> = store.get('pc-history', {});
  if (today.count && !history[dayISO()]) history[dayISO()] = { count: today.count, minutes: today.minutes };

  const storedLog = store.get<unknown>('pc-log', []);
  const log = Array.isArray(storedLog) ? (storedLog as TaskState['log']) : [];
  const storedTodos = store.get<unknown>('pc-todos', []);
  const todos = Array.isArray(storedTodos) ? (storedTodos as TaskState['todos']) : [];
  const taskState: TaskState = {
    today,
    task: String(store.get('pc-task', '') || ''),
    log,
    ask: store.get('pc-ask', null),
    todos,
    credited: 0,
  };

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
  const { audio, chime, meow, purrStart, purrStop } = createCatAudio(() => settings.sound);
  // ---------- wake lock ----------
  let lock: WakeLockSentinel | null = null;
  let wantAwake = false;
  async function keepAwake(on: boolean) {
    wantAwake = on;
    try {
      if (on && !lock && navigator.wakeLock) {
        const requested = await navigator.wakeLock.request('screen');
        if (!wantAwake) {
          await requested.release().catch(() => {});
          return;
        }
        lock = requested;
        requested.addEventListener('release', () => {
          if (lock === requested) lock = null;
        });
      } else if (!on && lock) {
        const current = lock;
        lock = null;
        await current.release();
      }
    } catch {
      if (!on || !wantAwake) lock = null;
    }
  }

  // ---------- keyboard model ----------
  const keys: Record<string, KeyEntry> = {};
  buildKeyboard(keys);
  applyHandDrawn(catEl, lyingEl);
  const napTail = createBreakTail();
  splitCatLayers(catEl);
  // ---------- cat ----------
  const catWrap = $('catWrap')!, bubble = $('bubble')!;
  let bubbleTimer: ReturnType<typeof setTimeout> | null = null;
  let bubbleHideTimer: ReturnType<typeof setTimeout> | null = null;
  let lastActivity = Date.now(), lastYawn = 0, lastLine = 0, lastKbSoundAt = 0;
  function say(text: string, ms?: number) {
    if (bubbleHideTimer) clearTimeout(bubbleHideTimer);
    bubble.classList.add('fade');
    setTimeout(() => {
      bubble.textContent = text;
      bubble.classList.remove('fade');
    }, 160);
    if (bubbleTimer) clearTimeout(bubbleTimer);
    if (ms) bubbleTimer = setTimeout(() => say(restingLine()), ms);
    bubbleHideTimer = setTimeout(() => bubble.classList.add('fade'), ms ? ms + 2600 : 4200);
  }
  function restingLine() {
    if (S.mode === 'focus') {
      if (!S.running) return S.remaining === S.length ? LINES.ready : LINES.paused;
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
      if (!document.hidden && !has('sleep') && settings.eyewear !== 'shades') oneShot('blink', 140);
      scheduleBlink();
    }, 2400 + Math.random() * 4000);
  }
  function scheduleTwitch() {
    setTimeout(() => {
      if (!document.hidden) oneShot('twitch', 220);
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
    nextFrame(0);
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
    if (nip.busy(code)) return;
    if (napping()) {
      if (!has('twitch')) oneShot('twitch', 300);
      return;
    }
    if (DESKTOP && performance.now() - lastKbSoundAt >= 28) {
      lastKbSoundAt = performance.now();
      sendPc({ type: 'keyboardSound' });
    }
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
    nip.watch(code);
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
    nip.frame(t);
    if (!still && !(sleeping && pt > busyUntil + 4000)) nextFrame(iv);
  }
  requestAnimationFrame(frame);

  const nip = createCatnip({
    catEl, catWrap, head, keys, layerK, now, setCat,
    touchBusy: (until) => {
      busyUntil = Math.max(busyUntil, until);
    },
    nextFrame,
    purrStart, purrStop, meow,
  });

  let throughSent: boolean | null = false;
  const emptyAt = (el: Element | null) =>
    !el ||
    el === document.documentElement ||
    el === document.body ||
    (el.tagName === 'svg' && (el.classList.contains('catLayer') || el.id === 'lyingCat')) ||
    el.matches('main.app, section.stage, #catWrap');
  const onCat = (el: Element | null) => !!(el && el.closest && el.tagName !== 'svg' && el.closest('.catLayer, #lyingCat'));

  const { makePattable } = createPatter({
    desktop: DESKTOP,
    onCat,
    purrStart,
    purrStop,
    sendPc,
  });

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
    (e) => {
      const target = e.target as Element | null;
      return !!(target && (target.closest('.pattable') || (target instanceof SVGElement && target.tagName !== 'svg')));
    }
  );

  // ---------- coat & accessories ----------
  let kitTimer: ReturnType<typeof setTimeout> | null = null;
  function syncWalkKitSoon() {
    if (!DESKTOP) return;
    if (kitTimer) clearTimeout(kitTimer);
    kitTimer = setTimeout(() => {
      if (window.PC?.walkKit) sendPc({ type: 'walkKit', kit: window.PC.walkKit() });
    }, 30);
  }

  function applyCoat(key: string) {
    const c = COATS[key] || COATS.black;
    settings.coat = COATS[key] ? key : 'black';
    document.documentElement.dataset.coat = settings.coat;
    const r = document.documentElement.style;
    for (const [p, v] of Object.entries(c)) {
      if (p === 'name') continue;
      r.setProperty('--c-' + p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), String(v));
    }
    document.querySelectorAll('.coat').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.coat === settings.coat)));
    syncWalkKitSoon();
  }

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

  const desk = createDesk(settings);

  // ---------- timer ----------
  const timeEl = $('time')!, overlay = $('overlay')!;
  function save() {
    store.set('pc-settings', settings);
    store.set('pc-today', taskState.today);
    store.set('pc-cycle', S.cycle);
  }
  let lastState = '';
  const setText = (el: Element | null, v: string) => {
    if (el && el.textContent !== v) el.textContent = v;
  };
  function render() {
    const ms = left();
    if (!EMBED) {
      setText(timeEl, fmt(ms));
      setText($('clockText'), fmt(ms));
      $('clockBar')?.setAttribute('width', (Math.max(0, Math.min(1, ms / (S.length || 1))) * 44).toFixed(2));
    }
    taskApi.renderNoteProgress();
    setText($('ovTime'), fmt(ms));
    setText($('ovToggle'), S.running ? 'Pause' : 'Resume');
    if (!overlay.hidden) {
      const bar = $('ovBar');
      if (bar) bar.style.width = (Math.max(0, Math.min(1, ms / (S.length || 1))) * 100).toFixed(2) + '%';
    }
    if (document.body.dataset.mode !== S.mode) document.body.dataset.mode = S.mode;
    const title = S.running || ms !== S.length ? `${fmt(ms)} ${S.mode === 'focus' ? 'Focus' : 'Break'} · OpenMoka` : 'OpenMoka';
    if (document.title !== title) document.title = title;
    const showOv = S.mode !== 'focus' && settings.takeover && (S.running || !overlay.hidden);
    const siteNap = document.documentElement.classList.contains('site-nap');
    if (showOv && overlay.hidden) {
      if (DESKTOP) {
        sendPc({ type: 'through', on: false });
        sendPc({ type: 'expand' });
      }
      throughSent = null;
      document.documentElement.classList.add('expanded');
      overlayApi.open();
      napTail.start();
    }
    if (!showOv && !overlay.hidden && !siteNap) {
      if (DESKTOP) sendPc({ type: 'through', on: false });
      overlay.hidden = true;
      document.documentElement.classList.remove('expanded');
      throughSent = null;
      overlayApi.close();
      if (DESKTOP) sendPc({ type: 'compact' });
    }
    document.documentElement.classList.toggle('running', S.running);
    if (DESKTOP) {
      const st = {
        type: 'state' as const,
        time: fmt(ms),
        mode: S.mode,
        running: S.running,
        fresh: !S.running && ms === S.length,
        total: Math.round(S.length / 1000),
      };
      const j = JSON.stringify(st);
      if (j !== lastState) {
        lastState = j;
        sendPc(st);
      }
    }
  }

  // ---------- tomato kitchen timer ----------
  const tomato = $('tomato')!;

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
  let noNoClip: HTMLAudioElement | null = null;
  function noNo() {
    try {
      if (!settings.sound) return;
      if (!noNoClip) {
        noNoClip = new Audio('nono.mp3');
        noNoClip.preload = 'auto';
        noNoClip.volume = 0.8;
      }
      noNoClip.currentTime = 0;
      noNoClip.play().catch(() => {});
    } catch {}
  }
  let swatCalmTimer: ReturnType<typeof setTimeout> | null = null;
  function calmSwatLater(ms: number) {
    if (swatCalmTimer) clearTimeout(swatCalmTimer);
    swatCalmTimer = setTimeout(() => {
      swatCalmTimer = null;
      setCat('angry', false);
      if (!has('reach') && !has('reachL')) swatLook = null;
    }, ms);
  }
  function catSwat(stage: string) {
    wake();
    if (stage === 'warn') {
      if (swatCalmTimer) {
        clearTimeout(swatCalmTimer);
        swatCalmTimer = null;
      }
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
      setCat('angry', true);
      if (settings.sound) noNo();
      calmSwatLater(3800);
    } else if (stage === 'back') {
      setCat(swatSide, false);
      swatLook = { x: 159, y: 96, front: true };
      oneShot('nono', 950);
      setCat('angry', true);
      if (settings.sound) noNo();
      calmSwatLater(1100);
    } else {
      if (swatCalmTimer) {
        clearTimeout(swatCalmTimer);
        swatCalmTimer = null;
      }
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
    if (EMBED) return;
    mins = Math.max(1, Math.min(120, mins));
    if (mins === Math.round(left() / 60000)) return;
    if (S.running) pause();
    tick();
    P.R.lift = 3;
    applySetting(S.mode === 'focus' ? 'focus' : S.mode === 'short' ? 'short' : 'long', mins);
    S.remaining = S.length = mins * 60000;
    tomatoGazeUntil = performance.now() + 900;
    render();
  }
  tomato.addEventListener('pointerdown', (e) => {
    if (EMBED) return;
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
    if (EMBED || !wind) return;
    const dy = wind.y - e.clientY;
    if (Math.abs(dy) > 4) wind.moved = true;
    if (!wind.moved) return;
    setMins(wind.startMin + Math.round(dy / 8));
  });
  let wheelAcc = 0, wheelSay: ReturnType<typeof setTimeout> | number = 0;
  tomato.addEventListener(
    'wheel',
    (e) => {
      if (EMBED) return;
      e.preventDefault();
      wheelAcc += -e.deltaY;
      const steps = Math.trunc(wheelAcc / 12);
      if (!steps) return;
      wheelAcc -= steps * 12;
      setMins(Math.round(left() / 60000) + steps);
      clearTimeout(wheelSay);
      wheelSay = setTimeout(() => say(`${fmt(S.remaining)} on the clock. Click it to start.`, 2400), 500);
    },
    { passive: false }
  );
  tomato.addEventListener('pointerup', () => {
    if (EMBED || !wind) return;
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
    if (EMBED) return;
    setMode(S.mode);
    tomato.classList.remove('knocked');
    say('Reset. Drag me up or down, or click to start.', 2200);
  });

  function start() {
    audio();
    if (S.running) return;
    if (S.mode === 'focus' && taskState.ask != null) taskApi.setAsk(null);
    if (S.mode === 'focus' && S.remaining >= S.length) {
      taskState.credited = 0;
      taskApi.promptTask();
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
  let knockTimer: ReturnType<typeof setTimeout> | null = null;
  function clearKnock() {
    if (knockTimer) {
      clearTimeout(knockTimer);
      knockTimer = null;
    }
    tomato.classList.remove('ringing');
  }
  function pause() {
    if (!S.running) return;
    S.remaining = Math.max(0, S.endAt - Date.now());
    S.running = false;
    clearKnock();
    void keepAwake(false);
    say(restingLine());
    render();
  }
  function setMode(m: 'focus' | 'short' | 'long') {
    S.mode = m;
    S.running = false;
    S.remaining = S.length = dur(m);
    clearKnock();
    tomato.classList.remove('knocked', 'ringing', 'tapped');
    void keepAwake(false);
    render();
  }
  function complete(skipped: boolean) {
    if (S.mode === 'focus') {
      if (!skipped) {
        if (taskState.today!.date !== new Date().toDateString()) {
          taskState.today = { date: new Date().toDateString(), count: 0, minutes: 0 };
        }
        S.cycle++;
        taskState.today!.count++;
        taskState.today!.minutes += Math.max(1, Math.round(S.length / 60000));
        history[dayISO()] = { count: taskState.today!.count, minutes: taskState.today!.minutes };
        const cutoff = dayISO(new Date(Date.now() - 366 * 864e5));
        for (const k of Object.keys(history)) if (k < cutoff) delete history[k];
        store.set('pc-history', history);
        taskApi.logSession();
      }
      const next = !skipped && S.cycle % settings.every === 0 ? 'long' : 'short';
      setMode(next);
      chime();
      clearKnock();
      tomato.classList.add('ringing');
      knockTimer = setTimeout(() => {
        knockTimer = null;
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
    render();
  }

  const taskApi = createTask({
    desktop: DESKTOP,
    $,
    storeSet: (key, value) => store.set(key, value),
    settings: settings as unknown as TaskSettings,
    S,
    left,
    dayISO,
    say,
    sendPc,
    overlay,
    catWrap,
    state: taskState,
  });

  const overlayApi = createOverlay({
    $,
    overlay,
    lyingEl,
    settings,
    mode: () => S.mode,
    running: () => S.running,
    meow,
    complete,
    toggleTimer: () => (S.running ? pause() : start()),
    makePattable,
  });

  // ---------- settings ----------
  const fields: Record<string, [string, number, number]> = { setFocus: ['focus', 1, 120], setShort: ['short', 1, 60], setLong: ['long', 1, 90], setEvery: ['every', 2, 8] };
  const toggles: Record<string, string> = { setTakeover: 'takeover', setSound: 'sound', setAuto: 'auto', setKeyPop: 'keypop' };
  const SIZES: Record<string, number> = { small: 0.8, medium: 1, large: 1.25 };
  const applySize = () => {
    kCache = 0;
    P.L.pawT = P.L.armTr = P.R.pawT = P.R.armTr = '';
    document.documentElement.style.setProperty('--catScale', String(SIZES[settings.size] || 1));
    syncWalkKitSoon();
    nextFrame(0);
  };
  const THEMES = ['paper', 'midnight', 'ocean'];
  const applyTheme = () => {
    const theme = THEMES.includes(settings.theme) ? settings.theme : 'paper';
    settings.theme = theme;
    document.documentElement.dataset.theme = theme;
  };

  function applySetting(key: string, value: unknown) {
    if (key === 'theme') {
      if (THEMES.includes(String(value))) {
        settings.theme = String(value);
        applyTheme();
        save();
        render();
      }
      return;
    }
    if (key === 'note') {
      if (['classic', 'hand', 'pin', 'progress', 'stack'].includes(String(value))) {
        settings.note = String(value);
        taskApi.applyNoteLook();
        taskApi.renderTask();
        save();
      }
      return;
    }
    if (key === 'taskNote') {
      if (value === 'on' || value === 'off') {
        settings.taskNote = value;
        if (value === 'off') taskApi.hideNote();
        taskApi.renderTask();
        save();
      }
      return;
    }
    if (key === 'noteColor') {
      if (['yellow', 'pink', 'mint', 'blue', 'peach'].includes(String(value))) {
        settings.noteColor = String(value);
        taskApi.applyNoteLook();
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
    if (isDeskKey(key)) {
      if (isDeskValue(key, value)) {
        settings[key] = String(value);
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
      const currentKey = S.mode === 'focus' ? 'focus' : S.mode === 'short' ? 'short' : 'long';
      if (!S.running && key === currentKey) S.remaining = S.length = dur(S.mode);
    } else {
      const t = Object.entries(toggles).find(([, k]) => k === key);
      if (!t) return;
      settings[key] = !!value;
      const el = $(t[0]) as HTMLInputElement | null;
      if (el) el.checked = !!value;
      if (key === 'sound' && !value) purrStop();
    }
    save();
    render();
  }

  // Time bar drag (with smooth Linux dragDelta fallback) and click-to-toggle
  let timeDragging = false;
  let timeDragStarted = false;
  let timeStartX = 0, timeStartY = 0;
  let timeDragRaf = 0, timeDx = 0, timeDy = 0;
  let timeLastScreenX = 0, timeLastScreenY = 0;
  const resetTimeDrag = () => {
    timeDx = timeDy = 0;
    if (timeDragRaf) {
      cancelAnimationFrame(timeDragRaf);
      timeDragRaf = 0;
    }
  };
  $('time')?.addEventListener('pointerdown', (e) => {
    if (!DESKTOP) return;
    const pe = e as PointerEvent;
    if (pe.button !== 0) return;
    timeDragging = true;
    timeDragStarted = false;
    timeStartX = pe.clientX;
    timeStartY = pe.clientY;
    timeLastScreenX = pe.screenX;
    timeLastScreenY = pe.screenY;
    resetTimeDrag();
    try {
      $('time')?.setPointerCapture(pe.pointerId);
    } catch {}
  });
  $('time')?.addEventListener('pointermove', (e) => {
    if (!timeDragging || !DESKTOP) return;
    const pe = e as PointerEvent;
    const screenDx = pe.screenX - timeLastScreenX;
    const screenDy = pe.screenY - timeLastScreenY;
    timeLastScreenX = pe.screenX;
    timeLastScreenY = pe.screenY;
    const stepX = typeof pe.movementX === 'number' && (pe.movementX !== 0 || pe.movementY !== 0) ? pe.movementX : screenDx;
    const stepY = typeof pe.movementY === 'number' && (pe.movementX !== 0 || pe.movementY !== 0) ? pe.movementY : screenDy;
    if (!timeDragStarted) {
      if (Math.hypot(pe.clientX - timeStartX, pe.clientY - timeStartY) <= 5) return;
      timeDragStarted = true;
      resetTimeDrag();
      document.documentElement.classList.add('carrying', 'grabbing');
      sendPc({ type: 'drag', on: true });
      return;
    }
    timeDx += stepX;
    timeDy += stepY;
    if (timeDragRaf) return;
    timeDragRaf = requestAnimationFrame(() => {
      timeDragRaf = 0;
      const dx = Math.round(timeDx), dy = Math.round(timeDy);
      timeDx = timeDy = 0;
      if (timeDragging && timeDragStarted && (dx !== 0 || dy !== 0)) {
        sendPc({ type: 'dragDelta', dx, dy });
      }
    });
  });
  const endTimeDrag = (cancelled: boolean) => {
    if (!timeDragging) return;
    timeDragging = false;
    const wasDrag = timeDragStarted;
    timeDragStarted = false;
    resetTimeDrag();
    document.documentElement.classList.remove('carrying', 'grabbing');
    if (wasDrag && DESKTOP) sendPc({ type: 'drag', on: false });
    if (!cancelled && !wasDrag) {
      if (S.running) pause();
      else start();
    }
  };
  window.addEventListener('pointerup', () => endTimeDrag(false));
  window.addEventListener('pointercancel', () => endTimeDrag(true));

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
    setTask: taskApi.setTask,
    answerTask: taskApi.answerTask,
    todo: taskApi.todo,
    quickAdd: taskApi.quickAdd,
    done() {
      if (taskState.ask != null && taskState.log.some((e) => e.at === taskState.ask)) taskApi.answerTask(true);
      else if (taskState.task) taskApi.finishTaskNow();
      else say('No task to finish yet.', 2200);
    },
    look(x: number, y: number, inside: boolean, nx?: number, ny?: number) {
      pokeLook();
      pointer = svgPoint(x, y);
      const el = inside ? document.elementFromPoint(x, y) : null;
      if (nx != null && ny != null) catMouseMove(nx, ny);
      document.documentElement.classList.toggle('hover', !!inside);
      const through =
        overlay.hidden &&
        !!inside &&
        emptyAt(el) &&
        !taskApi.isEditing() &&
        !document.documentElement.classList.contains('carrying');
      if (through !== throughSent) {
        throughSent = through;
        sendPc({ type: 'through', on: through });
      }
      const onNote = inside ? taskApi.noteAt(x, y) : null;
      taskApi.setMiniHover(onNote);
      wake(true);
    },
    key(code: string) {
      poke();
      catKey(code);
    },
    catnip(at?: number, hold?: boolean) {
      poke();
      nip.start(at || 0, !!hold);
    },
    catnipStop() {
      nip.stop();
    },
    yawn() {
      oneShot('yawn', 2200);
    },
    sleep(on: boolean) {
      setCat('sleep', !!on);
    },
    napMode(on: boolean) {
      document.documentElement.classList.toggle('site-nap', !!on);
      overlay.hidden = !on;
      if (on) {
        setCat('sleep', true);
        napTail.start();
      } else {
        setCat('sleep', false);
      }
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

  function handleCatCommand(command: CatCommand): void {
    const pc = window.PC;
    if (!pc) return;
    switch (command.type) {
      case 'toggleTimer':
        pc.toggle();
        break;
      case 'resetTimer':
        pc.reset();
        break;
      case 'skipTimer':
        pc.skip();
        break;
      case 'setMode':
        pc.mode(command.mode);
        break;
      case 'quickAdd':
        pc.quickAdd();
        break;
      case 'done':
        pc.done();
        break;
      case 'set':
        applySetting(command.key, command.value);
        break;
      case 'coat':
        applyCoat(command.coat);
        save();
        render();
        break;
      case 'accessory':
        accessory(command.slot, command.value);
        break;
      case 'preset':
        applySetting('focus', command.focus);
        applySetting('short', command.short);
        applySetting('long', command.long);
        break;
      case 'setTask':
        taskApi.setTask(command.task);
        break;
      case 'answerTask':
        taskApi.answerTask(command.done);
        break;
      case 'todo':
        taskApi.todo(command.todo);
        break;
      case 'swat':
        catSwat(command.stage);
        break;
      case 'swatAim':
        pc.swatAim(command.dx, command.dy);
        break;
      case 'catnip':
        pc.catnip();
        break;
    }
  }

  function handleCatInput(batch: CatInput[]): void {
    const pc = window.PC;
    if (!pc) return;
    for (const event of batch) {
      switch (event.type) {
        case 'key':
          pc.key(event.code);
          break;
        case 'click':
          pc.click(event.btn);
          break;
        case 'scroll':
          pc.scroll(event.dir);
          break;
        case 'look':
          pc.look(event.x, event.y, event.inside, event.nx, event.ny);
          break;
      }
    }
  }

  let unlistenCat: Array<() => void> = [];
  try {
    unlistenCat = await Promise.all([
      onCatCommand(handleCatCommand),
      onCatInput(handleCatInput),
    ]);
  } catch (err) {
    console.error('cat command listener failed', err);
  }
  window.addEventListener('pagehide', () => {
    for (const off of unlistenCat) off();
  });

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
          sendPc({ type: 'pointerLocal', x: e.clientX, y: e.clientY, over: true });
        }
      }
    },
    { passive: true }
  );
  if (DESKTOP) {
    document.documentElement.addEventListener('pointerleave', () => {
      document.documentElement.classList.remove('hover');
      sendPc({ type: 'pointerLocal', over: false });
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
    if (e.code !== 'Space' || EMBED || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const t = e.target as HTMLElement | null;
    if (
      t &&
      (t.closest('input, textarea, button, summary, select, a, [contenteditable="true"], [role="button"]'))
    ) return;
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

  const press = (e: PointerEvent) => {
    if (onCat(e.target as Element | null)) {
      document.documentElement.classList.add('grabbing');
    }
  };
  const release = () => {
    document.documentElement.classList.remove('grabbing', 'carrying');
  };
  window.addEventListener('pointerdown', press, true);
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', release);

  document.documentElement.dataset.cursor = 'mochi';
  applyCoat(settings.coat);
  applySize();
  applyTheme();
  desk.apply();
  taskApi.applyNoteLook();
  taskApi.renderTask();
  if (S.remaining !== dur('focus')) S.remaining = S.length = dur('focus');
  render();
  scheduleBlink();
  scheduleTwitch();
  syncWalkKitSoon();
})();

