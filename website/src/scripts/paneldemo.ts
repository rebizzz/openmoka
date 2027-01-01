const OPEN_URLS: Record<string, string> = {
  feature: 'https://github.com/rebizzz/openmoka/issues/new?labels=enhancement',
  bug: 'https://github.com/rebizzz/openmoka/issues/new?labels=bug',
  help: 'https://github.com/rebizzz/openmoka#readme',
  site: 'https://github.com/rebizzz/openmoka',
  releases: 'https://github.com/rebizzz/openmoka/releases',
};

const boundDocs = new WeakSet<Document>();

function injectPanelFrameStyle(doc: Document): void {
  if (doc.getElementById('site-panel-frame-style')) return;
  const style = doc.createElement('style');
  style.id = 'site-panel-frame-style';
  style.textContent = `
    html, body { overflow: hidden !important; }
    * { scrollbar-width: none !important; }
    *::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; }
  `;
  (doc.head ?? doc.documentElement).append(style);
}

function bindPanelDocument(doc: Document): void {
  injectPanelFrameStyle(doc);
  if (boundDocs.has(doc)) return;
  boundDocs.add(doc);

  const handle = (event: Event): void => {
    const target = event.target as Element | null;
    if (!target) return;

    const openEl = target.closest<HTMLElement>('[data-open]');
    if (openEl) {
      const id = openEl.dataset.open ?? '';
      const url = OPEN_URLS[id];
      if (!url) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    const refresh = target.closest<HTMLButtonElement>('[data-refresh-doctor]');
    if (refresh) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const label = refresh.dataset.siteLabel ?? refresh.textContent ?? 'Refresh';
      refresh.dataset.siteLabel = label;
      refresh.disabled = true;
      refresh.textContent = 'Checked just now';
      const card = refresh.closest('.card');
      card?.setAttribute('data-refreshed-at', String(Date.now()));
      window.setTimeout(() => {
        if (!refresh.isConnected) return;
        refresh.disabled = false;
        refresh.textContent = label;
      }, 1200);
    }
  };

  doc.addEventListener('pointerdown', handle, true);
  doc.addEventListener(
    'click',
    (event) => {
      if ((event as MouseEvent).detail === 0) handle(event);
    },
    true
  );
}

function bindPanelFrame(frame: HTMLIFrameElement): void {
  const bind = (): void => {
    const doc = frame.contentDocument;
    if (doc) bindPanelDocument(doc);
  };
  frame.addEventListener('load', bind);
  bind();
}

export function initDemoPanelLinks(): void {
  const frames = Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe.panel-frame'));
  frames.forEach((frame) => {
    bindPanelFrame(frame);
  });
}
