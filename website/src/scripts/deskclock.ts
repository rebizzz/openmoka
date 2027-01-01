interface ClockState {
  text: string;
  frac: number;
  observed: boolean;
}

export function formatHeroClock(secs: number): string {
  const safe = Math.max(0, secs);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

export function createDeskClock() {
  const clockStates = new WeakMap<Document, ClockState>();

  const applyDeskClock = (doc: Document, text: string, frac: number) => {
    const catTime = doc.getElementById('time');
    if (catTime && catTime.textContent !== text) catTime.textContent = text;
    const lcd = doc.getElementById('clockText');
    if (lcd && lcd.textContent !== text) lcd.textContent = text;
    const bar = doc.getElementById('clockBar');
    const width = (frac * 44).toFixed(2);
    if (bar && bar.getAttribute('width') !== width) bar.setAttribute('width', width);
    if (doc.documentElement.classList.contains('site-nap')) {
      const overlay = doc.getElementById('overlay');
      if (overlay && overlay.hidden) overlay.hidden = false;
    }
  };

  const ensureClockObserver = (doc: Document, state: ClockState) => {
    if (state.observed) return;
    const lcd = doc.getElementById('clockText');
    const bar = doc.getElementById('clockBar');
    if (!lcd || !bar) return;
    const observer = new MutationObserver(() => applyDeskClock(doc, state.text, state.frac));
    observer.observe(lcd, { childList: true, characterData: true, subtree: true });
    observer.observe(bar, { attributes: true, attributeFilter: ['width'] });
    const overlay = doc.getElementById('overlay');
    if (overlay) observer.observe(overlay, { attributes: true, attributeFilter: ['hidden'] });
    state.observed = true;
  };

  const syncDeskClock = (frame: HTMLIFrameElement | null, text: string, frac: number) => {
    const doc = frame?.contentDocument;
    if (!doc) return;
    let state = clockStates.get(doc);
    if (!state) {
      state = { text, frac, observed: false };
      clockStates.set(doc, state);
    }
    state.text = text;
    state.frac = frac;
    ensureClockObserver(doc, state);
    applyDeskClock(doc, text, frac);
  };

  return { syncDeskClock };
}
