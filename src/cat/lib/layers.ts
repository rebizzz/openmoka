import { f1, mulberry, ribbon, roughen, roughenOpen, type Pt } from './geometry';

const SVGNS = 'http://www.w3.org/2000/svg';
const $ = (id: string): HTMLElement | null => document.getElementById(id);

export const ARM_LEN = 110;

export function applyHandDrawn(catEl: SVGSVGElement, lyingEl: SVGSVGElement): void {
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
        dust.setAttribute('stroke-width', k ? '2.4' : '2.6');
        dust.setAttribute('opacity', '.18');
        el.before(dust);
        el.setAttribute('stroke-width', k ? '1.35' : '1.25');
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
}

export function createBreakTail(): { start: () => void } {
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
    const tail = {
      start() {
        if (calm.matches) {
          pose(0);
          return;
        }
        if (!raf) raf = requestAnimationFrame(loop);
      },
    };
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) tail.start();
    });
    return tail;
}

export function splitCatLayers(catEl: SVGSVGElement): void {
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

    // Silhouette outline: filter only the fur layers, so shadows and whiskers stay outside it.
    const shadows = mk('layerShadow');
    shadows.append(...Array.from(base.querySelectorAll(':scope > ellipse')));
    const whiskers = document.createElementNS(SVGNS, 'g');
    whiskers.setAttribute('pointer-events', 'none');
    whiskers.append(...Array.from(headG.querySelectorAll('#head > .whiskers')));
    eyesG.prepend(whiskers);
    const outline = document.createElement('div');
    outline.className = 'catOutline';
    tailL.before(shadows, outline);
    outline.append(tailL, base, head);
}
