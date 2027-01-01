import { onWalkCommand, sendWalk, type WalkCommand, type WalkKit, type WalkPoint } from '../shared/bridge';

interface Point {
  x: number;
  y: number;
}

interface TimelineStep {
  d: number;
  f: (u: number) => void;
  end?: () => void;
}

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el;
};

const f1 = (v: number): string => v.toFixed(1);
const easeInOutCubic = (u: number): number =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

let scale = 1;
let anchor: Point | null = null;
let active = false;
let runToken = 0;
let lastRender: { shoulder: Point; target: Point; ext: number; bap: number } | null = null;

/** Apply the cat's coat colors directly to the overlay shapes. WebKitGTK does not resolve
 * CSS custom properties in SVG inline styles here, which left the reach arm missing/black. */
function applyVars(vars: string | undefined): void {
  const values = new Map<string, string>();
  if (vars) {
    for (const part of vars.split(';')) {
      const i = part.indexOf(':');
      if (i <= 0) continue;
      const name = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      if (name.startsWith('--') && value) values.set(name, value);
    }
  }
  const leg = values.get('--c-leg') || '#141318';
  const paw = values.get('--c-paw') || leg;
  const sheen = values.get('--c-sheen') || 'rgba(255,255,255,.14)';
  const isLight = /^#(f|e|d)/i.test(leg) || /^#(f|e|d)/i.test(paw);
  const edge = isLight ? 'rgba(42,36,32,.22)' : 'transparent';
  $('limbOutline').setAttribute('stroke', edge);
  $('limb').setAttribute('stroke', leg);
  $('limbHi').setAttribute('stroke', sheen);
  $('pawPath').setAttribute('fill', paw);
  $('pawPath').setAttribute('stroke', edge);
  $('pawToe').setAttribute('stroke', sheen);
  const root = document.documentElement.style;
  for (const [name, value] of values) root.setProperty(name, value);
}

/** Wait until the overlay is actually visible and has had a frame to paint before the
 * paw timeline starts, so the hit frame never fires on an unmapped window. */
function waitForShown(): Promise<void> {
  return new Promise((resolve) => {
    const deadline = performance.now() + 400;
    let timer = 0;
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      const fallback = setTimeout(resolve, 80);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          clearTimeout(fallback);
          resolve();
        })
      );
    };
    const onVisibility = (): void => {
      if (document.visibilityState === 'visible') finish();
    };
    const waitVisible = (): void => {
      if (settled) return;
      if (document.visibilityState === 'visible' || performance.now() >= deadline) {
        finish();
        return;
      }
      timer = window.setTimeout(waitVisible, Math.max(0, deadline - performance.now()));
    };
    document.addEventListener('visibilitychange', onVisibility);
    waitVisible();
  });
}

function renderArm(shoulder: Point, target: Point, ext: number, bap = 0): void {
  lastRender = { shoulder, target, ext, bap };
  const start = anchor || shoulder;
  const tip = {
    x: start.x + (target.x - start.x) * ext,
    y:
      start.y +
      (target.y - start.y) * ext -
      Math.sin(Math.PI * Math.min(1, ext)) * 30 * scale +
      bap * 6 * scale,
  };
  const dx = tip.x - shoulder.x;
  const dy = tip.y - shoulder.y;
  const len = Math.hypot(dx, dy) || 1;
  const arc = Math.min(25 * scale, len * 0.05);
  const ctrl = {
    x: shoulder.x + dx / 2 + (dy / len) * arc * Math.sign(dx || 1),
    y: shoulder.y + dy / 2 - (Math.abs(dx) / len) * arc,
  };
  const path = `M${f1(shoulder.x)} ${f1(shoulder.y)} Q${f1(ctrl.x)} ${f1(ctrl.y)} ${f1(tip.x)} ${f1(tip.y)}`;
  const width = 15 * scale;
  $('limbOutline').setAttribute('d', path);
  $('limbOutline').setAttribute('stroke-width', f1(width + 2.2));
  $('limb').setAttribute('d', path);
  $('limb').setAttribute('stroke-width', f1(width));
  $('limbHi').setAttribute('d', path);
  $('limbHi').setAttribute('stroke-width', '0');
  $('limbHi').setAttribute(
    'transform',
    `translate(${f1(-width * 0.25)} ${f1(-width * 0.25)})`
  );

  const deg = (Math.atan2(tip.y - ctrl.y, tip.x - ctrl.x) * 180) / Math.PI - 90;
  const g = Math.max(0, Math.min(1.1, ext));
  const s = scale * (1 + 0.15 * g) * (1 + bap * 0.08);
  $('paw').setAttribute(
    'transform',
    `translate(${f1(tip.x)} ${f1(tip.y)}) rotate(${deg.toFixed(1)}) scale(${s.toFixed(3)})`
  );
}

function runTimeline(steps: TimelineStep[], token: number): void {
  let idx = 0;
  let start = performance.now();
  const tick = (now: number): void => {
    if (token !== runToken) return;
    let u = (now - start) / 1000 / steps[idx].d;
    while (u >= 1) {
      steps[idx].f(1);
      steps[idx].end?.();
      if (token !== runToken) return;
      start += steps[idx].d * 1000;
      if (++idx >= steps.length) return;
      u = (now - start) / 1000 / steps[idx].d;
    }
    steps[idx].f(Math.max(0, u));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function startWalk(
  from: WalkPoint,
  target: WalkPoint,
  kit: WalkKit,
  gentle: boolean,
  win: WalkPoint,
  fast?: boolean
): void {
  const token = ++runToken;
  active = true;
  lastRender = null;
  applyVars(kit.vars);
  let shoulder: Point = { ...from };
  if (kit.rect && kit.paws) {
    scale = kit.rect.w / 316;
    const cx = win.x + kit.rect.x + 156 * scale;
    const sx = target.x < cx ? 141 : 179;
    shoulder = {
      x: win.x + kit.rect.x + (sx - 2) * scale,
      y: win.y + kit.rect.y + 158 * scale,
    };
    const pw = kit.paws[sx === 141 ? 'L' : 'R'];
    anchor = {
      x: win.x + kit.rect.x + (pw.x - 2) * scale,
      y: win.y + kit.rect.y + pw.y * scale,
    };
  } else {
    scale = 1;
    anchor = null;
  }
  const F = fast ? 0.4 : 1;
  const hold = (gentle ? 1.4 : 0.25) * F;
  let hitSent = false;

  void waitForShown().then(() => {
    if (token !== runToken) return;
    renderArm(shoulder, target, 0);
    $('arm').setAttribute('opacity', '1');
    sendWalk({ type: 'left' });

    runTimeline(
      [
        { d: 0.62 * F, f: (u) => renderArm(shoulder, target, easeInOutCubic(u)) },
        {
          d: 0.12 * Math.min(1, F * 1.75),
          f: (u) => renderArm(shoulder, target, 1, Math.sin(Math.PI * u)),
          end: () => {
            if (!hitSent) {
              hitSent = true;
              sendWalk({ type: 'hit' });
            }
          },
        },
        { d: hold, f: () => renderArm(shoulder, target, 1) },
        {
          d: 0.68 * F,
          f: (u) => renderArm(shoulder, target, 1 - easeInOutCubic(u)),
          end: () => {
            $('arm').setAttribute('opacity', '0');
            sendWalk({ type: 'back' });
          },
        },
        {
          d: fast ? 0.1 : 1.0,
          f: () => {},
          end: () => {
            active = false;
            lastRender = null;
            sendWalk({ type: 'done' });
          },
        },
      ],
      token
    );
  });
}

function cancelWalk(): void {
  runToken++;
  active = false;
  lastRender = null;
  $('arm').setAttribute('opacity', '0');
  sendWalk({ type: 'done' });
}

function handleCommand(command: WalkCommand): void {
  if (command.type === 'cancel') {
    cancelWalk();
    return;
  }
  startWalk(command.from, command.target, command.kit, command.gentle, command.win, command.fast);
}

window.addEventListener('resize', () => {
  if (!lastRender || !active) return;
  renderArm(lastRender.shoulder, lastRender.target, lastRender.ext, lastRender.bap);
});

void onWalkCommand(handleCommand);
