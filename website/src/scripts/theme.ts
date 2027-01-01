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

function closeMenus(): void {
  document.querySelectorAll<HTMLElement>('[data-theme-menu]').forEach((menu) => {
    menu.hidden = true;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-expanded', 'false');
  });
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
    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const picker = toggle.closest<HTMLElement>('[data-theme-picker]');
      const menu = picker?.querySelector<HTMLElement>('[data-theme-menu]');
      if (!menu) return;
      const willOpen = menu.hidden;
      closeMenus();
      menu.hidden = !willOpen;
      toggle.setAttribute('aria-expanded', String(willOpen));
      if (willOpen) {
        menu.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((option) => {
    option.addEventListener('click', () => {
      const value = option.dataset.setTheme ?? null;
      if (!isTheme(value)) return;
      applyTheme(value);
      closeMenus();
      try {
        localStorage.setItem(STORAGE_KEY, value);
      } catch {
        // Private mode: theme still applies for this page view.
      }
    });
  });

  document.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (!target?.closest('[data-theme-picker]')) closeMenus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenus();
  });
}

initTheme();
