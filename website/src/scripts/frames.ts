import { $, $$, catWindow } from './dom';

const ARM_COLORS: Record<string, string> = {
  black: '#141318',
  tuxedo: '#141318',
  ginger: '#e58a3a',
  tabby: '#8c939e',
  white: '#f6f3ee',
  siamese: '#4e3a2f',
  blue: '#7d8b9e',
  calico: '#f6f3ee',
  tortoiseshell: '#141318',
  longhair: '#8c939e',
};

export interface CatFramesHandle {
  catFrames: HTMLIFrameElement[];
  heroFrame: HTMLIFrameElement | null;
  guardFrame: HTMLIFrameElement | null;
  swatScene: HTMLElement | null;
  setTyping: (on: boolean) => void;
  isTyping: () => boolean;
}

export function initCatFrames(): CatFramesHandle {
  const catFrames = $$<HTMLIFrameElement>('[data-cat-frame]');
  const frameRole = (frame: HTMLIFrameElement): string => frame.dataset.catFrame ?? '';
  const heroFrame = catFrames.find((frame) => frameRole(frame) === 'hero') ?? null;
  const guardFrame = catFrames.find((frame) => frameRole(frame) === 'guard') ?? null;
  const swatScene = $<HTMLElement>('[data-swat]');
  const deskScene = $<HTMLElement>('.desk-scene');

  let currentCoat = 'black';
  const wardrobe: Record<string, string> = { headwear: 'crown', eyewear: 'glasses', neckwear: '' };
  const deskStyle: Record<string, string> = { kb: 'classic', mouse: 'classic', clock: 'classic' };

  function syncFrame(frame: HTMLIFrameElement) {
    const pc = catWindow(frame)?.PC;
    if (!pc) return;
    pc.coat?.(currentCoat);
    pc.accessory?.('headwear', wardrobe.headwear);
    pc.accessory?.('eyewear', wardrobe.eyewear);
    pc.accessory?.('neckwear', wardrobe.neckwear);
    pc.set?.('kb', deskStyle.kb);
    pc.set?.('mouse', deskStyle.mouse);
    pc.set?.('clock', deskStyle.clock);
    pc.set?.('keypop', true);
  }

  function injectFrameStyle(frame: HTMLIFrameElement): boolean {
    const doc = frame.contentDocument;
    if (!doc?.head) return false;
    if (doc.getElementById('site-frame-style')) return true;
    const style = doc.createElement('style');
    style.id = 'site-frame-style';
    style.textContent = `
      html { color-scheme: light !important; }
      html, body { background: transparent !important; overflow: hidden !important; }
      .app {
        padding: 0 !important; min-height: 0 !important; max-width: none !important;
        width: 100% !important; height: 100% !important; margin: 0 !important;
        display: flex !important; align-items: center !important; justify-content: center !important;
      }
      .stage { gap: 0 !important; }
      .time-bar, .bubble, .task-note, .task-mini { display: none !important; }
      html:not(.site-nap) #overlay { display: none !important; }
      .cat-area { width: min(300px, 92vw, 84vh) !important; cursor: grab; }
      .cat-area:active { cursor: grabbing; }
    `;
    doc.head.append(style);
    return true;
  }

  function lockCatTimer(frame: HTMLIFrameElement): void {
    if (frame === heroFrame) return;
    const doc = frame.contentDocument;
    if (!doc?.documentElement || doc.documentElement.dataset.timerLocked === '1') return;
    doc.documentElement.dataset.timerLocked = '1';
    const clockSelector = '#tomato, #clock, #clockText, #clockBar';
    const blockClock = (event: Event) => {
      const target = event.target as Element | null;
      if (!target?.closest(clockSelector)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    doc.addEventListener('pointerdown', blockClock, true);
    doc.addEventListener('wheel', blockClock, { capture: true, passive: false });
    doc.addEventListener('dblclick', blockClock, true);
    doc.addEventListener(
      'keydown',
      (event: KeyboardEvent) => {
        if (event.code !== 'Space') return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true
    );
  }

  function setupCatFrame(frame: HTMLIFrameElement) {
    frame.setAttribute('scrolling', 'no');
    const markReady = () => {
      if (injectFrameStyle(frame)) frame.dataset.ready = '1';
    };
    const start = () => {
      const doc = frame.contentDocument;
      if (doc?.head) injectFrameStyle(frame);
      lockCatTimer(frame);
      if (!doc?.querySelector('#cat')) return;
      const deadline = performance.now() + 5000;
      const waitForCat = () => {
        injectFrameStyle(frame);
        lockCatTimer(frame);
        if (catWindow(frame)?.PC) {
          syncFrame(frame);
          markReady();
          return;
        }
        if (performance.now() < deadline) window.setTimeout(waitForCat, 50);
        else markReady();
      };
      waitForCat();
    };
    frame.addEventListener('load', start);
    start();
  }

  catFrames.forEach(setupCatFrame);

  // Coat picker
  const coatButtons = $$<HTMLButtonElement>('[data-coat]');
  const coatName = $<HTMLElement>('[data-coat-name]');
  const coatBlurb = $<HTMLElement>('[data-coat-blurb]');
  const applyCoatToScene = (coat: string) => {
    const color = ARM_COLORS[coat] ?? '#141318';
    const isLight = /^#(f|e|d)/i.test(color);
    const edge = isLight ? 'rgba(42, 36, 32, .22)' : 'transparent';
    swatScene?.style.setProperty('--arm-core', color);
    swatScene?.style.setProperty('--arm-edge', edge);
    deskScene?.style.setProperty('--arm-core', color);
    deskScene?.style.setProperty('--arm-edge', edge);
  };
  applyCoatToScene(currentCoat);

  coatButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const { coat, name, blurb } = button.dataset;
      if (!coat) return;
      currentCoat = coat;
      coatButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      if (coatName) coatName.textContent = name ?? 'Cat';
      if (coatBlurb) coatBlurb.textContent = blurb ?? '';
      applyCoatToScene(coat);
      catFrames.forEach(syncFrame);
    });
  });

  // Dress-up tabs and tiles
  const dressTabs = $$<HTMLButtonElement>('[data-dress-tab]');
  const dressPanels = $$<HTMLElement>('[data-dress-panel]');
  const dressItems = $$<HTMLButtonElement>('[data-dress-item]');

  function updateDressPressed() {
    dressItems.forEach((item) => {
      const slot = item.dataset.slot ?? '';
      const value = item.dataset.value ?? '';
      const on = slot in wardrobe ? wardrobe[slot] === value : deskStyle[slot] === value;
      item.setAttribute('aria-pressed', String(on));
    });
  }

  dressTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.dressTab;
      if (!id) return;
      dressTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('on', active);
        t.setAttribute('aria-selected', String(active));
      });
      dressPanels.forEach((panel) => {
        panel.hidden = panel.dataset.dressPanel !== id;
      });
    });
  });

  dressItems.forEach((item) => {
    item.addEventListener('click', () => {
      const slot = item.dataset.slot ?? '';
      const value = item.dataset.value ?? '';
      if (!slot || !value) return;
      if (slot in wardrobe) wardrobe[slot] = wardrobe[slot] === value ? '' : value;
      else deskStyle[slot] = value;
      updateDressPressed();
      catFrames.forEach(syncFrame);
    });
  });

  // Hero typing play + real wall clock
  const typeToggle = $<HTMLButtonElement>('[data-type-toggle]');
  const typeLabel = $<HTMLElement>('[data-type-label]');
  let typingOn = false;

  const isEditableTarget = (target: EventTarget | null): boolean => {
    const el = target as HTMLElement | null;
    if (!el || typeof el.tagName !== 'string') return false;
    if (el.isContentEditable) return true;
    return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT';
  };

  function setTyping(on: boolean) {
    typingOn = on;
    typeToggle?.setAttribute('aria-pressed', String(on));
    if (typeLabel) {
      typeLabel.textContent = on
        ? 'Listening. Type anywhere (Esc to stop)'
        : 'Click here, then type to play';
    }
  }

  function handleTypingKey(event: KeyboardEvent, fromIframe: boolean): void {
    if (!typingOn) return;
    if (event.key === 'Escape') {
      if (fromIframe) event.preventDefault();
      setTyping(false);
      return;
    }
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!fromIframe && isEditableTarget(event.target)) return;
    let code = '';
    if (event.key === 'Backspace') {
      code = 'Backspace';
    } else if (event.key.length === 1) {
      code =
        event.code ||
        (event.key === ' '
          ? 'Space'
          : /^[a-z]$/i.test(event.key)
            ? `Key${event.key.toUpperCase()}`
            : event.key);
    }
    if (!code) return;
    event.preventDefault();
    if (fromIframe) {
      event.stopPropagation();
      event.stopImmediatePropagation();
    }
    catWindow(heroFrame)?.PC?.key?.(code);
  }

  const bindTypingWindow = (): void => {
    const doc = heroFrame?.contentDocument;
    if (!doc?.documentElement || doc.documentElement.dataset.typingBound === '1') return;
    doc.documentElement.dataset.typingBound = '1';
    doc.addEventListener('keydown', (event) => handleTypingKey(event, true), true);
  };

  typeToggle?.addEventListener('click', () => setTyping(!typingOn));
  window.addEventListener('keydown', (event) => handleTypingKey(event, false));
  heroFrame?.addEventListener('load', bindTypingWindow);
  bindTypingWindow();

  document.addEventListener('pointerdown', (event) => {
    if (!typingOn) return;
    const target = event.target as Element | null;
    if (target?.closest('[data-type-toggle]') || target?.closest('[data-cat-frame="hero"]')) return;
    setTyping(false);
  });

  const heroTime = $<HTMLElement>('[data-hero-time]');
  const syncRealTime = () => {
    if (heroTime) {
      heroTime.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
  };
  syncRealTime();
  window.setInterval(syncRealTime, 30000);

  return {
    catFrames,
    heroFrame,
    guardFrame,
    swatScene,
    setTyping,
    isTyping: () => typingOn,
  };
}
