import { $, $$, catWindow } from './dom';
import type { CatFramesHandle } from './frames';
import {
  aimPawArm,
  animateViewSwap,
  createSiteCardElement,
  createTabBar,
  isExtraGuardedQuery,
  matchSiteId,
  playPawArc,
  SITE_PAGES,
  type BrowserTab,
  type DemoSitePage,
} from './site-pages';

function fitPanelShell(shell: HTMLElement) {
  const frame = shell.querySelector<HTMLIFrameElement>('iframe');
  const width = shell.clientWidth;
  if (!frame || !width) return;
  const virtualW = 860;
  const scale = width / virtualW;
  const height = shell.clientHeight;
  frame.style.width = `${virtualW}px`;
  frame.style.height = height ? `${Math.max(680, Math.ceil(height / scale))}px` : '680px';
  frame.style.transform = `translateX(-50%) scale(${scale})`;
}

export function initDesktopPreview(frames: CatFramesHandle): void {
  const popButtons = $$<HTMLButtonElement>('[data-open]');
  const popWindows = $$<HTMLElement>('[data-pop]');
  const browserForm = $<HTMLFormElement>('[data-browser-form]');
  const browserInput = $<HTMLInputElement>('[data-browser-input]');
  const browserHome = $<HTMLButtonElement>('[data-browser-home]');
  const browserHomeView = $<HTMLElement>('[data-browser-view="home"]');
  const browserPageView = $<HTMLElement>('[data-browser-view="page"]');
  const browserTabsEl = $<HTMLElement>('[data-browser-tabs]');
  const browserNewTabBtn = $<HTMLButtonElement>('[data-browser-newtab]');
  const browserPop = $<HTMLElement>('[data-pop="browser"]');
  const guardToggle = $<HTMLButtonElement>('[data-guard-toggle]');
  const guardStateLabel = $<HTMLElement>('[data-guard-state]');
  const focusToggle = $<HTMLButtonElement>('[data-hero-focus-toggle]');
  const modeToggle = $<HTMLButtonElement>('[data-hero-mode-toggle]');
  const heroClock = $<HTMLElement>('[data-hero-clock]');
  const heroPet = $<HTMLElement>('.hero-pet');
  const heroBubble = $<HTMLElement>('[data-hero-bubble]');
  const heroGuardToast = $<HTMLElement>('[data-hero-guard-toast]');
  const deskScene = $<HTMLElement>('.desk-scene');
  const heroArmSvg = document.querySelector<SVGSVGElement>('[data-hero-arm]');
  const heroArmOutline = document.querySelector<SVGPathElement>('[data-hero-arm-outline]');
  const heroArmCore = document.querySelector<SVGPathElement>('[data-hero-arm-core]');
  const heroPawWrap = document.querySelector<SVGGElement>('[data-hero-paw-wrap]');

  const PAT_LINES = ['Purr…', 'Meow.', 'Again.', 'Good pat.', 'Okay, back to work.'];
  let patIdx = 0;
  let bubbleTimer: number | null = null;
  let heroFocusRunning = true;
  let heroBreakMode = false;
  let heroSecondsLeft = 25 * 60;
  let heroGuardOn = true;
  let heroGuardTimers: number[] = [];
  let guardActive = false;

  const HERO_FOCUS_SECS = 25 * 60;
  const HERO_BREAK_SECS = 5 * 60;
  const formatHeroClock = (secs: number): string => {
    const safe = Math.max(0, secs);
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  };
  const syncDeskClock = (frame: HTMLIFrameElement | null, text: string, frac: number) => {
    const doc = frame?.contentDocument;
    if (!doc) return;
    const catTime = doc.getElementById('time');
    if (catTime && catTime.textContent !== text) catTime.textContent = text;
    const lcd = doc.getElementById('clockText');
    if (lcd && lcd.textContent !== text) lcd.textContent = text;
    const bar = doc.getElementById('clockBar');
    if (bar) bar.setAttribute('width', (frac * 44).toFixed(2));
  };
  const renderHeroClock = () => {
    const total = heroBreakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
    const raw = formatHeroClock(heroSecondsLeft);
    const text = heroBreakMode ? `${raw} break` : raw;
    const frac = Math.max(0, Math.min(1, heroSecondsLeft / total));
    if (heroClock) heroClock.textContent = text;
    syncDeskClock(frames.heroFrame, raw, frac);
    syncDeskClock(frames.guardFrame, raw, frac);
  };
  renderHeroClock();
  window.setInterval(() => {
    if (!heroFocusRunning) return;
    const total = heroBreakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
    heroSecondsLeft = heroSecondsLeft > 1 ? heroSecondsLeft - 1 : total;
    renderHeroClock();
  }, 1000);
  // Subtle ambient yawn while sitting in focus mode
  window.setInterval(() => {
    if (!heroBreakMode && !guardActive && !frames.isTyping() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      catWindow(frames.heroFrame)?.PC?.yawn?.();
    }
  }, 16000);
  // Keep syncing after embedded cat iframes finish booting their SVG rig
  window.setTimeout(renderHeroClock, 250);
  window.setTimeout(renderHeroClock, 900);
  frames.heroFrame?.addEventListener('load', () => window.setTimeout(renderHeroClock, 200));
  frames.guardFrame?.addEventListener('load', () => window.setTimeout(renderHeroClock, 200));

  const isGuardActive = () => heroFocusRunning && heroGuardOn && !heroBreakMode;

  const setBubble = (text: string, autoHideMs = 2600) => {
    if (!heroBubble) return;
    if (bubbleTimer !== null) {
      window.clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    heroBubble.textContent = text;
    heroBubble.classList.add('show');
    heroBubble.classList.remove('pop');
    void heroBubble.offsetWidth;
    heroBubble.classList.add('pop');
    if (autoHideMs > 0) {
      bubbleTimer = window.setTimeout(() => {
        heroBubble.classList.remove('show');
        bubbleTimer = null;
      }, autoHideMs);
    }
  };
  const hideBubble = () => {
    if (bubbleTimer !== null) {
      window.clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    heroBubble?.classList.remove('show');
  };
  const nextPatLine = () => {
    const line = PAT_LINES[patIdx % PAT_LINES.length];
    patIdx += 1;
    return line;
  };
  // Brief welcome when the page loads, then stay quiet unless interacted with.
  window.setTimeout(() => {
    if (!guardActive && !heroBreakMode) setBubble('Try dragging me or clicking the clock.', 3400);
  }, 900);

  function syncGuardPill() {
    if (!guardToggle || !guardStateLabel) return;
    const active = isGuardActive();
    guardToggle.setAttribute('aria-pressed', String(heroGuardOn));
    guardToggle.dataset.guardOn = String(active);
    guardStateLabel.textContent = !heroGuardOn ? 'off' : !heroFocusRunning ? 'paused' : 'on';
  }

  function showBrowserHome() {
    if (browserHomeView) {
      browserHomeView.hidden = false;
      animateViewSwap(browserHomeView);
    }
    if (browserPageView) {
      browserPageView.hidden = true;
      browserPageView.replaceChildren();
    }
    if (browserInput) browserInput.value = '';
  }

  function showSitePage(page: DemoSitePage) {
    if (!browserPageView) return;
    browserPageView.replaceChildren(createSiteCardElement(page, isGuardActive()));
    browserPageView.hidden = false;
    animateViewSwap(browserPageView);
    if (browserHomeView) browserHomeView.hidden = true;
    if (browserInput) browserInput.value = page.url;
  }

  function showSearchPage(query: string) {
    if (!browserPageView) return;
    const wrap = document.createElement('div');
    wrap.className = 'browser-site';
    const heading = document.createElement('h4');
    heading.textContent = `Search: ${query}`;
    const address = document.createElement('p');
    address.className = 'bs-url';
    address.textContent = `search.openmoka.local/?q=${query}`;
    const list = document.createElement('ul');
    list.className = 'bs-list';
    ['OpenMoka help and shortcuts', 'Focus timer basics', 'How Focus Guard closes tabs'].forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    });
    wrap.append(heading, address, list);
    browserPageView.replaceChildren(wrap);
    browserPageView.hidden = false;
    if (browserHomeView) browserHomeView.hidden = true;
    if (browserInput) browserInput.value = address.textContent;
  }

  function renderActiveTab(tab: BrowserTab) {
    if (tab.siteId && SITE_PAGES[tab.siteId]) {
      showSitePage(SITE_PAGES[tab.siteId]);
    } else if (tab.search) {
      showSearchPage(tab.search);
    } else {
      showBrowserHome();
    }
  }

  const tabBar = createTabBar(browserTabsEl, (tab) => {
    cancelHeroGuard();
    renderActiveTab(tab);
  });

  const heroArmOpts = () => ({
    scene: deskScene,
    catFrame: frames.heroFrame,
    targetEl: tabBar.activeCloseEl() ?? browserPop,
    svg: heroArmSvg,
    outline: heroArmOutline,
    core: heroArmCore,
    pawWrap: heroPawWrap,
  });
  const positionHeroArm = () => aimPawArm(heroArmOpts());
  let cancelHeroArm: () => void = () => {};

  const resetHeroArm = () => {
    cancelHeroArm();
    cancelHeroArm = () => {};
    if (heroArmSvg) {
      heroArmSvg.dataset.state = 'idle';
      heroArmSvg.style.opacity = '0';
    }
  };

  function cancelHeroGuard() {
    guardActive = false;
    heroGuardTimers.forEach((id) => window.clearTimeout(id));
    heroGuardTimers = [];
    browserPop?.classList.remove('guard-shake');
    resetHeroArm();
    const pc = catWindow(frames.heroFrame)?.PC;
    pc?.armIn?.();
    pc?.swat?.('done');
    if (heroFocusRunning) hideBubble();
  }

  function triggerHeroGuardClose(siteLabel: string, tabId: number) {
    cancelHeroGuard();
    guardActive = true;
    if (heroGuardToast) heroGuardToast.hidden = true;
    setBubble(`No ${siteLabel}.`, 3000);
    const pc = catWindow(frames.heroFrame)?.PC;
    const aim = positionHeroArm();
    pc?.swatAim?.(aim.dx, aim.dy);
    pc?.swat?.('nono');

    heroGuardTimers.push(
      window.setTimeout(() => {
        if (heroArmSvg) heroArmSvg.dataset.state = 'reach';
        browserPop?.classList.add('guard-shake');
        pc?.armOut?.(aim.dx < 0 ? 'L' : 'R', { x: 260, y: 74, front: false }, true);
        cancelHeroArm = playPawArc(heroArmOpts(), {
          reachMs: 600,
          holdMs: 280,
          retractMs: 700,
          onHit: () => {
            if (heroArmSvg) heroArmSvg.dataset.state = 'hit';
            browserPop?.classList.remove('guard-shake');
            tabBar.closeTab(tabId, true);
            if (heroGuardToast) {
              heroGuardToast.textContent = `Closed ${siteLabel}. Back to focus.`;
              heroGuardToast.hidden = false;
            }
            setBubble('Back to focus.', 2200);
          },
          onDone: () => {
            resetHeroArm();
            pc?.armIn?.();
            pc?.swat?.('done');
            heroGuardTimers.push(
              window.setTimeout(() => {
                guardActive = false;
                if (heroGuardToast) heroGuardToast.hidden = true;
              }, 1100)
            );
          },
        });
      }, 420)
    );
  }

  // Panel scaling
  $$<HTMLIFrameElement>('[data-panel-shell] iframe').forEach((frame) => {
    frame.addEventListener('load', () => {
      const shell = frame.closest<HTMLElement>('[data-panel-shell]');
      if (shell) fitPanelShell(shell);
    });
  });

  const fitAllPanels = () => $$<HTMLElement>('[data-panel-shell]').forEach(fitPanelShell);
  window.addEventListener('resize', fitAllPanels);
  if ('ResizeObserver' in window) {
    const panelObserver = new ResizeObserver((entries) => {
      for (const entry of entries) fitPanelShell(entry.target as HTMLElement);
    });
    $$<HTMLElement>('[data-panel-shell]').forEach((shell) => panelObserver.observe(shell));
  }
  requestAnimationFrame(fitAllPanels);
  window.setTimeout(fitAllPanels, 600);

  // Quick-jump buttons for the PanelShowcase live iframe
  const jumpButtons = $$<HTMLButtonElement>('[data-panel-jump]');
  const showcaseFrame = $<HTMLIFrameElement>('[data-showcase-panel-frame]');
  if (jumpButtons.length && showcaseFrame) {
    jumpButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.panelJump;
        if (!page) return;
        jumpButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        const navBtn = showcaseFrame.contentDocument?.querySelector<HTMLButtonElement>(
          `nav button[data-page="${page}"]`
        );
        if (navBtn) {
          navBtn.click();
          return;
        }
        const nextUrl = new URL(showcaseFrame.src, window.location.href);
        nextUrl.searchParams.set('page', page);
        showcaseFrame.src = nextUrl.toString();
      });
    });
  }

  let topZ = 8;

  function bringToFront(win: HTMLElement) {
    if (topZ >= 35) {
      popWindows.forEach((w) => {
        w.style.zIndex = '8';
      });
      topZ = 8;
    }
    topZ += 1;
    win.style.zIndex = String(topZ);
  }

  function closePop(win: HTMLElement) {
    if (win.hidden) return;
    const name = win.dataset.pop ?? '';
    popButtons.forEach((btn) => {
      if (btn.dataset.open === name) btn.setAttribute('aria-expanded', 'false');
    });
    if (name === 'browser') cancelHeroGuard();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      win.hidden = true;
      win.classList.remove('pop-enter', 'pop-exit');
      return;
    }
    win.classList.remove('pop-enter');
    win.classList.add('pop-exit');
    window.setTimeout(() => {
      if (win.classList.contains('pop-exit')) {
        win.hidden = true;
        win.classList.remove('pop-exit');
      }
    }, 155);
  }

  function closePops() {
    popWindows.forEach(closePop);
  }

  function openPop(name: string) {
    const win = popWindows.find((el) => el.dataset.pop === name);
    if (!win) return;
    if (!win.hidden && !win.classList.contains('pop-exit')) {
      closePop(win);
      return;
    }
    win.classList.remove('pop-exit');
    win.hidden = false;
    win.classList.remove('pop-enter');
    void win.offsetWidth;
    win.classList.add('pop-enter');
    bringToFront(win);
    popButtons.forEach((btn) => {
      if (btn.dataset.open === name) btn.setAttribute('aria-expanded', 'true');
    });
    requestAnimationFrame(() => {
      $$<HTMLElement>('[data-panel-shell]', win).forEach(fitPanelShell);
    });
    if (name === 'panel') setBubble('Pick a coat or preset.');
    else if (name === 'notes') setBubble('One task at a time.');
    else if (name === 'browser') {
      setBubble(isGuardActive() ? 'Focus guard is watching.' : 'Guard is paused.');
    }
  }

  popButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      openPop(button.dataset.open ?? '');
    });
  });
  $$<HTMLButtonElement>('[data-pop-close], [data-pop-min]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const win = button.closest<HTMLElement>('.pop-window');
      if (win) closePop(win);
    });
  });
  $$<HTMLButtonElement>('[data-pop-max]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const win = button.closest<HTMLElement>('.pop-window');
      if (!win) return;
      bringToFront(win);
      win.classList.toggle('maxed');
      requestAnimationFrame(() => {
        $$<HTMLElement>('[data-panel-shell]', win).forEach(fitPanelShell);
      });
    });
  });

  // Draggable popup windows + click to focus
  $$<HTMLElement>('.pop-window').forEach((win) => {
    win.addEventListener('pointerdown', () => bringToFront(win));
    const bar = win.querySelector<HTMLElement>('.pop-bar');
    if (!bar) return;
    bar.addEventListener('pointerdown', (event) => {
      const target = event.target as Element | null;
      if (target?.closest('button') || win.classList.contains('maxed')) return;
      const scene = win.parentElement;
      if (!scene) return;
      bringToFront(win);
      const sceneRect = scene.getBoundingClientRect();
      const rect = win.getBoundingClientRect();
      win.style.transform = 'none';
      win.style.left = `${rect.left - sceneRect.left}px`;
      win.style.top = `${rect.top - sceneRect.top}px`;
      win.style.right = 'auto';
      win.style.width = `${rect.width}px`;
      if (win.classList.contains('pop-panel')) win.style.height = `${rect.height}px`;
      const startX = event.clientX;
      const startY = event.clientY;
      const startLeft = rect.left - sceneRect.left;
      const startTop = rect.top - sceneRect.top;
      const onMove = (moveEvent: PointerEvent) => {
        win.style.left = `${Math.max(-rect.width + 90, Math.min(sceneRect.width - 70, startLeft + moveEvent.clientX - startX))}px`;
        win.style.top = `${Math.max(0, Math.min(sceneRect.height - 40, startTop + moveEvent.clientY - startY))}px`;
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      event.preventDefault();
    });
  });

  $('[data-dock-clear]')?.addEventListener('click', closePops);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closePops();
    if (frames.isTyping()) frames.setTyping(false);
  });

  // Eye tracking across the whole desktop wallpaper
  deskScene?.addEventListener('pointermove', (event) => {
    if (heroBreakMode || !frames.heroFrame) return;
    const catRect = frames.heroFrame.getBoundingClientRect();
    if (!catRect.width) return;
    const x = ((event.clientX - catRect.left) / catRect.width) * 316;
    const y = ((event.clientY - catRect.top) / catRect.height) * 312;
    catWindow(frames.heroFrame)?.PC?.look?.(x, y, true);
  });

  // Smooth, zero-jitter drag-and-drop using a parent-level drag shield + rAF translate3d.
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

    // Scroll wheel on the desk LCD clock adjusts minutes up/down (1..90)
    doc.addEventListener(
      'wheel',
      (event: WheelEvent) => {
        const hit = event.target as Element | null;
        if (!hit?.closest('#clock, #clockText, #clockBar')) return;
        event.preventDefault();
        const delta = event.deltaY < 0 ? 60 : -60;
        const maxSecs = heroBreakMode ? 30 * 60 : 90 * 60;
        heroSecondsLeft = Math.max(60, Math.min(maxSecs, heroSecondsLeft + delta));
        renderHeroClock();
        setBubble(formatHeroClock(heroSecondsLeft), 1600);
      },
      { passive: false }
    );

    doc.addEventListener('pointerdown', (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      const target = event.target as Element | null;
      const clickedClock = !!target?.closest('#clock, #clockText, #clockBar');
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
          if (!heroBreakMode) setBubble('Nice spot.', 1800);
          return;
        }
        if (clickedClock) {
          heroFocusRunning = !heroFocusRunning;
          focusToggle?.setAttribute('aria-pressed', String(heroFocusRunning));
          syncGuardPill();
          setBubble(heroFocusRunning ? 'Timer running.' : 'Timer paused.', 1800);
          return;
        }
        setBubble(heroBreakMode ? 'Zzz… purr…' : nextPatLine(), 2000);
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

  // Focus/Break mode toggle — Break curls the cat into the woven nap basket right on the wallpaper
  modeToggle?.addEventListener('click', () => {
    heroBreakMode = !heroBreakMode;
    heroSecondsLeft = heroBreakMode ? HERO_BREAK_SECS : HERO_FOCUS_SECS;
    heroFocusRunning = true;
    focusToggle?.setAttribute('aria-pressed', 'true');
    modeToggle.setAttribute('aria-pressed', String(heroBreakMode));
    modeToggle.textContent = heroBreakMode ? 'Focus' : 'Break';
    heroPet?.classList.toggle('napping', heroBreakMode);
    if (heroBreakMode) {
      cancelHeroGuard();
      setBubble('Nap time. zzz');
      catWindow(frames.heroFrame)?.PC?.napMode?.(true);
    } else {
      catWindow(frames.heroFrame)?.PC?.napMode?.(false);
      setBubble('Back to focus.');
    }
    syncGuardPill();
    renderHeroClock();
    requestAnimationFrame(() => {
      if (dragPos) syncBubbleAbovePet();
    });
  });

  // Focus session toggle (menubar timer) — guard only closes tabs during active focus!
  focusToggle?.addEventListener('click', () => {
    heroFocusRunning = !heroFocusRunning;
    focusToggle.setAttribute('aria-pressed', String(heroFocusRunning));
    syncGuardPill();
    if (!heroFocusRunning) {
      cancelHeroGuard();
      setBubble('Paused. Browse freely.');
    } else {
      setBubble(heroBreakMode ? 'Nap time. zzz' : 'Focus is back on.');
    }
  });

  guardToggle?.addEventListener('click', () => {
    heroGuardOn = !heroGuardOn;
    syncGuardPill();
    if (!heroGuardOn) {
      cancelHeroGuard();
      setBubble('Focus guard paused.');
    }
  });

  browserNewTabBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    cancelHeroGuard();
    tabBar.openNewTab();
  });

  $$<HTMLButtonElement>('[data-fav]').forEach((button) => {
    button.addEventListener('click', () => {
      const page = SITE_PAGES[button.dataset.fav ?? ''];
      if (!page) return;
      cancelHeroGuard();
      tabBar.setActiveSite(page.id);
      showSitePage(page);
      if (page.guarded && isGuardActive()) triggerHeroGuardClose(page.label, tabBar.activeId());
      else if (!page.guarded) setBubble('Good choice. Carry on.');
    });
  });
  browserHome?.addEventListener('click', () => {
    cancelHeroGuard();
    tabBar.setActiveSite(null);
    showBrowserHome();
  });
  browserForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = browserInput?.value.trim() ?? '';
    cancelHeroGuard();
    if (!query) {
      tabBar.setActiveSite(null);
      showBrowserHome();
      return;
    }
    const id = matchSiteId(query);
    if (id && SITE_PAGES[id]) {
      const page = SITE_PAGES[id];
      tabBar.setActiveSite(page.id);
      showSitePage(page);
      if (page.guarded && isGuardActive()) triggerHeroGuardClose(page.label, tabBar.activeId());
      return;
    }
    if (isExtraGuardedQuery(query)) {
      tabBar.setActiveSite(null, query);
      showSitePage({
        id: 'custom',
        label: query,
        url: query,
        guarded: true,
        bg: '#d9573b',
        fg: '#fff',
        mediaBg: '#ffe8e0',
        mediaFg: '#8c2e1c',
        mediaText: isGuardActive() ? 'Focus guard is watching this site' : 'Focus paused — tab stays open',
        handle: 'Distracting site',
        icon: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/>',
        tokens: [],
      });
      if (isGuardActive()) triggerHeroGuardClose(query, tabBar.activeId());
      return;
    }
    tabBar.setActiveSite(null, query);
    showSearchPage(query);
  });

  syncGuardPill();
}
