import { $, catWindow } from './dom';
import type { CatFramesHandle } from './frames';
import { createDeskClock, formatHeroClock } from './deskclock';
import { createHeroBubble } from './deskbubble';
import { createDeskBrowser } from './deskbrowser';
import { createHeroGuard } from './deskguard';
import { initDeskPet } from './deskpet';
import { initDeskPopups } from './deskpopups';
import { initPanelJumps, initPanelScaling } from './deskpanels';
import { createHeroDeskState, HERO_BREAK_SECS, HERO_FOCUS_SECS, isHeroGuardActive } from './deskstate';

export function initDesktopPreview(frames: CatFramesHandle): void {
  const deskWindow = $<HTMLElement>('.desk-window');
  if (!deskWindow) return;
  const guardToggle = $<HTMLButtonElement>('[data-guard-toggle]');
  const guardStateLabel = $<HTMLElement>('[data-guard-state]');
  const focusToggle = $<HTMLButtonElement>('[data-hero-focus-toggle]');
  const modeToggle = $<HTMLButtonElement>('[data-hero-mode-toggle]');
  const heroClock = $<HTMLElement>('[data-hero-clock]');
  const heroPet = $<HTMLElement>('.hero-pet');
  const heroBubbleEl = $<HTMLElement>('[data-hero-bubble]');
  const heroGuardToast = $<HTMLElement>('[data-hero-guard-toast]');
  const deskScene = $<HTMLElement>('.desk-scene');
  const heroPlay = $<HTMLButtonElement>('[data-hero-play]');
  const browserPop = $<HTMLElement>('[data-pop="browser"]');
  const heroArmSvg = document.querySelector<SVGSVGElement>('[data-hero-arm]');
  const heroArmOutline = document.querySelector<SVGPathElement>('[data-hero-arm-outline]');
  const heroArmCore = document.querySelector<SVGPathElement>('[data-hero-arm-core]');
  const heroPawWrap = document.querySelector<SVGGElement>('[data-hero-paw-wrap]');

  const state = createHeroDeskState();
  const { syncDeskClock } = createDeskClock();
  const { setBubble, hideBubble, nextPatLine } = createHeroBubble(heroBubbleEl);
  const isGuardActive = () => isHeroGuardActive(state);

  const renderHeroClock = () => {
    const total = state.breakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
    const raw = formatHeroClock(state.secondsLeft);
    const text = state.breakMode ? `${raw} break` : raw;
    const frac = Math.max(0, Math.min(1, state.secondsLeft / total));
    if (heroClock) heroClock.textContent = text;
    syncDeskClock(frames.heroFrame, raw, frac);
    syncDeskClock(frames.guardFrame, raw, frac);
  };

  let browser: ReturnType<typeof createDeskBrowser> | null = null;
  const guard = createHeroGuard({
    state,
    frames,
    scene: deskScene,
    browserPop,
    toast: heroGuardToast,
    armSvg: heroArmSvg,
    armOutline: heroArmOutline,
    armCore: heroArmCore,
    pawWrap: heroPawWrap,
    setBubble,
    hideBubble,
    getTargetEl: () => browser?.tabBar.activeCloseEl() ?? browserPop,
    closeTab: (id, animate) => browser?.tabBar.closeTab(id, animate),
  });

  browser = createDeskBrowser({
    state,
    setBubble,
    cancelGuard: guard.cancel,
    triggerGuardClose: guard.trigger,
  });
  const { getActiveGuardedTarget } = browser;

  renderHeroClock();
  window.setInterval(() => {
    if (!state.focusRunning) return;
    state.secondsLeft -= 1;
    if (state.secondsLeft <= 0) {
      state.breakMode = !state.breakMode;
      state.secondsLeft = state.breakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
      modeToggle?.setAttribute('aria-pressed', String(state.breakMode));
      if (modeToggle) modeToggle.textContent = state.breakMode ? 'Focus' : 'Break';
      heroPet?.classList.toggle('napping', state.breakMode);
      catWindow(frames.heroFrame)?.PC?.napMode?.(state.breakMode);
      if (state.breakMode) guard.cancel();
      syncGuardPill();
    }
    renderHeroClock();
  }, 1000);
  // Subtle ambient yawn while sitting in focus mode
  window.setInterval(() => {
    if (!state.breakMode && !state.guardActive && !frames.isTyping() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      catWindow(frames.heroFrame)?.PC?.yawn?.();
    }
  }, 16000);
  // Keep syncing after embedded cat iframes finish booting their SVG rig
  window.setTimeout(renderHeroClock, 250);
  window.setTimeout(renderHeroClock, 900);
  frames.heroFrame?.addEventListener('load', () => window.setTimeout(renderHeroClock, 200));
  frames.guardFrame?.addEventListener('load', () => window.setTimeout(renderHeroClock, 200));

  // Brief welcome when the page loads, then stay quiet unless interacted with.
  window.setTimeout(() => {
    if (!state.guardActive && !state.breakMode) setBubble('Try dragging me or clicking the clock.', 3400);
  }, 900);

  function syncGuardPill() {
    if (!guardToggle || !guardStateLabel) return;
    const active = isGuardActive();
    guardToggle.setAttribute('aria-pressed', String(state.guardOn));
    guardToggle.dataset.guardOn = String(active);
    guardStateLabel.textContent = !state.guardOn ? 'off' : state.breakMode ? 'break' : !state.focusRunning ? 'paused' : 'on';
  }

  initDeskPopups({
    setBubble,
    isGuardActive,
    onBrowserClose: guard.cancel,
    onEscape: () => {
      if (frames.isTyping()) frames.setTyping(false);
    },
  });
  initPanelScaling();
  initPanelJumps();

  const pet = initDeskPet({
    state,
    frames,
    deskScene,
    heroPet,
    heroBubble: heroBubbleEl,
    focusToggle,
    setBubble,
    nextPatLine,
    renderHeroClock,
    syncGuardPill,
  });

  heroPlay?.addEventListener('click', () => {
    if (deskWindow) {
      const rect = deskWindow.getBoundingClientRect();
      const viewport = window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < 0 || rect.bottom > viewport) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        deskWindow.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    }
    frames.setTyping(true);
    setBubble('Type on your keyboard. I am listening.', 3600);
    catWindow(frames.heroFrame)?.PC?.yawn?.();
    try {
      frames.heroFrame?.focus({ preventScroll: true });
      frames.heroFrame?.contentWindow?.focus();
    } catch {
      // The embedded cat frame may still be loading.
    }
  });

  // Focus/Break mode toggle: Break curls the cat into the woven nap basket right on the wallpaper
  modeToggle?.addEventListener('click', () => {
    state.breakMode = !state.breakMode;
    state.secondsLeft = state.breakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
    state.focusRunning = true;
    focusToggle?.setAttribute('aria-pressed', 'true');
    modeToggle.setAttribute('aria-pressed', String(state.breakMode));
    modeToggle.textContent = state.breakMode ? 'Focus' : 'Break';
    heroPet?.classList.toggle('napping', state.breakMode);
    if (state.breakMode) {
      guard.cancel();
      setBubble('Nap time. zzz');
      catWindow(frames.heroFrame)?.PC?.napMode?.(true);
    } else {
      catWindow(frames.heroFrame)?.PC?.napMode?.(false);
      setBubble('Back to focus.');
    }
    syncGuardPill();
    renderHeroClock();
    requestAnimationFrame(() => pet.refreshBubble());
  });

  // Focus session toggle (menubar timer): guard only closes tabs during active focus.
  const retriggerActiveGuardedTab = () => {
    if (!isGuardActive() || state.guardActive) return;
    const target = getActiveGuardedTarget();
    if (target) guard.trigger(target.label, target.id);
  };

  focusToggle?.addEventListener('click', () => {
    state.focusRunning = !state.focusRunning;
    focusToggle.setAttribute('aria-pressed', String(state.focusRunning));
    syncGuardPill();
    if (!state.focusRunning) {
      guard.cancel();
      setBubble('Paused. Browse freely.');
    } else {
      setBubble(state.breakMode ? 'Nap time. zzz' : 'Focus is back on.');
      retriggerActiveGuardedTab();
    }
  });

  guardToggle?.addEventListener('click', () => {
    state.guardOn = !state.guardOn;
    syncGuardPill();
    if (!state.guardOn) {
      guard.cancel();
      setBubble('Focus guard paused.');
    } else {
      retriggerActiveGuardedTab();
    }
  });

  syncGuardPill();
}
