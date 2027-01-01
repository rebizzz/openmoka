export interface AimPawArmOptions {
  scene: HTMLElement | null;
  catFrame: HTMLIFrameElement | null;
  targetEl: Element | null;
  svg: SVGSVGElement | null;
  outline: SVGPathElement | null;
  core: SVGPathElement | null;
  pawWrap: SVGGElement | null;
  targetOffsetX?: number;
  targetOffsetY?: number;
}

export interface PawArmGeometry {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  scale: number;
  dx: number;
  dy: number;
}

const easeInOutCubic = (u: number): number =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

function renderArmAt(opts: AimPawArmOptions, g: PawArmGeometry, ext: number, press = 0): void {
  const { svg, outline, core, pawWrap } = opts;
  if (!svg || !outline || !core || !pawWrap) return;
  const clamped = Math.max(0, Math.min(1.05, ext));
  const tipX = g.sx + (g.tx - g.sx) * clamped;
  const tipY =
    g.sy +
    (g.ty - g.sy) * clamped -
    Math.sin(Math.PI * Math.min(1, clamped)) * 24 * g.scale +
    press * 5 * g.scale;
  const dx = tipX - g.sx;
  const dy = tipY - g.sy;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(24 * g.scale, len * 0.05);
  const cx = g.sx + dx / 2 + (dy / len) * bow * Math.sign(dx || 1);
  const cy = g.sy + dy / 2 - (Math.abs(dx) / len) * bow;
  const d = `M ${g.sx.toFixed(1)} ${g.sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`;
  const deg = (Math.atan2(tipY - cy, tipX - cx) * 180) / Math.PI - 90;
  const pawScale = g.scale * (1 + 0.14 * Math.min(1, clamped)) * (1 + press * 0.08);
  outline.setAttribute('d', d);
  core.setAttribute('d', d);
  pawWrap.setAttribute(
    'transform',
    `translate(${tipX.toFixed(1)} ${tipY.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${pawScale.toFixed(3)})`
  );
  const op = ext <= 0.02 ? '0' : String(Math.min(1, ext * 6));
  svg.style.opacity = op;
}

/** Compute shoulder-to-target geometry using the same math as src/walk/walk.ts. */
export function aimPawArm(opts: AimPawArmOptions): PawArmGeometry {
  const fallback: PawArmGeometry = { sx: 0, sy: 0, tx: 180, ty: -220, scale: 0.6, dx: 180, dy: -220 };
  const { scene, catFrame, targetEl, svg } = opts;
  if (!scene || !catFrame || !targetEl || !svg) return fallback;

  const sceneRect = scene.getBoundingClientRect();
  const catRect = catFrame.getBoundingClientRect();
  const targetRect = targetEl.getBoundingClientRect();
  if (!sceneRect.width || !sceneRect.height || !targetRect.width || !catRect.width) return fallback;

  const scale = catRect.width / 316;
  const tx = targetRect.left - sceneRect.left + (opts.targetOffsetX ?? targetRect.width / 2);
  const ty = targetRect.top - sceneRect.top + (opts.targetOffsetY ?? targetRect.height / 2);
  const catCenterX = catRect.left - sceneRect.left + 156 * scale;
  const shoulderX = tx < catCenterX ? 141 : 179;
  const sx = catRect.left - sceneRect.left + (shoulderX - 2) * scale;
  const sy = catRect.top - sceneRect.top + 158 * scale;
  const limbW = 15 * scale;

  svg.setAttribute('viewBox', `0 0 ${sceneRect.width.toFixed(0)} ${sceneRect.height.toFixed(0)}`);
  svg.style.setProperty('--arm-core-w', `${limbW.toFixed(1)}px`);
  svg.style.setProperty('--arm-outline-w', `${(limbW + 2.2).toFixed(1)}px`);
  const g: PawArmGeometry = { sx, sy, tx, ty, scale, dx: tx - sx, dy: ty - sy };
  return g;
}

/** Smoothly animate the arm and paw together along the arc: reach, soft bap, hold, and humane retract. */
export function playPawArc(
  opts: AimPawArmOptions,
  callbacks: { onHit?: () => void; onDone?: () => void; reachMs?: number; holdMs?: number; retractMs?: number } = {}
): () => void {
  const { svg } = opts;
  if (!svg) return () => {};
  const reachMs = callbacks.reachMs ?? 600;
  const bapMs = 140;
  const holdMs = callbacks.holdMs ?? 280;
  const retractMs = callbacks.retractMs ?? 680;
  const geom = aimPawArm(opts);
  let raf = 0;
  let cancelled = false;
  let hitFired = false;
  const start = performance.now();
  svg.classList.add('js-arm');

  const tick = (now: number) => {
    if (cancelled) return;
    const t = now - start;
    if (t < reachMs) {
      renderArmAt(opts, geom, easeInOutCubic(t / reachMs), 0);
    } else if (t < reachMs + bapMs) {
      const u = (t - reachMs) / bapMs;
      renderArmAt(opts, geom, 1, Math.sin(Math.PI * u));
    } else if (t < reachMs + bapMs + holdMs) {
      if (!hitFired) {
        hitFired = true;
        callbacks.onHit?.();
      }
      renderArmAt(opts, geom, 1, 0);
    } else if (t < reachMs + bapMs + holdMs + retractMs) {
      if (!hitFired) {
        hitFired = true;
        callbacks.onHit?.();
      }
      const u = (t - reachMs - bapMs - holdMs) / retractMs;
      renderArmAt(opts, geom, 1 - easeInOutCubic(u), 0);
    } else {
      renderArmAt(opts, geom, 0, 0);
      svg.style.opacity = '0';
      callbacks.onDone?.();
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  renderArmAt(opts, geom, 0, 0);
  raf = requestAnimationFrame(tick);
  return () => {
    cancelled = true;
    if (raf) cancelAnimationFrame(raf);
    svg.style.opacity = '0';
  };
}
