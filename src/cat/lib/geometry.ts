// Pure SVG geometry helpers for the cat rig and hand-drawn stroke roughening.

export const f1 = (v: number) => v.toFixed(1);
export function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export interface Pt {
  x: number;
  y: number;
}
export function spline(pts: Pt[], closed: boolean) {
  const n = pts.length;
  const get = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = '';
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    d += ` C${f1(p1.x + (p2.x - p0.x) / 6)} ${f1(p1.y + (p2.y - p0.y) / 6)} ${f1(p2.x - (p3.x - p1.x) / 6)} ${f1(p2.y - (p3.y - p1.y) / 6)} ${f1(p2.x)} ${f1(p2.y)}`;
  }
  return d;
}
export function ribbon(pts: Pt[], w0: number, w1: number, jit?: number[]) {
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
export function roughen(el: SVGGeometryElement) {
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
export function roughenOpen(el: SVGGeometryElement, amp: number, seed: number) {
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
