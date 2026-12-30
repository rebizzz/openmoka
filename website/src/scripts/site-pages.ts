export interface DemoSitePage {
  id: string;
  label: string;
  url: string;
  guarded: boolean;
  bg: string;
  fg: string;
  mediaBg: string;
  mediaFg: string;
  mediaText: string;
  handle: string;
  showStories?: boolean;
  icon: string;
  tokens: string[];
}

export const SITE_PAGES: Record<string, DemoSitePage> = {
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    url: 'instagram.com',
    guarded: true,
    bg: 'linear-gradient(135deg, #f58529, #dd2a7b 55%, #8134af)',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #fde2d4, #f8d2df 55%, #e6d7f4)',
    mediaFg: '#6f5560',
    mediaText: 'Reels · five more minutes…',
    handle: '@daily.scroll',
    showStories: true,
    icon: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/>',
    tokens: ['instagram.com', 'instagram', 'insta'],
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    url: 'tiktok.com',
    guarded: true,
    bg: '#111015',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #1b1d28, #2b2135)',
    mediaFg: '#f5f2f8',
    mediaText: 'For You · one more clip…',
    handle: '@fyp.loop',
    icon: '<path fill="currentColor" d="M16 4v7.5a3.5 3.5 0 1 1-2.5-3.35V11a1.5 1.5 0 1 0 1 1.4V4h1.5Zm1.5 1c.5 1.4 1.6 2.3 3 2.5V9c-1.2-.1-2.2-.6-3-1.5V5Z"/>',
    tokens: ['tiktok.com', 'tiktok'],
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    url: 'youtube.com',
    guarded: true,
    bg: '#ff0000',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #2b2323, #4a1e1e)',
    mediaFg: '#fff4f2',
    mediaText: '▶ Recommended · one more video…',
    handle: 'Up next · 18:42',
    icon: '<path fill="currentColor" d="M10 8.5v7l6-3.5-6-3.5Z"/>',
    tokens: ['youtube.com', 'youtube', 'youtu.be'],
  },
  x: {
    id: 'x',
    label: 'X',
    url: 'x.com',
    guarded: true,
    bg: '#111015',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #f3f4f6, #e5e7eb)',
    mediaFg: '#27272a',
    mediaText: 'Trending · a 47-reply thread…',
    handle: '@timeline',
    icon: '<path fill="currentColor" d="M7 6h2.2l3 4.2L15.6 6H17l-4 5 4.4 7h-2.2l-3.3-4.8L8.1 18H6.6l4.4-5.4L7 6Z"/>',
    tokens: ['x.com', 'twitter.com', 'twitter'],
  },
  reddit: {
    id: 'reddit',
    label: 'Reddit',
    url: 'reddit.com',
    guarded: true,
    bg: '#ff4500',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #fff1eb, #fde1d5)',
    mediaFg: '#7c2d12',
    mediaText: 'r/todayilearned · just one thread…',
    handle: 'r/popular · 1.2k comments',
    icon: '<circle cx="12" cy="13" r="6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="12.5" r="1" fill="currentColor"/><circle cx="14" cy="12.5" r="1" fill="currentColor"/>',
    tokens: ['reddit.com', 'reddit'],
  },
  netflix: {
    id: 'netflix',
    label: 'Netflix',
    url: 'netflix.com',
    guarded: true,
    bg: '#141414',
    fg: '#e50914',
    mediaBg: 'linear-gradient(135deg, #161618, #3b1215)',
    mediaFg: '#ffe4e6',
    mediaText: 'Continue watching · next episode…',
    handle: 'Season 2 · Ep 4',
    icon: '<path fill="currentColor" d="M7 5h3l4 9V5h3v14h-3l-4-9v9H7V5Z"/>',
    tokens: ['netflix.com', 'netflix'],
  },
  wikipedia: {
    id: 'wikipedia',
    label: 'Wikipedia',
    url: 'wikipedia.org',
    guarded: false,
    bg: '#f7f4ef',
    fg: '#1a1a1a',
    mediaBg: 'linear-gradient(135deg, #f9f7f2, #ece6dc)',
    mediaFg: '#3f3734',
    mediaText: 'From Wikipedia · nine tabs later…',
    handle: 'Featured article',
    icon: '<path fill="currentColor" d="M5 7h3l2 6 2-5h1l2 5 2-6h2l-3.4 10H14l-2-4.6L10 17H8.4L5 7Z"/>',
    tokens: ['wikipedia.org', 'wikipedia', 'wiki'],
  },
  khanacademy: {
    id: 'khanacademy',
    label: 'Khan Academy',
    url: 'khanacademy.org',
    guarded: false,
    bg: '#14bf96',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #e7faf4, #ccefe4)',
    mediaFg: '#134e4a',
    mediaText: 'Practice set · 4 questions left',
    handle: 'Continue learning',
    icon: '<path fill="currentColor" d="M12 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-5 8c2.6 0 4.5 1.8 5 4 .5-2.2 2.4-4 5-4 0 3.3-2.1 6-5 6s-5-2.7-5-6Z"/>',
    tokens: ['khanacademy.org', 'khan'],
  },
  spotify: {
    id: 'spotify',
    label: 'Spotify',
    url: 'spotify.com',
    guarded: false,
    bg: '#1db954',
    fg: '#fff',
    mediaBg: 'linear-gradient(135deg, #163022, #1d4a30)',
    mediaFg: '#ecfdf5',
    mediaText: '♪ Focus playlist · low piano & rain',
    handle: 'Now playing',
    icon: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M7 9.5c3.5-1 7-.8 10 .6M7.5 12.8c3-.8 6-.6 8.5.6M8.2 16c2.4-.6 4.8-.5 6.8.4"/>',
    tokens: ['spotify.com', 'spotify'],
  },
};

const EXTRA_GUARDED_TOKENS = ['facebook.com', 'facebook', 'twitch.tv', 'twitch'];

function matchesToken(lower: string, tok: string): boolean {
  return (
    lower === tok ||
    lower.startsWith(`${tok}/`) ||
    lower.includes(`.${tok}`) ||
    lower.includes(`//${tok}`) ||
    lower.split(/[^a-z0-9.]+/).includes(tok)
  );
}

export function matchSiteId(raw: string): string | null {
  const lower = raw.trim().toLowerCase();
  if (!lower) return null;
  for (const page of Object.values(SITE_PAGES)) {
    if (page.tokens.some((tok) => matchesToken(lower, tok))) return page.id;
  }
  return null;
}

export function isExtraGuardedQuery(raw: string): boolean {
  const lower = raw.trim().toLowerCase();
  return EXTRA_GUARDED_TOKENS.some((tok) => matchesToken(lower, tok));
}

export function createSiteCardElement(page: DemoSitePage, guardActive: boolean): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'swat-insta';

  const top = document.createElement('div');
  top.className = 'insta-top';

  const logo = document.createElement('span');
  logo.className = 'insta-logo';
  logo.style.background = page.bg;
  logo.style.color = page.fg;
  logo.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${page.icon}</svg>`;

  const name = document.createElement('b');
  name.textContent = page.label;
  top.append(logo, name);

  if (page.guarded && guardActive) {
    const chip = document.createElement('span');
    chip.className = 'insta-chip';
    chip.textContent = 'Focus guard';
    top.append(chip);
  }
  wrap.append(top);

  if (page.showStories) {
    const stories = document.createElement('div');
    stories.className = 'insta-stories';
    for (let i = 0; i < 5; i++) stories.append(document.createElement('span'));
    wrap.append(stories);
  }

  const post = document.createElement('div');
  post.className = 'insta-post';
  const head = document.createElement('div');
  head.className = 'insta-post-head';
  head.append(document.createElement('i'));
  const handle = document.createElement('span');
  handle.textContent = page.handle;
  head.append(handle);

  const media = document.createElement('div');
  media.className = 'insta-post-media';
  media.style.background = page.mediaBg;
  media.style.color = page.mediaFg;
  media.textContent = page.mediaText;

  post.append(head, media);
  wrap.append(post);
  return wrap;
}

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
  bendFactor?: number;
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

/** Smoothly animate the arm and paw together along the arc — reach, soft bap, hold, and humane retract. */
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

/** Retrigger a lightweight fade-and-slide transition when swapping browser views. */
export function animateViewSwap(el: HTMLElement | null): void {
  if (!el) return;
  el.classList.remove('view-swap');
  void el.offsetWidth;
  el.classList.add('view-swap');
}

export interface BrowserTab {
  id: number;
  siteId: string | null; // null = New Tab (Favorites)
  search?: string;
}

export interface TabBarController {
  tabs: BrowserTab[];
  activeId: () => number;
  activeTab: () => BrowserTab;
  activeTabEl: () => HTMLElement | null;
  activeCloseEl: () => HTMLElement | null;
  openNewTab: () => BrowserTab;
  setActiveSite: (siteId: string | null, search?: string) => void;
  closeTab: (id: number, animate?: boolean) => void;
  render: () => void;
}

/** Shared multi-tab controller used by both the Hero desk browser and Focus Guard demo. */
export function createTabBar(
  container: HTMLElement | null,
  onChange: (tab: BrowserTab) => void,
  maxTabs = 3
): TabBarController {
  let seq = 1;
  const tabs: BrowserTab[] = [{ id: seq++, siteId: null }];
  let currentId = tabs[0].id;
  let lastCreatedId: number | null = null;

  const activeTab = (): BrowserTab => tabs.find((t) => t.id === currentId) ?? tabs[0];

  function render() {
    if (!container) return;
    container.replaceChildren();
    for (const tab of tabs) {
      const wrap = document.createElement('div');
      wrap.className = [
        'ptab',
        tab.id === currentId ? 'active' : '',
        tab.id === lastCreatedId ? 'entering' : '',
      ]
        .filter(Boolean)
        .join(' ');
      if (tab.id === lastCreatedId) lastCreatedId = null;
      wrap.dataset.tabId = String(tab.id);

      const site = tab.siteId ? SITE_PAGES[tab.siteId] : null;
      const dot = document.createElement('span');
      dot.className = 'ptab-dot';
      dot.setAttribute('aria-hidden', 'true');
      if (site) {
        dot.style.background = site.bg;
        dot.style.color = site.fg;
        dot.innerHTML = `<svg viewBox="0 0 24 24">${site.icon}</svg>`;
      }
      wrap.append(dot);

      const labelBtn = document.createElement('button');
      labelBtn.type = 'button';
      labelBtn.role = 'tab';
      labelBtn.className = 'ptab-label';
      labelBtn.setAttribute('aria-selected', String(tab.id === currentId));
      labelBtn.textContent = site ? site.label : tab.search ? tab.search : 'New Tab';
      labelBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        currentId = tab.id;
        render();
        onChange(activeTab());
      });
      wrap.append(labelBtn);

      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'ptab-x';
      close.textContent = '×';
      close.setAttribute('aria-label', `Close ${labelBtn.textContent} tab`);
      close.addEventListener('click', (event) => {
        event.stopPropagation();
        closeTab(tab.id, false);
      });
      wrap.append(close);

      container.append(wrap);
    }
  }

  function openNewTab(): BrowserTab {
    if (tabs.length >= maxTabs) {
      const reuse = tabs.find((t) => t.siteId === null && !t.search);
      if (reuse) {
        currentId = reuse.id;
        render();
        onChange(reuse);
        return reuse;
      }
      tabs.shift();
    }
    const created: BrowserTab = { id: seq++, siteId: null };
    tabs.push(created);
    currentId = created.id;
    lastCreatedId = created.id;
    render();
    onChange(created);
    return created;
  }

  function setActiveSite(siteId: string | null, search?: string) {
    const tab = activeTab();
    tab.siteId = siteId;
    tab.search = search;
    render();
  }

  function closeTab(id: number, animate = false) {
    const finish = () => {
      const idx = tabs.findIndex((t) => t.id === id);
      if (idx < 0) return;
      if (tabs.length === 1) {
        tabs[0].siteId = null;
        tabs[0].search = undefined;
        currentId = tabs[0].id;
      } else {
        tabs.splice(idx, 1);
        if (currentId === id) {
          currentId = tabs[Math.max(0, idx - 1)].id;
        }
      }
      render();
      onChange(activeTab());
    };
    if (!animate || !container) {
      finish();
      return;
    }
    const el = container.querySelector<HTMLElement>(`.ptab[data-tab-id="${id}"]`);
    if (!el) {
      finish();
      return;
    }
    el.classList.add('closing');
    window.setTimeout(finish, 220);
  }

  const activeTabEl = () =>
    container?.querySelector<HTMLElement>(`.ptab[data-tab-id="${currentId}"]`) ?? null;
  const activeCloseEl = () =>
    activeTabEl()?.querySelector<HTMLElement>('.ptab-x') ?? activeTabEl();

  render();
  return {
    tabs,
    activeId: () => currentId,
    activeTab,
    activeTabEl,
    activeCloseEl,
    openNewTab,
    setActiveSite,
    closeTab,
    render,
  };
}
