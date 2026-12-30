// Small, dependency-free interactions for the OpenMoka landing page.

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document): T | null =>
  root.querySelector(sel) as T | null;
const $$ = <T extends HTMLElement>(sel: string, root: ParentNode = document): T[] =>
  Array.from(root.querySelectorAll(sel)) as T[];

/* ---------- Live cat iframes (the real app cat UI running in browser mode) ---------- */
interface CatWindow extends Window {
  PC?: {
    coat?: (coat: string) => void;
    accessory?: (slot: string, value?: string) => void;
    set?: (key: string, value: unknown) => void;
    key?: (code: string) => void;
    swat?: (stage: string) => void;
    swatAim?: (dx: number, dy: number) => void;
    armOut?: (side: string, look?: { x: number; y: number; front?: boolean }, angry?: boolean) => void;
    armIn?: () => void;
  };
}

const catFrames = $$<HTMLIFrameElement>('[data-cat-frame]');
const frameRole = (frame: HTMLIFrameElement): string => frame.dataset.catFrame ?? '';
const heroFrame = catFrames.find((frame) => frameRole(frame) === 'hero') ?? null;
const guardFrame = catFrames.find((frame) => frameRole(frame) === 'guard') ?? null;

let currentCoat = 'black';
const wardrobe: Record<string, string> = { headwear: 'crown', eyewear: 'glasses', neckwear: '' };
const deskStyle: Record<string, string> = { kb: 'classic', mouse: 'classic', clock: 'classic' };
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

function catWindow(frame: HTMLIFrameElement | null): CatWindow | null {
  if (!frame) return null;
  try {
    return frame.contentWindow as CatWindow | null;
  } catch {
    return null;
  }
}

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

function injectFrameStyle(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument;
  if (!doc || doc.getElementById('site-frame-style')) return;
  const style = doc.createElement('style');
  style.id = 'site-frame-style';
  style.textContent = `
    html, body { background: transparent !important; overflow: hidden !important; }
    .app {
      padding: 0 !important; min-height: 0 !important; max-width: none !important;
      width: 100% !important; height: 100% !important; margin: 0 !important;
      display: flex !important; align-items: center !important; justify-content: center !important;
    }
    .stage { gap: 0 !important; }
    .time-bar, .bubble, #overlay, .task-note, .task-mini { display: none !important; }
    .cat-area { width: min(300px, 92vw, 84vh) !important; }
  `;
  doc.head.append(style);
}

function setupCatFrame(frame: HTMLIFrameElement) {
  const start = () => {
    const doc = frame.contentDocument;
    if (!doc?.querySelector('#cat')) return;
    injectFrameStyle(frame);
    const deadline = performance.now() + 5000;
    const waitForCat = () => {
      if (catWindow(frame)?.PC) {
        syncFrame(frame);
        return;
      }
      if (performance.now() < deadline) window.setTimeout(waitForCat, 80);
    };
    waitForCat();
  };
  frame.addEventListener('load', start);
  start();
}

catFrames.forEach(setupCatFrame);

/* ---------- Coat picker ---------- */
const coatButtons = $$<HTMLButtonElement>('[data-coat]');
const coatName = $<HTMLElement>('[data-coat-name]');
const coatBlurb = $<HTMLElement>('[data-coat-blurb]');
const swatScene = $<HTMLElement>('[data-swat]');

function applyCoatToScene(coat: string) {
  swatScene?.style.setProperty('--arm-core', ARM_COLORS[coat] ?? '#141318');
}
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

/* ---------- Dress-up tabs and tiles ---------- */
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
    if (slot in wardrobe) {
      wardrobe[slot] = wardrobe[slot] === value ? '' : value;
    } else {
      deskStyle[slot] = value;
    }
    updateDressPressed();
    catFrames.forEach(syncFrame);
  });
});

/* ---------- Hero typing play + clock sync ---------- */
const typeToggle = $<HTMLButtonElement>('[data-type-toggle]');
const typeLabel = $<HTMLElement>('[data-type-label]');
const heroClock = $<HTMLElement>('[data-hero-clock]');
let typingOn = false;

function setTyping(on: boolean) {
  typingOn = on;
  typeToggle?.setAttribute('aria-pressed', String(on));
  if (typeLabel) typeLabel.textContent = on ? 'Listening… type anywhere (Esc to stop)' : 'Click here, then type to play';
}

typeToggle?.addEventListener('click', () => setTyping(!typingOn));

window.addEventListener('keydown', (event) => {
  if (!typingOn) return;
  if (event.key === 'Escape') {
    setTyping(false);
    return;
  }
  if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'ContextMenu'].includes(event.key)) return;
  event.preventDefault();
  const code =
    event.code ||
    (event.key === ' '
      ? 'Space'
      : event.key.length === 1
        ? `Key${event.key.toUpperCase()}`
        : event.key);
  catWindow(heroFrame)?.PC?.key?.(code);
});

document.addEventListener('pointerdown', (event) => {
  if (!typingOn) return;
  const target = event.target as Element | null;
  if (target?.closest('[data-type-toggle]') || target?.closest('[data-cat-frame="hero"]')) return;
  setTyping(false);
});

const heroTime = $<HTMLElement>('[data-hero-time]');
function syncRealTime() {
  if (heroTime) heroTime.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
syncRealTime();
window.setInterval(syncRealTime, 30000);
window.setInterval(() => {
  const text = heroFrame?.contentDocument?.getElementById('time')?.textContent?.trim();
  if (text && heroClock) heroClock.textContent = text;
}, 500);

/* ---------- Desktop preview windows ---------- */
const popButtons = $$<HTMLButtonElement>('[data-open]');
const popWindows = $$<HTMLElement>('[data-pop]');

function closePops() {
  popWindows.forEach((win) => {
    win.hidden = true;
  });
  popButtons.forEach((btn) => btn.setAttribute('aria-expanded', 'false'));
}

function fitPanelShell(shell: HTMLElement) {
  const frame = shell.querySelector<HTMLIFrameElement>('iframe');
  const width = shell.clientWidth;
  if (!frame || !width) return;
  const scale = width / 1024;
  frame.style.transform = `translateX(-50%) scale(${scale})`;
}

function fitAllPanels() {
  $$<HTMLElement>('[data-panel-shell]').forEach(fitPanelShell);
}

window.addEventListener('resize', fitAllPanels);
if ('ResizeObserver' in window) {
  const panelObserver = new ResizeObserver((entries) => {
    for (const entry of entries) fitPanelShell(entry.target as HTMLElement);
  });
  $$<HTMLElement>('[data-panel-shell]').forEach((shell) => panelObserver.observe(shell));
}
requestAnimationFrame(fitAllPanels);
window.setTimeout(fitAllPanels, 600);

function openPop(name: string) {
  const win = popWindows.find((el) => el.dataset.pop === name);
  if (!win) return;
  const wasOpen = !win.hidden;
  closePops();
  if (wasOpen) return;
  win.hidden = false;
  popButtons.forEach((btn) => {
    if (btn.dataset.open === name) btn.setAttribute('aria-expanded', 'true');
  });
  requestAnimationFrame(() => {
    $$<HTMLElement>('[data-panel-shell]', win).forEach(fitPanelShell);
  });
}

popButtons.forEach((button) => {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    openPop(button.dataset.open ?? '');
  });
});
$$<HTMLButtonElement>('[data-pop-close]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    closePops();
  });
});
$$<HTMLButtonElement>('[data-pop-min]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    closePops();
  });
});
$$<HTMLButtonElement>('[data-pop-max]').forEach((button) => {
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    const win = button.closest<HTMLElement>('.pop-window');
    if (!win) return;
    win.classList.toggle('maxed');
    requestAnimationFrame(() => {
      $$<HTMLElement>('[data-panel-shell]', win).forEach(fitPanelShell);
    });
  });
});

$$<HTMLElement>('.pop-window').forEach((win) => {
  const bar = win.querySelector<HTMLElement>('.pop-bar');
  if (!bar) return;
  bar.addEventListener('pointerdown', (event) => {
    const target = event.target as Element | null;
    if (target?.closest('button') || win.classList.contains('maxed')) return;
    const scene = win.parentElement;
    if (!scene) return;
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
      const nextLeft = Math.max(
        -rect.width + 90,
        Math.min(sceneRect.width - 70, startLeft + moveEvent.clientX - startX)
      );
      const nextTop = Math.max(0, Math.min(sceneRect.height - 40, startTop + moveEvent.clientY - startY));
      win.style.left = `${nextLeft}px`;
      win.style.top = `${nextTop}px`;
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
$('.desk-scene')?.addEventListener('click', (event) => {
  const target = event.target as Element | null;
  if (target?.closest('.pop-window, .dicon, .desk-dock, .hero-pet, .hero-bubble, .hero-bubble')) return;
  closePops();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closePops();
  if (typingOn) setTyping(false);
});

/* ---------- Hero browser preview (interactive mini browser) ---------- */
const FAV_PAGES: Record<string, { title: string; url: string; intro: string; items: string[] }> = {
  instagram: {
    title: 'Instagram',
    url: 'instagram.com',
    intro: 'A feed that is very good at eating a focus session.',
    items: ['Stories from people you met once', 'Reels you did not ask for', 'Explore: five more minutes'],
  },
  tiktok: {
    title: 'TikTok',
    url: 'tiktok.com',
    intro: 'Short videos, long detours.',
    items: ['For You: one more clip', 'A recipe you will never make', 'A cat video (ironic)'],
  },
  youtube: {
    title: 'YouTube',
    url: 'youtube.com',
    intro: 'A few videos you probably do not need right now.',
    items: ['Recommended for you', 'One more short clip', 'A ten-minute rabbit hole'],
  },
  x: {
    title: 'X',
    url: 'x.com',
    intro: 'Everything happening, all at once.',
    items: ['Trending now', 'A thread with 47 replies', 'Breaking: something loud'],
  },
  reddit: {
    title: 'Reddit',
    url: 'reddit.com',
    intro: 'Just one thread, then back to work. Probably.',
    items: ['r/todayilearned', 'r/AskReddit', 'r/mildlyinteresting'],
  },
  netflix: {
    title: 'Netflix',
    url: 'netflix.com',
    intro: 'Are you still watching?',
    items: ['Continue watching', 'Top 10 today', 'Something new'],
  },
  wikipedia: {
    title: 'Wikipedia',
    url: 'wikipedia.org',
    intro: 'You came for one date and opened nine tabs.',
    items: ['Random article', 'List of unusual topics', 'See also: another rabbit hole'],
  },
  khanacademy: {
    title: 'Khan Academy',
    url: 'khanacademy.org',
    intro: 'A useful place, but not what the timer is for.',
    items: ['Continue learning', 'Recommended practice', 'Explore courses'],
  },
  spotify: {
    title: 'Spotify',
    url: 'spotify.com',
    intro: 'A quiet playlist for the next session.',
    items: ['Low piano', 'Rain on a window', 'Slow strings'],
  },
};
const browserForm = $<HTMLFormElement>('[data-browser-form]');
const browserInput = $<HTMLInputElement>('[data-browser-input]');
const browserHome = $<HTMLButtonElement>('[data-browser-home]');
const browserHomeView = $<HTMLElement>('[data-browser-view="home"]');
const browserPageView = $<HTMLElement>('[data-browser-view="page"]');

function showBrowserHome() {
  if (browserHomeView) browserHomeView.hidden = false;
  if (browserPageView) {
    browserPageView.hidden = true;
    browserPageView.replaceChildren();
  }
  if (browserInput) browserInput.value = '';
}

function showBrowserPage(title: string, url: string, intro: string, items: string[]) {
  if (!browserPageView) return;
  const wrap = document.createElement('div');
  wrap.className = 'browser-site';
  const heading = document.createElement('h4');
  heading.textContent = title;
  const address = document.createElement('p');
  address.className = 'bs-url';
  address.textContent = url;
  const blurb = document.createElement('p');
  blurb.className = 'bs-intro';
  blurb.textContent = intro;
  const list = document.createElement('ul');
  list.className = 'bs-list';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    list.append(li);
  });
  wrap.append(heading, address, blurb, list);
  browserPageView.replaceChildren(wrap);
  browserPageView.hidden = false;
  if (browserHomeView) browserHomeView.hidden = true;
  if (browserInput) browserInput.value = url;
}

$$<HTMLButtonElement>('[data-fav]').forEach((button) => {
  button.addEventListener('click', () => {
    const id = button.dataset.fav ?? '';
    const page = FAV_PAGES[id];
    if (page) showBrowserPage(page.title, page.url, page.intro, page.items);
  });
});
browserHome?.addEventListener('click', showBrowserHome);
browserForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = browserInput?.value.trim() ?? '';
  if (!query) {
    showBrowserHome();
    return;
  }
  showBrowserPage(
    `Search: ${query}`,
    `search.openmoka.local/?q=${query}`,
    'A few local results to get you back to your work.',
    ['OpenMoka help and shortcuts', 'Focus timer basics', 'How Focus Guard closes tabs']
  );
});

/* ---------- Focus guard swat demo ---------- */
const swatTabLabel = $<HTMLElement>('[data-swat-tab-label]');
const swatTrigger = $<HTMLButtonElement>('[data-swat-trigger]');
let swatTimers: number[] = [];

function endSwatCat() {
  const pc = catWindow(guardFrame)?.PC;
  pc?.armIn?.();
  pc?.swat?.('done');
}

function playSwat() {
  if (!swatScene) return;
  swatTimers.forEach((id) => window.clearTimeout(id));
  swatTimers = [];
  swatScene.dataset.state = 'reach';
  if (swatTabLabel) swatTabLabel.textContent = 'Videos';
  const pc = catWindow(guardFrame)?.PC;
  pc?.swatAim?.(260, -220);
  pc?.swat?.('nono');
  pc?.armOut?.('R', { x: 300, y: 76, front: false }, true);
  swatTimers.push(
    window.setTimeout(() => {
      if (swatScene) swatScene.dataset.state = 'hit';
      if (swatTabLabel) swatTabLabel.textContent = 'New Tab';
    }, 650)
  );
  swatTimers.push(
    window.setTimeout(() => {
      if (swatScene) swatScene.dataset.state = 'back';
    }, 1700)
  );
  swatTimers.push(
    window.setTimeout(() => {
      if (swatScene) swatScene.dataset.state = 'idle';
      if (swatTabLabel) swatTabLabel.textContent = 'Videos';
      endSwatCat();
    }, 2280)
  );
}

swatTrigger?.addEventListener('click', playSwat);

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (swatScene && !reduceMotion && 'IntersectionObserver' in window) {
  let played = false;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && !played) {
          played = true;
          window.setTimeout(playSwat, 500);
          observer.disconnect();
        }
      }
    },
    { threshold: 0.45 }
  );
  observer.observe(swatScene);
}

/* ---------- Ambient sound mixer (bundled recordings + local noise) ---------- */
type SoundId = 'rain' | 'thunder' | 'ocean' | 'birds' | 'grass' | 'paddy' | 'stream' | 'fire' | 'white' | 'brown';

const SOUND_FILES: Partial<Record<SoundId, string>> = {
  rain: 'rain.mp3',
  thunder: 'thunder.mp3',
  ocean: 'ocean.mp3',
  birds: 'birds.mp3',
  grass: 'grass.mp3',
  paddy: 'paddy.mp3',
  stream: 'stream.mp3',
};

const MIX_LEVELS: Record<string, { label: string; levels: Partial<Record<SoundId, number>> }> = {
  'window-rain': { label: 'Window rain', levels: { rain: 60, thunder: 18 } },
  'deep-focus': { label: 'Deep focus', levels: { brown: 45, rain: 35 } },
  seaside: { label: 'Seaside', levels: { ocean: 55, birds: 15 } },
  countryside: { label: 'Countryside', levels: { birds: 40, grass: 40, paddy: 20 } },
  'by-fire': { label: 'By the fire', levels: { fire: 55, rain: 20 } },
  'evening-field': { label: 'Evening field', levels: { paddy: 50, grass: 25 } },
};

const ALL_SOUND_IDS: SoundId[] = ['rain', 'thunder', 'ocean', 'birds', 'grass', 'paddy', 'stream', 'fire', 'white', 'brown'];
const levels: Record<SoundId, number> = {
  rain: 0,
  thunder: 0,
  ocean: 0,
  birds: 0,
  grass: 0,
  paddy: 0,
  stream: 0,
  fire: 0,
  white: 0,
  brown: 0,
};

interface SynthVoice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}
const soundTiles = $$<HTMLButtonElement>('[data-sound]');
const mixButtons = $$<HTMLButtonElement>('[data-mix]');
const soundToggle = $<HTMLButtonElement>('[data-sound-toggle]');
const soundStatus = $<HTMLElement>('[data-sound-status]');
const masterRange = $<HTMLInputElement>('[data-sound-master]');
const masterOut = $<HTMLElement>('[data-sound-master-out]');
const fileAudios = new Map<SoundId, HTMLAudioElement>();
const synthVoices = new Map<SoundId, SynthVoice>();
let audioCtx: AudioContext | null = null;
let playing = false;
let master = masterRange ? Number(masterRange.value) / 100 : 0.65;
let activeMix: string | null = null;

function ensureAudioCtx(): AudioContext | null {
  if (audioCtx) return audioCtx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  return audioCtx;
}

function makeNoiseBuffer(ctx: AudioContext, id: SoundId): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 4);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  if (id === 'brown') {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
  } else if (id === 'fire') {
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      const pop = Math.random() < 0.0008 ? (Math.random() * 2 - 1) * 1.6 : 0;
      data[i] = last * 2.2 + pop * 0.8 + white * 0.04;
    }
  } else {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function ensureSynth(id: SoundId): SynthVoice | null {
  const ctx = ensureAudioCtx();
  if (!ctx) return null;
  const existing = synthVoices.get(id);
  if (existing) return existing;
  const source = ctx.createBufferSource();
  source.buffer = makeNoiseBuffer(ctx, id);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = id === 'brown' ? 420 : 900;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  const voice: SynthVoice = { source, gain };
  synthVoices.set(id, voice);
  return voice;
}

function ensureFileAudio(id: SoundId): HTMLAudioElement | null {
  const file = SOUND_FILES[id];
  if (!file) return null;
  let el = fileAudios.get(id);
  if (!el) {
    el = new Audio(`/cat-demo/sounds/ambient/${file}`);
    el.loop = true;
    el.preload = 'auto';
    fileAudios.set(id, el);
  }
  return el;
}

function applySound(id: SoundId) {
  const level = levels[id];
  const volume = Math.min(1, (level / 100) * master * 0.8);
  const file = SOUND_FILES[id];
  if (file) {
    const el = ensureFileAudio(id);
    if (!el) return;
    if (playing && level > 0) {
      el.volume = volume;
      if (el.paused) void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
    return;
  }
  const ctx = audioCtx;
  const voice = playing && level > 0 ? ensureSynth(id) : synthVoices.get(id);
  if (voice && ctx) {
    voice.gain.gain.setTargetAtTime(playing ? (level / 100) * master * 0.22 : 0, ctx.currentTime, 0.05);
  }
}

function applyMixer() {
  ALL_SOUND_IDS.forEach(applySound);
}

function updateSoundUI() {
  soundTiles.forEach((tile) => {
    const id = tile.dataset.sound as SoundId;
    tile.setAttribute('aria-pressed', String((levels[id] ?? 0) > 0));
  });
  mixButtons.forEach((button) => button.classList.toggle('on', button.dataset.mix === activeMix));
  if (soundToggle) soundToggle.textContent = playing ? 'Pause ambience' : 'Play ambience';
  const active = ALL_SOUND_IDS.filter((id) => levels[id] > 0);
  if (soundStatus) {
    if (playing) {
      const mixLabel = activeMix ? MIX_LEVELS[activeMix]?.label : '';
      soundStatus.textContent = mixLabel
        ? `${mixLabel} mix · playing locally`
        : `${active.length} sound${active.length === 1 ? '' : 's'} · playing locally`;
    } else if (active.length) {
      soundStatus.textContent = 'Paused · press play to listen';
    } else {
      soundStatus.textContent = 'Pick a sound or a mix';
    }
  }
  if (masterOut && masterRange) masterOut.textContent = `${masterRange.value}%`;
}

function startPlaying() {
  const ctx = ensureAudioCtx();
  if (ctx) void ctx.resume().catch(() => undefined);
  playing = true;
  applyMixer();
  updateSoundUI();
}

function stopPlaying() {
  playing = false;
  fileAudios.forEach((el) => el.pause());
  const ctx = audioCtx;
  if (ctx) {
    synthVoices.forEach((voice) => voice.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04));
  }
  updateSoundUI();
}

function setActiveMix(id: string) {
  const mix = MIX_LEVELS[id];
  if (!mix) return;
  ALL_SOUND_IDS.forEach((soundId) => {
    levels[soundId] = mix.levels[soundId] ?? 0;
  });
  activeMix = id;
  if (!playing) startPlaying();
  else {
    applyMixer();
    updateSoundUI();
  }
}

soundTiles.forEach((tile) => {
  tile.addEventListener('click', () => {
    const id = tile.dataset.sound as SoundId;
    if (!id) return;
    levels[id] = (levels[id] ?? 0) > 0 ? 0 : 55;
    activeMix = null;
    if (!playing && ALL_SOUND_IDS.some((soundId) => levels[soundId] > 0)) startPlaying();
    else {
      applyMixer();
      updateSoundUI();
    }
  });
});

mixButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const id = button.dataset.mix;
    if (!id) return;
    if (activeMix === id && playing) {
      stopPlaying();
      return;
    }
    setActiveMix(id);
  });
});

soundToggle?.addEventListener('click', () => {
  if (playing) {
    stopPlaying();
    return;
  }
  if (!ALL_SOUND_IDS.some((id) => levels[id] > 0)) {
    setActiveMix('window-rain');
    return;
  }
  startPlaying();
});

masterRange?.addEventListener('input', () => {
  master = Number(masterRange.value) / 100;
  if (masterOut) masterOut.textContent = `${masterRange.value}%`;
  if (playing) applyMixer();
});
updateSoundUI();

/* ---------- Inline typing demo (used on comparison/timer pages) ---------- */
const typingInput = $<HTMLInputElement>('[data-typing-input]');
typingInput?.addEventListener('keydown', (event) => {
  if (event.key.length !== 1 && event.key !== 'Backspace') return;
  const code = event.key === 'Backspace' ? 'Backspace' : event.code || `Key${event.key.toUpperCase()}`;
  catFrames.forEach((frame) => catWindow(frame)?.PC?.key?.(code));
});

/* ---------- Focus timer widget (used on the cat Pomodoro page) ---------- */
const timerRing = $<HTMLElement>('[data-timer-ring]');
const timerText = $<HTMLElement>('[data-timer-text]');
const timerLabel = $<HTMLElement>('[data-timer-label]');
const timerStart = $<HTMLButtonElement>('[data-timer-start]');
const timerReset = $<HTMLButtonElement>('[data-timer-reset]');
const modeButtons = $$<HTMLButtonElement>('[data-timer-mode]');
const DURATIONS: Record<string, number> = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
let timerMode = 'focus';
let timeLeft = DURATIONS.focus;
let timerId: number | null = null;

function drawTimer() {
  const total = DURATIONS[timerMode];
  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  if (timerText) timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  if (timerRing) timerRing.style.setProperty('--p', `${(timeLeft / total) * 100}%`);
  if (timerLabel) timerLabel.textContent = timerMode === 'focus' ? 'FOCUS' : timerMode === 'short' ? 'SHORT BREAK' : 'LONG BREAK';
}
function stopTimer() {
  if (timerId != null) window.clearInterval(timerId);
  timerId = null;
  if (timerStart) timerStart.textContent = 'Start';
}
function startTimer() {
  if (timerId != null) {
    stopTimer();
    return;
  }
  if (timerStart) timerStart.textContent = 'Pause';
  timerId = window.setInterval(() => {
    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      stopTimer();
    }
    drawTimer();
  }, 1000);
}
timerStart?.addEventListener('click', startTimer);
timerReset?.addEventListener('click', () => {
  stopTimer();
  timeLeft = DURATIONS[timerMode];
  drawTimer();
});
modeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    timerMode = button.dataset.timerMode ?? 'focus';
    modeButtons.forEach((b) => b.classList.toggle('on', b === button));
    stopTimer();
    timeLeft = DURATIONS[timerMode];
    drawTimer();
  });
});
if (timerRing) drawTimer();
