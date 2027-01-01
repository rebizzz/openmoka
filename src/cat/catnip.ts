// Catnip reaction: type "catnip" and the cat loses it.

import type { KeyEntry, NipParticle } from './data';
import { NIP_FACE, NIP_FX, NIP_LEAF } from './nip-art';
import { NIP_T, nipBack, nipClamp, nipInOut, nipKick, nipLerp, nipPulse, nipSm } from './nip-math';

export interface CatnipContext {
  catEl: SVGElement;
  catWrap: HTMLElement;
  head: Element;
  keys: Record<string, KeyEntry>;
  layerK: () => number;
  now: () => number;
  setCat: (cls: string, on: boolean) => void;
  touchBusy: (until: number) => void;
  nextFrame: (ms: number) => void;
  purrStart: () => void;
  purrStop: () => void;
  meow: (short: boolean) => void;
}

export function createCatnip(ctx: CatnipContext) {
  const SVGNS = 'http://www.w3.org/2000/svg';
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
  const nipWakeAt = () => (NIP.woke >= 0 ? NIP.woke : NIP_T.wake);
  const nipEnd = () => nipWakeAt() + NIP_T.wakeLen + 0.35;

  function nipBusy(code: string) {
    if (!nipOn()) return false;
    const tau = (ctx.now() - NIP.t0) / 1000;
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
    NIP.preT = ctx.now();
  }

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
    ctx.head.insertAdjacentHTML('beforeend', NIP_FACE);
    const fx = document.createElementNS(SVGNS, 'svg');
    fx.id = 'layerNip';
    fx.setAttribute('class', 'catLayer extra');
    fx.setAttribute('aria-hidden', 'true');
    const vb = ctx.catEl.getAttribute('viewBox');
    if (vb) fx.setAttribute('viewBox', vb);
    fx.setAttribute('overflow', 'visible');
    fx.innerHTML = NIP_FX;
    for (const [id, g] of [['nipLeaf', 'nipLeafG'], ['nipLeaf2', 'nipLeafG2']]) {
      const el = fx.querySelector('#' + id);
      if (el) {
        el.innerHTML = `<path d="M0 22 Q2 30 -1 36" fill="none" stroke="#2a2420" stroke-width="3" stroke-linecap="round"/><path d="${NIP_LEAF}" fill="url(#${g})" stroke="#2a2420" stroke-width="2.8" stroke-linejoin="round"/><path d="M0 21 Q1 0 0 -19 M0 8 L-8 1 M0 8 L8 1 M0 -4 L-6 -10 M0 -4 L6 -10" fill="none" stroke="#f3fbe2" stroke-width="2" stroke-linecap="round" opacity=".85"/>`;
      }
    }
    ctx.catWrap.append(fx);
    NIP.fx = fx;
  }

  function nipAdd(p: Partial<NipParticle> & { type: NipParticle['type']; t0: number; x: number; y: number; vx: number; vy: number; life: number }) {
    NIP.parts.push(Object.assign({ rot: 0, spin: 0, g: 0, drag: 1.2, s: 0.3, sway: 0, swayF: 1.4, fade: 0.35 }, p));
  }
  function nipPlan() {
    const T = NIP_T, r = Math.random, kb = Object.values(ctx.keys).filter((k) => k.y > 0);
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
    r.style.setProperty('--nip-k', ctx.layerK().toFixed(4));
    for (const k in v) r.style.setProperty(k, v[k]);
    NIP.dirty = true;
  }

  function nipStart(at = 0, hold = false) {
    nipSetup();
    if (nipOn()) nipStop();
    NIP.t0 = ctx.now() - (at || 0) * 1000;
    NIP.woke = -1;
    NIP.buf = '';
    NIP.pre = 0;
    NIP.hold = hold ? at : null;
    NIP.snd = {};
    nipPlan();
    document.documentElement.classList.add('nip', 'nip-gaze');
    ctx.setCat('sleep', false);
    ctx.setCat('pat', false);
    ctx.touchBusy(ctx.now() + 1000);
    ctx.nextFrame(0);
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
    ctx.purrStop();
    nipClear();
  }

  function nipFrame(t: number) {
    if (!nipOn()) {
      const age = (t - NIP.preT) / 1000;
      if (NIP.pre && age < 2) {
        nipApply(nipPrePose(age, NIP.pre));
        ctx.touchBusy(t + 300);
      } else if (NIP.dirty) nipClear();
      return;
    }
    const tau = NIP.hold != null ? NIP.hold : (t - NIP.t0) / 1000;
    if (tau > nipEnd()) {
      nipStop();
      return;
    }
    ctx.touchBusy(t + 300);
    const T = NIP_T, W = nipWakeAt();
    const once = (k: string, at: number, f: () => void) => {
      if (tau >= at && !NIP.snd[k]) {
        NIP.snd[k] = 1;
        if (tau - at < 0.5) f();
      }
    };
    once('mrrp', T.burst, () => ctx.meow(true));
    once('purr', T.bliss + 0.3, ctx.purrStart);
    once('nap', T.land, ctx.purrStop);
    once('wake', W + 0.3, () => ctx.meow(true));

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

  return { busy: nipBusy, watch: nipWatch, start: nipStart, stop: nipStop, frame: nipFrame, on: nipOn };
}
