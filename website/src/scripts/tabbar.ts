import { SITE_PAGES } from './sitedata';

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
  customGuarded?: string;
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
    tab.customGuarded = undefined;
    render();
  }

  function closeTab(id: number, animate = false) {
    const finish = () => {
      const idx = tabs.findIndex((t) => t.id === id);
      if (idx < 0) return;
      if (tabs.length === 1) {
        tabs[0].siteId = null;
        tabs[0].search = undefined;
        tabs[0].customGuarded = undefined;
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
