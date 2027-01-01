import { $, $$ } from './dom';

export function fitPanelShell(shell: HTMLElement): void {
  const frame = shell.querySelector<HTMLIFrameElement>('iframe');
  const width = shell.clientWidth;
  if (!frame || !width) return;
  const virtualW = 860;
  const scale = width / virtualW;
  const height = shell.clientHeight;
  frame.style.width = `${virtualW}px`;
  frame.style.height = height ? `${Math.ceil(height / scale)}px` : '680px';
  frame.style.transform = `translateX(-50%) scale(${scale})`;
}

export function initPanelScaling(): void {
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
}

export function initPanelJumps(): void {
  const jumpButtons = $$<HTMLButtonElement>('[data-panel-jump]');
  const showcaseFrame = $<HTMLIFrameElement>('[data-showcase-panel-frame]');
  if (!jumpButtons.length || !showcaseFrame) return;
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
