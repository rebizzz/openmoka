// Pointer patting, hearts and drag/carry handling for the cat and lying-cat views.

import type { PcMessage } from '../shared/bridge';

export interface PattableContext {
  desktop: boolean;
  onCat: (el: Element | null) => boolean;
  purrStart: () => void;
  purrStop: () => void;
  sendPc: (msg: PcMessage) => void;
}

export type MakePattable = (
  el: HTMLElement | SVGElement | null,
  onStart: () => void,
  onEnd: (held: number, lifted: boolean) => void,
  onLift?: (() => void) | null,
  filter?: ((e: PointerEvent) => boolean) | null
) => void;

export function hearts(x: number, y: number): void {
  const h = document.createElement('span');
  h.className = 'heart';
  h.textContent = '♥';
  h.style.left = x + 'px';
  h.style.top = y - 10 + 'px';
  h.style.setProperty('--dx', Math.random() * 40 - 20 + 'px');
  document.body.appendChild(h);
  setTimeout(() => h.remove(), 1200);
}

export function createPatter(ctx: PattableContext) {
  let dragRaf = 0;
  let pendingDragDx = 0;
  let pendingDragDy = 0;
  let activeLift = false;

  const sendDragDelta = (rawDx: number, rawDy: number) => {
    pendingDragDx += rawDx;
    pendingDragDy += rawDy;
    if (dragRaf) return;
    dragRaf = requestAnimationFrame(() => {
      dragRaf = 0;
      if (!activeLift) {
        pendingDragDx = pendingDragDy = 0;
        return;
      }
      const dx = Math.round(pendingDragDx);
      const dy = Math.round(pendingDragDy);
      pendingDragDx = pendingDragDy = 0;
      if (dx !== 0 || dy !== 0) {
        ctx.sendPc({ type: 'dragDelta', dx, dy });
      }
    });
  };

  const makePattable: MakePattable = (
    el,
    onStart,
    onEnd,
    onLift,
    filter
  ) => {
    if (!el) return;
    let down = 0, iv: ReturnType<typeof setInterval> | null = null, lifted = false, patting = false;
    let moveFn: ((ev: PointerEvent) => void) | null = null;
    el.addEventListener('pointerdown', (e) => {
      const pe = e as PointerEvent;
      if (pe.button !== 0) return;
      if (ctx.desktop && !ctx.onCat(pe.target as Element | null)) return;
      patting = !filter || filter(pe);
      if (!patting && !ctx.desktop) return;
      pe.preventDefault();
      try {
        el.setPointerCapture(pe.pointerId);
      } catch {}
      down = Date.now();
      lifted = false;
      const x0 = pe.clientX, y0 = pe.clientY;
      let lastScreenX = pe.screenX, lastScreenY = pe.screenY;
      let x = x0, y = y0;
      moveFn = (ev: PointerEvent) => {
        x = ev.clientX;
        y = ev.clientY;
        const screenDx = ev.screenX - lastScreenX;
        const screenDy = ev.screenY - lastScreenY;
        lastScreenX = ev.screenX;
        lastScreenY = ev.screenY;
        const stepX = typeof ev.movementX === 'number' && (ev.movementX !== 0 || ev.movementY !== 0) ? ev.movementX : screenDx;
        const stepY = typeof ev.movementY === 'number' && (ev.movementX !== 0 || ev.movementY !== 0) ? ev.movementY : screenDy;
        if (onLift && ctx.desktop && !lifted && Math.hypot(x - x0, y - y0) > 5) {
          lifted = true;
          activeLift = true;
          pendingDragDx = pendingDragDy = 0;
          document.documentElement.classList.add('carrying');
          if (iv) clearInterval(iv);
          ctx.purrStop();
          ctx.sendPc({ type: 'drag', on: true });
          onLift();
        }
        if (lifted) sendDragDelta(stepX, stepY);
      };
      el.addEventListener('pointermove', moveFn as EventListener);
      if (patting) {
        onStart();
        hearts(x, y);
        iv = setInterval(() => {
          if (Date.now() - down > 250) ctx.purrStart();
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
        ctx.sendPc({ type: 'drag', on: false });
      }
      ctx.purrStop();
      if (patting || lifted) onEnd(held, lifted);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
  };

  return { makePattable };
}
