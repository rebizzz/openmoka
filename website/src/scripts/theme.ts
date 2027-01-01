// Website theme picker: persists the selected palette and updates every page.
const STORAGE_KEY = 'openmoka-theme';
const THEMES = ['midnight', 'paper', 'ocean'] as const;
type ThemeName = (typeof THEMES)[number];
const LABELS: Record<ThemeName, string> = {
  midnight: 'Midnight',
  paper: 'Paper',
  ocean: 'Ocean',
};
const META_COLORS: Record<ThemeName, string> = {
  midnight: '#07090d',
  paper: '#f8f3ea',
  ocean: '#040b12',
};
const PANEL_FRAME_SELECTOR = 'iframe[src*="panel.html"]';
const boundPanelFrames = new WeakSet<HTMLIFrameElement>();
let currentTheme: ThemeName = 'midnight';

function isTheme(value: string | null): value is ThemeName {
  return !!value && (THEMES as readonly string[]).includes(value);
}

function panelUrl(frame: HTMLIFrameElement, theme: ThemeName | null): URL | null {
  try {
    const url = new URL(frame.src, window.location.href);
    if (url.origin !== window.location.origin) return null;
    if (theme) url.searchParams.set('theme', theme);
    return url;
  } catch {
    return null;
  }
}

function postPanelTheme(frame: HTMLIFrameElement, theme: ThemeName): void {
  const url = panelUrl(frame, null);
  if (!url) return;
  try {
    frame.contentWindow?.postMessage({ type: 'moka-theme', theme }, window.location.origin);
    if (url.searchParams.get('theme') !== theme) {
      url.searchParams.set('theme', theme);
      frame.contentWindow?.history.replaceState(null, '', url.toString());
    }
  } catch {
    // The iframe document may not be ready yet. Its load handler retries.
  }
}

function syncPanelThemes(theme: ThemeName): void {
  currentTheme = theme;
  document.querySelectorAll<HTMLIFrameElement>(PANEL_FRAME_SELECTOR).forEach((frame) => {
    const url = panelUrl(frame, null);
    if (!url) return;
    if (!boundPanelFrames.has(frame)) {
      boundPanelFrames.add(frame);
      frame.addEventListener('load', () => postPanelTheme(frame, currentTheme));
      const existing = url.searchParams.get('theme');
      if (existing !== theme && (existing !== null || theme !== 'midnight')) {
        const next = new URL(url);
        next.searchParams.set('theme', theme);
        frame.src = next.toString();
      }
    }
    postPanelTheme(frame, theme);
  });
}

function closeMenus(focusToggle = false): void {
  let openToggle: HTMLButtonElement | null = null;
  document.querySelectorAll<HTMLElement>('[data-theme-menu]').forEach((menu) => {
    if (!menu.hidden) {
      openToggle = menu
        .closest<HTMLElement>('[data-theme-picker]')
        ?.querySelector<HTMLButtonElement>('[data-theme-toggle]') ?? null;
    }
    menu.hidden = true;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
  });
  if (focusToggle) openToggle?.focus();
}

function applyTheme(theme: ThemeName): void {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll<HTMLElement>('[data-theme-picker]').forEach((picker) => {
    const label = picker.querySelector<HTMLElement>('[data-theme-label]');
    if (label) label.textContent = LABELS[theme];
    picker.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((option) => {
      option.setAttribute('aria-selected', String(option.dataset.setTheme === theme));
    });
  });
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META_COLORS[theme]);
  syncPanelThemes(theme);
}

function initTheme(): void {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    saved = null;
  }
  applyTheme(isTheme(saved) ? saved : 'midnight');

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((toggle) => {
    const openMenu = (): void => {
      const picker = toggle.closest<HTMLElement>('[data-theme-picker]');
      const menu = picker?.querySelector<HTMLElement>('[data-theme-menu]');
      if (!menu) return;
      closeMenus();
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      menu.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
    };
    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const picker = toggle.closest<HTMLElement>('[data-theme-picker]');
      const menu = picker?.querySelector<HTMLElement>('[data-theme-menu]');
      if (!menu) return;
      if (menu.hidden) openMenu();
      else closeMenus();
    });
    toggle.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((option) => {
    option.addEventListener('click', () => {
      const value = option.dataset.setTheme ?? null;
      if (!isTheme(value)) return;
      applyTheme(value);
      closeMenus(true);
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch {
        // Private mode: theme still applies for this page view.
      }
    });
    option.addEventListener('keydown', (event) => {
      const menu = option.closest<HTMLElement>('[data-theme-menu]');
      if (!menu) return;
      const options = Array.from(menu.querySelectorAll<HTMLButtonElement>('[data-set-theme]'));
      const index = options.indexOf(option);
      let next = -1;
      if (event.key === 'ArrowDown') next = (index + 1) % options.length;
      else if (event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = options.length - 1;
      if (next >= 0) {
        event.preventDefault();
        options[next]?.focus();
      }
    });
  });

  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!target?.closest('[data-theme-picker]')) closeMenus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.querySelector('[data-theme-menu]:not([hidden])')) {
      closeMenus(true);
    }
  });
}

initTheme();
