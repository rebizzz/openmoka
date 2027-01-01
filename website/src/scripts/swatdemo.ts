import { $, $$, catWindow } from './dom';
import type { CatFramesHandle } from './frames';
import { aimPawArm, playPawArc } from './pawarm';
import { createSiteCardElement } from './sitecard';
import { animateViewSwap, createTabBar, type BrowserTab } from './tabbar';
import { SITE_PAGES } from './sitedata';

type DemoGuardMode = 'gentle' | 'warn' | 'strict';

export function initSwatDemo(frames: CatFramesHandle): void {
  const { swatScene, guardFrame } = frames;
  if (!swatScene) return;

  const swatTabsEl = $<HTMLElement>('[data-swat-tabs]', swatScene);
  const swatNewTabBtn = $<HTMLButtonElement>('[data-swat-newtab]', swatScene);
  const swatHomeBtn = $<HTMLButtonElement>('[data-swat-home]', swatScene);
  const swatUrlText = $<HTMLElement>('[data-swat-url-text]', swatScene);
  const swatHomeView = $<HTMLElement>('[data-swat-view="home"]', swatScene);
  const swatSiteView = $<HTMLElement>('[data-swat-view="site"]', swatScene);
  const swatBubble = $<HTMLElement>('[data-swat-bubble]', swatScene);
  const swatToast = $<HTMLElement>('[data-swat-toast]', swatScene);
  const swatTrigger = $<HTMLButtonElement>('[data-swat-trigger]', swatScene);
  const swatArm = swatScene.querySelector<SVGSVGElement>('[data-swat-arm]');
  const swatArmOutline = swatScene.querySelector<SVGPathElement>('[data-swat-arm-outline]');
  const swatArmCore = swatScene.querySelector<SVGPathElement>('[data-swat-arm-core]');
  const swatPawWrap = swatScene.querySelector<SVGGElement>('[data-swat-paw-wrap]');
  const modeButtons = $$<HTMLButtonElement>('[data-guard-mode]');
  const favButtons = $$<HTMLButtonElement>('[data-swat-fav]', swatScene);

  let guardMode: DemoGuardMode = 'warn';
  let swatTimers: number[] = [];
  let cancelArm: () => void = () => {};
  let hitInProgress = false;

  const clearTimers = () => {
    swatTimers.forEach((id) => window.clearTimeout(id));
    swatTimers = [];
    hitInProgress = false;
    cancelArm();
    cancelArm = () => {};
  };

  function showHome() {
    if (swatHomeView) {
      swatHomeView.hidden = false;
      animateViewSwap(swatHomeView);
    }
    if (swatSiteView) {
      swatSiteView.hidden = true;
      swatSiteView.replaceChildren();
    }
    if (swatUrlText) swatUrlText.textContent = 'Search or type a site';
  }

  function showSite(siteId: string) {
    const page = SITE_PAGES[siteId] ?? SITE_PAGES.instagram;
    if (swatHomeView) swatHomeView.hidden = true;
    if (swatSiteView) {
      swatSiteView.replaceChildren(createSiteCardElement(page, page.guarded));
      swatSiteView.hidden = false;
      animateViewSwap(swatSiteView);
    }
    if (swatUrlText) swatUrlText.textContent = page.url;
    return page;
  }

  const endSwatCat = () => {
    const pc = catWindow(guardFrame)?.PC;
    pc?.armIn?.();
    pc?.swat?.('done');
  };

  function renderTab(tab: BrowserTab) {
    if (!hitInProgress) {
      clearTimers();
      swatScene!.dataset.state = 'idle';
      endSwatCat();
    }
    if (tab.siteId && SITE_PAGES[tab.siteId]) showSite(tab.siteId);
    else showHome();
  }

  const tabBar = createTabBar(swatTabsEl, renderTab);

  const positionSwatBubble = () => {
    if (!swatBubble || !guardFrame || !swatScene) return;
    if (window.matchMedia('(max-width: 760px)').matches) {
      swatBubble.style.left = '';
      swatBubble.style.bottom = '';
      return;
    }
    const s = swatScene.getBoundingClientRect();
    const c = guardFrame.getBoundingClientRect();
    if (!s.width || !c.width) return;
    const cx = c.left - s.left + c.width / 2;
    const crownY = c.top - s.top + c.height * 0.14;
    const halfW = (swatBubble.offsetWidth || 120) / 2;
    const clampedX = Math.max(halfW + 10, Math.min(s.width - halfW - 10, cx));
    swatBubble.style.left = `${clampedX.toFixed(1)}px`;
    swatBubble.style.bottom = `${Math.max(40, s.height - crownY + 8).toFixed(1)}px`;
  };
  window.addEventListener('resize', positionSwatBubble);

  const armOpts = () => ({
    scene: swatScene,
    catFrame: guardFrame,
    targetEl: tabBar.activeCloseEl(),
    svg: swatArm,
    outline: swatArmOutline,
    core: swatArmCore,
    pawWrap: swatPawWrap,
  });
  const positionSwatArm = () => aimPawArm(armOpts());

  function launchReach(tabId: number) {
    const pc = catWindow(guardFrame)?.PC;
    swatScene!.dataset.state = 'reach';
    pc?.armOut?.('R', { x: 260, y: 74, front: false }, true);
    cancelArm = playPawArc(armOpts(), {
      reachMs: 600,
      holdMs: 300,
      retractMs: 700,
      onHit: () => {
        swatScene!.dataset.state = 'hit';
        hitInProgress = true;
        tabBar.closeTab(tabId, true);
      },
      onDone: () => {
        hitInProgress = false;
        swatScene!.dataset.state = 'idle';
        endSwatCat();
      },
    });
  }

  function playSwat(siteId = 'instagram') {
    clearTimers();
    tabBar.setActiveSite(siteId);
    const tabId = tabBar.activeId();
    const page = showSite(siteId);
    if (!page.guarded) {
      swatScene!.dataset.state = 'idle';
      endSwatCat();
      return;
    }

    const aim = positionSwatArm();
    const pc = catWindow(guardFrame)?.PC;
    pc?.swatAim?.(aim.dx, aim.dy);

    if (guardMode === 'gentle') {
      // Matches src-tauri/src/guard/mod.rs: gentle warns with a head shake only, no arm reach or tab close.
      if (swatBubble) swatBubble.textContent = `Easy on ${page.label}…`;
      if (swatToast) swatToast.textContent = `Gentle nudge: ${page.label} left open.`;
      positionSwatBubble();
      swatScene!.dataset.state = 'warn';
      pc?.swat?.('nono');
      swatTimers.push(
        window.setTimeout(() => {
          swatScene!.dataset.state = 'idle';
          endSwatCat();
        }, 2200)
      );
      return;
    }

    if (swatToast) swatToast.textContent = `${page.label} closed. Back to focus.`;

    if (guardMode === 'strict') {
      if (swatBubble) swatBubble.textContent = `No ${page.label}!`;
      positionSwatBubble();
      launchReach(tabId);
      return;
    }

    // Warn first: count down and shake head before reaching out to close.
    if (swatBubble) swatBubble.textContent = `Closing ${page.label} in 2…`;
    positionSwatBubble();
    swatScene!.dataset.state = 'open';
    pc?.swat?.('nono');

    swatTimers.push(
      window.setTimeout(() => {
        if (swatBubble) swatBubble.textContent = `Closing ${page.label} in 1…`;
        positionSwatBubble();
      }, 600)
    );
    swatTimers.push(
      window.setTimeout(() => {
        if (swatBubble) swatBubble.textContent = `Closing ${page.label}…`;
        positionSwatBubble();
        launchReach(tabId);
      }, 1200)
    );
  }

  swatNewTabBtn?.addEventListener('click', () => {
    clearTimers();
    swatScene!.dataset.state = 'idle';
    endSwatCat();
    tabBar.openNewTab();
  });

  swatHomeBtn?.addEventListener('click', () => {
    clearTimers();
    swatScene!.dataset.state = 'idle';
    endSwatCat();
    tabBar.setActiveSite(null);
    showHome();
  });

  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const next = button.dataset.guardMode as DemoGuardMode | undefined;
      if (!next) return;
      guardMode = next;
      modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      playSwat('instagram');
    });
  });

  favButtons.forEach((button) => {
    button.addEventListener('click', () => playSwat(button.dataset.swatFav ?? 'instagram'));
  });

  swatTrigger?.addEventListener('click', () => playSwat('instagram'));

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    let played = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !played) {
            played = true;
            window.setTimeout(() => playSwat('instagram'), 450);
            observer.disconnect();
          }
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(swatScene);
  }
}
