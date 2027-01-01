import { $, $$ } from './dom';
import { fitPanelShell } from './deskpanels';

export interface DeskPopupOptions {
  setBubble: (text: string, autoHideMs?: number) => void;
  isGuardActive: () => boolean;
  onBrowserClose?: () => void;
  onEscape?: () => void;
}

export function initDeskPopups(opts: DeskPopupOptions): { closePops: () => void } {
  const popButtons = $$<HTMLButtonElement>('[data-open]');
  const popWindows = $$<HTMLElement>('[data-pop]');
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
    if (name === 'browser') opts.onBrowserClose?.();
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
    if (name === 'panel') opts.setBubble('Pick a coat or preset.');
    else if (name === 'notes') opts.setBubble('One task at a time.');
    else if (name === 'browser') {
      opts.setBubble(opts.isGuardActive() ? 'Focus guard is watching.' : 'Guard is paused.');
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
    opts.onEscape?.();
  });

  return { closePops };
}
