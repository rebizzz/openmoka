import { catWindow } from './dom';
import type { CatFramesHandle } from './frames';
import { formatHeroClock } from './deskclock';
import { HERO_BREAK_SECS, HERO_FOCUS_SECS, type HeroDeskState } from './deskstate';

export interface DeskPetOptions {
  state: HeroDeskState;
  frames: CatFramesHandle;
  deskScene: HTMLElement | null;
  heroPet: HTMLElement | null;
  heroBubble: HTMLElement | null;
  focusToggle: HTMLButtonElement | null;
  setBubble: (text: string, autoHideMs?: number) => void;
  nextPatLine: () => string;
  renderHeroClock: () => void;
  syncGuardPill: () => void;
}

export function initDeskPet(opts: DeskPetOptions): { refreshBubble: () => void } {
  const { state, frames, deskScene, heroPet, heroBubble } = opts;

  deskScene?.addEventListener('pointermove', (event) => {
    if (state.breakMode || !frames.heroFrame) return;
    const catRect = frames.heroFrame.getBoundingClientRect();
    if (!catRect.width) return;
    const x = event.clientX - catRect.left;
    const y = event.clientY - catRect.top;
    catWindow(frames.heroFrame)?.PC?.look?.(x, y, true);
  });

  let dragPos: { x: number; y: number } | null = null;
  const syncBubbleAbovePet = () => {
    if (!heroPet || !heroBubble || !deskScene) return;
    const sceneRect = deskScene.getBoundingClientRect();
    const petRect = heroPet.getBoundingClientRect();
    if (!sceneRect.width || !petRect.width) return;
    const cx = petRect.left - sceneRect.left + petRect.width / 2;
    const topPx = petRect.top - sceneRect.top;
    heroBubble.style.left = `${cx.toFixed(1)}px`;
    heroBubble.style.bottom = `${Math.max(24, sceneRect.height - topPx + 6).toFixed(1)}px`;
  };

  const applyDragTransform = (x: number, y: number) => {
    if (!heroPet) return;
    heroPet.style.left = '0';
    heroPet.style.top = '0';
    heroPet.style.bottom = 'auto';
    heroPet.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    dragPos = { x, y };
    syncBubbleAbovePet();
  };

  const bindCatDrag = () => {
    const frame = frames.heroFrame;
    const doc = frame?.contentDocument;
    if (!frame || !doc || !heroPet || !deskScene || doc.body?.dataset.dragBound === '1') return;
    if (doc.body) doc.body.dataset.dragBound = '1';

    const clockSelector = '#tomato, #clock, #clockText, #clockBar';

    // Scroll wheel on the desk LCD clock adjusts minutes up/down (1..90)
    doc.addEventListener(
      'wheel',
      (event: WheelEvent) => {
        const hit = event.target as Element | null;
        if (!hit?.closest(clockSelector)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const delta = event.deltaY < 0 ? 60 : -60;
        const maxSecs = state.breakMode ? 30 * 60 : 90 * 60;
        state.secondsLeft = Math.max(60, Math.min(maxSecs, state.secondsLeft + delta));
        opts.renderHeroClock();
        opts.setBubble(formatHeroClock(state.secondsLeft), 1600);
      },
      { passive: false, capture: true }
    );

    // The embedded cat owns its own timer handlers. Intercept clock interactions in capture
    // phase so the host is the single owner of the desk timer.
    doc.addEventListener(
      'pointerdown',
      (event: PointerEvent) => {
        if (event.button !== 0) return;
        const target = event.target as Element | null;
        if (!target?.closest(clockSelector)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        let finished = false;
        let onUp = (): void => {};
        const cleanup = () => {
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          doc.removeEventListener('pointerup', onUp);
          doc.removeEventListener('pointercancel', onUp);
        };
        onUp = () => {
          if (finished) return;
          finished = true;
          cleanup();
          if (opts.focusToggle) opts.focusToggle.click();
          else {
            state.focusRunning = !state.focusRunning;
            opts.syncGuardPill();
          }
        };
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        doc.addEventListener('pointerup', onUp);
        doc.addEventListener('pointercancel', onUp);
      },
      true
    );
    doc.addEventListener(
      'dblclick',
      (event: MouseEvent) => {
        const target = event.target as Element | null;
        if (!target?.closest(clockSelector)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        state.secondsLeft = state.breakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
        opts.renderHeroClock();
        opts.setBubble(formatHeroClock(state.secondsLeft), 1600);
      },
      true
    );
    doc.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.code !== 'Space') return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true
    );

    doc.addEventListener('pointerdown', (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const sceneRect = deskScene.getBoundingClientRect();
      const petRect = heroPet.getBoundingClientRect();
      const frameRect = frame.getBoundingClientRect();
      const startX = petRect.left - sceneRect.left;
      const startY = petRect.top - sceneRect.top;
      const startClientX = frameRect.left + event.clientX;
      const startClientY = frameRect.top + event.clientY;
      let moved = false;
      let pendingX = startX;
      let pendingY = startY;
      let rafId = 0;

      // Full-screen transparent shield keeps pointer events strictly on the parent document.
      const shield = document.createElement('div');
      shield.style.cssText =
        'position:fixed;inset:0;z-index:9999;cursor:grabbing;user-select:none;touch-action:none;';
      document.body.append(shield);
      heroPet.classList.add('dragging');

      const flush = () => {
        rafId = 0;
        applyDragTransform(pendingX, pendingY);
      };
      const handleMove = (clientX: number, clientY: number) => {
        const dx = clientX - startClientX;
        const dy = clientY - startClientY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        pendingX = Math.max(8, Math.min(sceneRect.width - petRect.width - 8, startX + dx));
        pendingY = Math.max(8, Math.min(sceneRect.height - petRect.height - 8, startY + dy));
        if (!rafId) rafId = requestAnimationFrame(flush);
      };
      const onWindowMove = (moveEvent: PointerEvent) => handleMove(moveEvent.clientX, moveEvent.clientY);
      const onFrameMove = (moveEvent: PointerEvent) =>
        handleMove(moveEvent.clientX + frameRect.left, moveEvent.clientY + frameRect.top);
      const onUp = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          flush();
        }
        shield.remove();
        heroPet.classList.remove('dragging');
        window.removeEventListener('pointermove', onWindowMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        doc.removeEventListener('pointermove', onFrameMove);
        doc.removeEventListener('pointerup', onUp);
        doc.removeEventListener('pointercancel', onUp);
        if (moved) {
          if (!state.breakMode) opts.setBubble('Nice spot.', 1800);
          return;
        }
        opts.setBubble(state.breakMode ? 'Zzz… purr…' : opts.nextPatLine(), 2000);
      };
      // The cat can hold pointer capture inside its iframe, so listen in both documents.
      window.addEventListener('pointermove', onWindowMove, { passive: true });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      doc.addEventListener('pointermove', onFrameMove, { passive: true });
      doc.addEventListener('pointerup', onUp);
      doc.addEventListener('pointercancel', onUp);
    });
  };

  frames.heroFrame?.addEventListener('load', () => window.setTimeout(bindCatDrag, 150));
  window.setTimeout(bindCatDrag, 350);
  window.setTimeout(bindCatDrag, 1000);
  window.addEventListener('resize', () => {
    if (!heroPet || !deskScene) return;
    if (dragPos) {
      const s = deskScene.getBoundingClientRect();
      const p = heroPet.getBoundingClientRect();
      applyDragTransform(
        Math.max(8, Math.min(s.width - p.width - 8, dragPos.x)),
        Math.max(8, Math.min(s.height - p.height - 8, dragPos.y))
      );
    } else {
      syncBubbleAbovePet();
    }
  });

  return {
    refreshBubble: () => {
      if (dragPos) syncBubbleAbovePet();
    },
  };
}
