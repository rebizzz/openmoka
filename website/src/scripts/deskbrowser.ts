import { $, $$ } from './dom';
import { isExtraGuardedQuery, matchSiteId, SITE_PAGES, type DemoSitePage } from './sitedata';
import { createSiteCardElement } from './sitecard';
import { animateViewSwap, createTabBar, type BrowserTab, type TabBarController } from './tabbar';
import { isHeroGuardActive, type HeroDeskState } from './deskstate';

export interface DeskBrowserOptions {
  state: HeroDeskState;
  setBubble: (text: string, autoHideMs?: number) => void;
  cancelGuard: () => void;
  triggerGuardClose: (siteLabel: string, tabId: number) => void;
}

export interface GuardedTabTarget {
  label: string;
  id: number;
}

export interface DeskBrowserHandle {
  tabBar: TabBarController;
  getActiveGuardedTarget: () => GuardedTabTarget | null;
}

export function createDeskBrowser(opts: DeskBrowserOptions): DeskBrowserHandle {
  const browserForm = $<HTMLFormElement>('[data-browser-form]');
  const browserInput = $<HTMLInputElement>('[data-browser-input]');
  const browserHome = $<HTMLButtonElement>('[data-browser-home]');
  const browserHomeView = $<HTMLElement>('[data-browser-view="home"]');
  const browserPageView = $<HTMLElement>('[data-browser-view="page"]');
  const browserTabsEl = $<HTMLElement>('[data-browser-tabs]');
  const browserNewTabBtn = $<HTMLButtonElement>('[data-browser-newtab]');

  const isGuardActive = () => isHeroGuardActive(opts.state);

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

  function customGuardedPage(query: string): DemoSitePage {
    return {
      id: 'custom',
      label: query,
      url: query,
      guarded: true,
      bg: '#d9573b',
      fg: '#fff',
      mediaBg: '#ffe8e0',
      mediaFg: '#8c2e1c',
      mediaText: isGuardActive() ? 'Focus guard is watching this site' : 'Focus paused, tab stays open',
      handle: 'Distracting site',
      icon: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/>',
      tokens: [],
    };
  }

  function renderActiveTab(tab: BrowserTab) {
    if (tab.siteId && SITE_PAGES[tab.siteId]) {
      showSitePage(SITE_PAGES[tab.siteId]);
    } else if (tab.customGuarded) {
      showSitePage(customGuardedPage(tab.customGuarded));
    } else if (tab.search) {
      showSearchPage(tab.search);
    } else {
      showBrowserHome();
    }
  }

  const tabBar = createTabBar(browserTabsEl, (tab) => {
    if (!opts.state.guardHitInProgress) opts.cancelGuard();
    renderActiveTab(tab);
    if (!opts.state.guardHitInProgress && isGuardActive() && tab.siteId && SITE_PAGES[tab.siteId]?.guarded) {
      opts.triggerGuardClose(SITE_PAGES[tab.siteId].label, tab.id);
    }
  });

  browserNewTabBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    opts.cancelGuard();
    tabBar.openNewTab();
  });

  $$<HTMLButtonElement>('[data-fav]').forEach((button) => {
    button.addEventListener('click', () => {
      const page = SITE_PAGES[button.dataset.fav ?? ''];
      if (!page) return;
      opts.cancelGuard();
      tabBar.setActiveSite(page.id);
      showSitePage(page);
      if (page.guarded && isGuardActive()) opts.triggerGuardClose(page.label, tabBar.activeId());
      else if (!page.guarded) opts.setBubble('Good choice. Carry on.');
    });
  });

  browserHome?.addEventListener('click', () => {
    opts.cancelGuard();
    tabBar.setActiveSite(null);
    showBrowserHome();
  });

  browserForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = browserInput?.value.trim() ?? '';
    opts.cancelGuard();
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
      if (page.guarded && isGuardActive()) opts.triggerGuardClose(page.label, tabBar.activeId());
      return;
    }
    if (isExtraGuardedQuery(query)) {
      tabBar.setActiveSite(null, query);
      const active = tabBar.activeTab();
      active.customGuarded = query;
      showSitePage(customGuardedPage(query));
      if (isGuardActive()) opts.triggerGuardClose(query, tabBar.activeId());
      return;
    }
    tabBar.setActiveSite(null, query);
    showSearchPage(query);
  });

  const getActiveGuardedTarget = (): GuardedTabTarget | null => {
    const tab = tabBar.activeTab();
    const page = tab.siteId ? SITE_PAGES[tab.siteId] : tab.customGuarded ? customGuardedPage(tab.customGuarded) : null;
    if (!page?.guarded) return null;
    return { label: page.label, id: tab.id };
  };

  return { tabBar, getActiveGuardedTarget };
}
