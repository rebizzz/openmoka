// Break takeover overlay: open/close, skip confirmation and patting the lying cat.

import type { MakePattable } from './pat';

export type TimerMode = 'focus' | 'short' | 'long';

export interface OverlayContext {
  $: (id: string) => HTMLElement | null;
  overlay: HTMLElement;
  lyingEl: SVGSVGElement;
  settings: { every: number };
  mode: () => TimerMode;
  running: () => boolean;
  meow: (short: boolean) => void;
  complete: (skipped: boolean) => void;
  toggleTimer: () => void;
  makePattable: MakePattable;
}

export function createOverlay(ctx: OverlayContext) {
  const { $, overlay, settings, meow, complete } = ctx;
  let endStage = 0;
  let endTimer: ReturnType<typeof setTimeout> | null = null;

  function clearEndTimer() {
    if (endTimer) {
      clearTimeout(endTimer);
      endTimer = null;
    }
  }

  function open() {
    endStage = 0;
    clearEndTimer();
    if ($('ovSkip')) $('ovSkip')!.textContent = 'Skip break';
    if ($('ovNote')) $('ovNote')!.textContent = 'Press and hold the cat to pat it.';
    overlay.classList.remove('oneeye');
    const long = ctx.mode() === 'long';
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
    setTimeout(() => $('ovSkip')?.focus({ preventScroll: true }), 50);
  }

  function close() {
    clearEndTimer();
    overlay.classList.remove('oneeye');
  }

  const skip = () => {
    if (endStage === 0) {
      endStage = 1;
      meow(true);
      overlay.classList.add('oneeye');
      if ($('ovSkip')) $('ovSkip')!.textContent = 'End break anyway';
      if ($('ovNote')) $('ovNote')!.textContent = 'The cat opens one eye. Are you sure? You need this break.';
      clearEndTimer();
      endTimer = setTimeout(() => {
        endTimer = null;
        endStage = 0;
        overlay.classList.remove('oneeye');
        if ($('ovSkip')) $('ovSkip')!.textContent = 'Skip break';
        if ($('ovNote')) $('ovNote')!.textContent = 'Press and hold the cat to pat it.';
      }, 6000);
    } else {
      clearEndTimer();
      complete(true);
    }
  };

  $('ovToggle')?.addEventListener('click', () => ctx.toggleTimer());
  $('ovSkip')?.addEventListener('click', skip);

  ctx.makePattable(
    ctx.lyingEl,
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

  return { open, close, skip };
}
