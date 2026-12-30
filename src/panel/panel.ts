import {
  IS_DESKTOP,
  onPanelCommand,
  sendPanel,
  type PanelCommand,
  type PanelMessage,
} from '../shared/bridge';
import { ACC_IDS, AMBG, AMBI, DESK_COL, MIXES } from './panel-assets';
import type {
  AboutInfo,
  Diary,
  HistoryEntry,
  LogEntry,
  MenuModel,
  MenuSubItem,
  PanelViewState,
  TodoItem,
} from './panel-types';
import { buildPanelHtml, esc, fitAccessories } from './panel-view';

const $id = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const state: PanelViewState = {
  page: new URLSearchParams(location.search).get('page') || 'timer',
  model: [],
  history: {},
  info: {},
  diary: {
    log: [],
    task: '',
    ask: null,
    todos: [],
    settings: {},
    guardSites: [],
  },
  doneDay: 0,
  calOff: 0,
  wardTab: 'Headwear',
  deskTab: 'Keyboard style',
};

let sliding = false;
let redrawing = false;
let lastHTML = '';
const lastLv: Record<string, number> = {};
const DEMO = !IS_DESKTOP && new URLSearchParams(location.search).get('demo') === '1';
let demoAction: ((path: number[]) => void) | null = null;
let demoAmbientToggle: ((id: string) => void) | null = null;
let demoSetAmbientLevel: ((id: string, value: number) => void) | null = null;
let demoMix: ((index: number) => void) | null = null;

if (window.MOKA_SPRITES && typeof window.MOKA_SPRITES.mountDefs === 'function') {
  window.MOKA_SPRITES.mountDefs();
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

function parseLog(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (entry): entry is LogEntry =>
      isRecord(entry) &&
      typeof entry.at === 'number' &&
      typeof entry.d === 'string' &&
      typeof entry.h === 'number' &&
      typeof entry.m === 'number' &&
      typeof entry.t === 'string'
  );
}

function parseTodos(raw: unknown): TodoItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is TodoItem => isRecord(item) && typeof item.id === 'string' && typeof item.t === 'string'
  );
}

function parseDiary(raw: unknown, previous: Diary): Diary {
  if (!isRecord(raw)) return previous;
  return {
    log: parseLog(raw.log),
    task: typeof raw.task === 'string' ? raw.task : '',
    ask: typeof raw.ask === 'number' ? raw.ask : null,
    todos: parseTodos(raw.todos),
    settings: isRecord(raw.settings) ? raw.settings : {},
    guardSites: Array.isArray(raw.guardSites)
      ? raw.guardSites.filter((site): site is string => typeof site === 'string')
      : previous.guardSites,
  };
}

function parseHistory(raw: unknown): Record<string, HistoryEntry> {
  if (!isRecord(raw)) return {};
  const out: Record<string, HistoryEntry> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    out[key] = {
      count: typeof value.count === 'number' ? value.count : 0,
      minutes: typeof value.minutes === 'number' ? value.minutes : 0,
    };
  }
  return out;
}

function morph(el: Element, to: Element, keep: Element | null): void {
  const a = [...el.childNodes];
  const b = [...to.childNodes];
  b.forEach((node, i) => {
    const oldNode = a[i];
    if (!oldNode || oldNode.nodeType !== node.nodeType || oldNode.nodeName !== node.nodeName) {
      if (oldNode) el.replaceChild(node, oldNode);
      else el.appendChild(node);
      return;
    }
    if (oldNode === keep) return;
    if (node.nodeType !== 1) {
      if (oldNode.nodeValue !== node.nodeValue) oldNode.nodeValue = node.nodeValue;
      return;
    }
    const oldEl = oldNode as Element;
    const newEl = node as Element;
    for (const attr of [...oldEl.attributes]) {
      if (!newEl.hasAttribute(attr.name)) oldEl.removeAttribute(attr.name);
    }
    for (const attr of [...newEl.attributes]) {
      if (oldEl.getAttribute(attr.name) !== attr.value) oldEl.setAttribute(attr.name, attr.value);
    }
    if (oldEl.tagName === 'INPUT') {
      const oldInput = oldEl as HTMLInputElement;
      const newInput = newEl as HTMLInputElement;
      if (oldInput.value !== newInput.value) oldInput.value = newInput.value;
      if (oldInput.checked !== newInput.checked) oldInput.checked = newInput.checked;
    }
    morph(oldEl, newEl, keep);
  });
  for (let i = a.length - 1; i >= b.length; i--) {
    if (a[i].parentNode === el) el.removeChild(a[i]);
  }
}

function render(
  model?: MenuModel,
  stats?: Record<string, HistoryEntry>,
  about?: AboutInfo,
  diary?: unknown
): void {
  if (model) state.model = model;
  if (stats) state.history = parseHistory(stats);
  if (about) state.info = about;
  if (diary !== undefined) state.diary = parseDiary(diary, state.diary);

  const html = buildPanelHtml(state);
  if (html === lastHTML || sliding) return;
  lastHTML = html;

  const root = $id('root');
  const oldMain = document.querySelector('main') as HTMLElement | null;
  const samePage = !!oldMain && oldMain.dataset.view === state.page;
  const keepScroll = samePage ? oldMain!.scrollTop : 0;
  const active = document.activeElement;
  const keepEl =
    active && ['taskIn', 'todoIn'].includes(active.id) ? active : null;

  redrawing = true;
  if (!oldMain) {
    root.innerHTML = html;
  } else {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    morph(root, tmp, keepEl);
  }
  redrawing = false;

  const mainEl = document.querySelector('main') as HTMLElement | null;
  if (mainEl) mainEl.scrollTop = !samePage || mainEl !== oldMain ? 0 : keepScroll;
  if (state.page === 'cat') fitAccessories();
}

function openModal(html: string): void {
  $id('modalCard').innerHTML = html;
  $id('modalBackdrop').classList.add('open');
}

function closeModal(): void {
  $id('modalBackdrop').classList.remove('open');
}

function openSitesEditor(): void {
  const current = (state.diary.guardSites || []).join(', ');
  openModal(`
    <h3>Distracting sites</h3>
    <p>During focus, keep scrolling on any of these sites and your cat will swat the tab. Separate sites with commas.</p>
    <textarea id="sitesArea" spellcheck="false">${esc(current)}</textarea>
    <div class="modal-actions">
      <button class="btn small" id="sitesReset">Reset defaults</button>
      <button class="btn small" id="sitesCancel">Cancel</button>
      <button class="btn small primary" id="sitesSave">Save</button>
    </div>
  `);
  $id('sitesCancel').onclick = closeModal;
  $id('sitesReset').onclick = () => {
    $id<HTMLTextAreaElement>('sitesArea').value =
      'youtube.com, instagram.com, tiktok.com, reddit.com, x.com, twitter.com, facebook.com, twitch.tv';
  };
  $id('sitesSave').onclick = () => {
    const list = $id<HTMLTextAreaElement>('sitesArea')
      .value.split(',')
      .map((site) => site.trim())
      .filter(Boolean);
    if (DEMO) {
      state.diary.guardSites = list;
      closeModal();
      render();
      return;
    }
    sendPanel({ type: 'guardSites', guardSites: list });
    closeModal();
  };
}

function showPermHelp(kind: string): void {
  const platform = state.info.platform || 'linux';
  if (kind === 'input') {
    if (platform === 'windows') {
      openModal(`
        <h3>Input monitoring on Windows</h3>
        <p>OpenMoka uses standard Windows low-level hooks and works automatically without extra permissions.</p>
        <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
      `);
    } else if (platform === 'macos') {
      openModal(`
        <h3>Accessibility on macOS</h3>
        <p>Grant OpenMoka Accessibility permission in System Settings › Privacy &amp; Security › Accessibility for global keystrokes and tab control.</p>
        <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
      `);
    } else {
      openModal(`
        <h3>Global keystroke access on Linux Wayland</h3>
        <p>On Wayland, apps are isolated from other apps' keystrokes for security. To let OpenMoka see keystrokes globally across every Wayland app, add your user to the <code>input</code> group (or on NixOS, add <code>"input"</code> to <code>extraGroups</code>) and log out/in:</p>
        <pre>sudo usermod -aG input $USER</pre>
        <p>X11 and XWayland apps already work automatically without extra setup.</p>
        <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
      `);
    }
  } else {
    openModal(`
      <h3>Browser control</h3>
      <p>OpenMoka checks active browser window titles (${
        platform === 'linux'
          ? 'Wayland wlr-foreign-toplevel, Hyprland, Sway, Niri, KDE, or X11'
          : platform === 'windows'
          ? 'Windows foreground process and window'
          : 'macOS front window'
      }) and closes distracting tabs with ${platform === 'macos' ? 'Cmd+W' : 'Ctrl+W'}.</p>
      <div class="modal-actions"><button class="btn small primary" id="permOk">Got it</button></div>
    `);
  }
  $id('permOk').onclick = closeModal;
}

function showInfoModal(kind: string): void {
  if (kind === 'privacy') {
    openModal(`
      <h3>Privacy &amp; local storage</h3>
      <p>OpenMoka collects zero telemetry, analytics, crash reports, or network requests. Your timer presets, focus stats, sticky notes, and distracting-site list are stored locally on your machine.</p>
      <div class="modal-actions"><button class="btn small primary" id="infoOk">Got it</button></div>
    `);
  } else if (kind === 'license') {
    openModal(`
      <h3>GNU AGPL v3.0 License</h3>
      <p>OpenMoka is free, open-source software licensed under the <strong>GNU Affero General Public License v3.0 (AGPL-3.0-only)</strong>, with CC0 public-domain keyboard and ambient sound packs.</p>
      <p>Full license text and corresponding source code are available in the <a href="https://github.com/rebizzz/openmoka" target="_blank" rel="noreferrer">OpenMoka repository</a>.</p>
      <div class="modal-actions"><button class="btn small primary" id="infoOk">Close</button></div>
    `);
  } else {
    openModal(`
      <h3>Quick guide</h3>
      <p>Drag the desktop clock up/down (or scroll) to adjust minutes, pat the cat to make it purr, drag the cat or clock to reposition it, or type <code>catnip</code> anywhere for a surprise.</p>
      <div class="modal-actions"><button class="btn small primary" id="infoOk">Close</button></div>
    `);
  }
  $id('infoOk').onclick = closeModal;
}

$id('modalBackdrop').addEventListener('click', (event) => {
  if ((event.target as HTMLElement).id === 'modalBackdrop') closeModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeModal();
});

function actPanelTarget(target: HTMLElement): void {
  const pageBtn = target.closest<HTMLElement>('[data-page]');
  if (pageBtn) {
    state.page = pageBtn.dataset.page || 'timer';
    render();
    return;
  }
  const wardBtn = target.closest<HTMLElement>('[data-ward]');
  if (wardBtn) {
    state.wardTab = wardBtn.dataset.ward || 'Headwear';
    render();
    return;
  }
  const deskBtn = target.closest<HTMLElement>('[data-desk]');
  if (deskBtn) {
    state.deskTab = deskBtn.dataset.desk || 'Keyboard style';
    render();
    return;
  }
  const doneDayBtn = target.closest<HTMLElement>('[data-doneday]');
  if (doneDayBtn) {
    state.doneDay = Number(doneDayBtn.dataset.doneday) || 0;
    render();
    return;
  }
  const calBtn = target.closest<HTMLButtonElement>('[data-cal]');
  if (calBtn) {
    if (!calBtn.disabled) {
      state.calOff = Math.min(0, state.calOff + (Number(calBtn.dataset.cal) || 0));
      render();
    }
    return;
  }
  const noteBtn = target.closest<HTMLElement>('[data-note]');
  if (noteBtn) {
    state.diary.settings = { ...state.diary.settings, note: noteBtn.dataset.note };
    sendPanel({ type: 'set', key: 'note', value: noteBtn.dataset.note });
    render();
    return;
  }
  const taskNoteBtn = target.closest<HTMLElement>('[data-tasknote]');
  if (taskNoteBtn) {
    state.diary.settings = { ...state.diary.settings, taskNote: taskNoteBtn.dataset.tasknote };
    sendPanel({ type: 'set', key: 'taskNote', value: taskNoteBtn.dataset.tasknote });
    render();
    return;
  }
  const noteColorBtn = target.closest<HTMLElement>('[data-notecolor]');
  if (noteColorBtn) {
    state.diary.settings = { ...state.diary.settings, noteColor: noteColorBtn.dataset.notecolor };
    sendPanel({ type: 'set', key: 'noteColor', value: noteColorBtn.dataset.notecolor });
    render();
    return;
  }
  if (target.closest('[data-todo-park]')) {
    if (state.diary.task) {
      state.diary.todos.unshift({ id: 'tmp', t: state.diary.task });
      state.diary.task = '';
    }
    sendPanel({ type: 'todo', todo: { op: 'park' } });
    render();
    return;
  }
  const todoEl = target.closest<HTMLElement>(
    '[data-todo-done], [data-todo-undo], [data-todo-del], [data-todo-pick]'
  );
  if (todoEl) {
    const dataset = todoEl.dataset;
    const [op, id] = dataset.todoDone
      ? (['done', dataset.todoDone] as const)
      : dataset.todoUndo
      ? (['undo', dataset.todoUndo] as const)
      : dataset.todoDel
      ? (['del', dataset.todoDel] as const)
      : (['pick', dataset.todoPick] as const);
    const item = state.diary.todos.find((todo) => todo.id === id);
    if (item) {
      if (op === 'done') item.done = Date.now();
      else if (op === 'undo') delete item.done;
      else if (op === 'del') state.diary.todos = state.diary.todos.filter((todo) => todo !== item);
      else {
        state.diary.todos = state.diary.todos.filter((todo) => todo !== item);
        if (state.diary.task && state.diary.ask == null) {
          state.diary.todos.unshift({ id: 'tmp', t: state.diary.task });
        }
        state.diary.task = item.t;
      }
    }
    sendPanel({ type: 'todo', todo: { op, id } });
    render();
    return;
  }
  const taskDoneBtn = target.closest<HTMLElement>('[data-task-done]');
  if (taskDoneBtn) {
    const done = taskDoneBtn.dataset.taskDone === '1';
    if (done && state.diary.ask == null) state.diary.task = '';
    sendPanel({ type: 'taskDone', done });
    state.diary.ask = null;
    render();
    return;
  }
  if (target.closest('[data-refresh-doctor]')) {
    sendPanel({ type: 'refreshDoctor' });
    return;
  }
  const copyBtn = target.closest<HTMLButtonElement>('[data-copy-diag]');
  if (copyBtn) {
    const payload = JSON.stringify(
      {
        version: state.info.version,
        platform: state.info.platform,
        doctor: state.info.doctor || null,
      },
      null,
      2
    );
    navigator.clipboard?.writeText(payload).catch(() => {});
    copyBtn.textContent = 'Copied';
    setTimeout(() => {
      if (copyBtn.isConnected) copyBtn.textContent = 'Copy JSON';
    }, 1500);
    return;
  }
  const openEl = target.closest<HTMLElement>('[data-open]');
  if (openEl) {
    const targetId = openEl.dataset.open || 'help';
    if (targetId === 'privacy') showInfoModal('privacy');
    else sendPanel({ type: 'open', target: targetId });
    return;
  }
  const ambientToggle = target.closest<HTMLElement>('[data-ambt]');
  if (ambientToggle) {
    const id = ambientToggle.dataset.ambt || '';
    if (!id) return;
    if (DEMO && demoAmbientToggle) {
      demoAmbientToggle(id);
      return;
    }
    const row = document.querySelector<HTMLInputElement>(`input[data-amb="${id}"]`);
    const current = row ? Number(row.value) : 0;
    if (current) lastLv[id] = current;
    sendPanel({ type: 'ambient', ambient: id, level: current ? 0 : lastLv[id] || 50 });
    return;
  }
  const mixEl = target.closest<HTMLElement>('[data-mix]');
  if (mixEl) {
    const index = Number(mixEl.dataset.mix);
    if (mixEl.hasAttribute('aria-pressed')) {
      if (DEMO && demoMix) {
        demoMix(index);
        return;
      }
      const mix = MIXES[index];
      if (mix) sendPanel({ type: 'ambientMix', ambientMix: mix[1] });
    } else {
      const mix = MIXES[index];
      if (mix) sendPanel({ type: 'ambientMix', ambientMix: mix[1] });
    }
    return;
  }
  const pathBtn = target.closest<HTMLButtonElement>('[data-p]');
  if (pathBtn && !pathBtn.disabled && pathBtn.dataset.p) {
    if (DEMO && demoAction) {
      demoAction(pathBtn.dataset.p.split('.').map(Number));
      return;
    }
    sendPanel({
      type: 'path',
      path: pathBtn.dataset.p.split('.').map(Number),
    });
  }
}

function commitTask(el: HTMLInputElement): void {
  const value = el.value.replace(/\s+/g, ' ').trim();
  if (value !== state.diary.task) {
    state.diary.task = value;
    sendPanel({ type: 'task', task: value });
  }
}

document.addEventListener('pointerdown', (event) => {
  const target = event.target as HTMLElement;
  if (event.button === 0 && !target.closest('.modal-card')) actPanelTarget(target);
});
document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  if (event.detail === 0 && !target.closest('.modal-card')) actPanelTarget(target);
});
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.matches('input[data-amb]')) {
    sliding = true;
    const value = Number(input.value);
    const id = input.dataset.amb || '';
    lastLv[id] = value || lastLv[id] || 50;
    input.style.setProperty('--v', value + '%');
    const out = input.nextElementSibling;
    if (out) out.textContent = value + '%';
    if (DEMO && demoSetAmbientLevel) {
      demoSetAmbientLevel(id, value);
      return;
    }
    sendPanel({ type: 'ambient', ambient: id, level: value });
  }
});
document.addEventListener(
  'pointerdown',
  (event) => {
    if ((event.target as HTMLElement).matches('input[data-amb]')) sliding = true;
  },
  true
);
document.addEventListener('pointerup', () => {
  sliding = false;
});
document.addEventListener('pointercancel', () => {
  sliding = false;
});
document.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.matches('input[data-amb]')) sliding = false;
  if (input.id === 'taskIn' && !redrawing) commitTask(input);
});
document.addEventListener('focusout', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'taskIn' && !redrawing) commitTask(input);
});
document.addEventListener('keydown', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'taskIn') {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitTask(input);
      input.blur();
    } else if (event.key === 'Escape') {
      input.value = state.diary.task;
      input.blur();
    }
  } else if (input.id === 'todoIn') {
    if (event.key === 'Enter') {
      event.preventDefault();
      const text = input.value.replace(/\s+/g, ' ').trim();
      input.value = '';
      if (!text) return;
      if (
        !state.diary.task &&
        state.diary.ask == null &&
        !state.diary.todos.some((todo) => !todo.done)
      ) {
        state.diary.task = text;
      } else {
        state.diary.todos.push({ id: 'tmp' + Date.now(), t: text });
      }
      sendPanel({ type: 'todo', todo: { op: 'add', t: text } });
      render();
    } else if (event.key === 'Escape') {
      input.value = '';
      input.blur();
    }
  }
});

function focusTask(): void {
  state.page = 'timer';
  lastHTML = '';
  render();
  const input = document.getElementById('taskIn') as HTMLInputElement | null;
  if (input) {
    input.focus();
    input.select();
  }
}

function focusTodo(): void {
  state.page = 'timer';
  lastHTML = '';
  render();
  const input = document.getElementById('todoIn') as HTMLInputElement | null;
  if (input) input.focus();
}

function handlePanelCommand(command: PanelCommand): void {
  switch (command.type) {
    case 'render':
      render(
        command.model as MenuModel,
        command.stats as Record<string, HistoryEntry>,
        command.about as AboutInfo,
        command.diary
      );
      break;
    case 'focusTask':
      focusTask();
      break;
    case 'focusTodo':
      focusTodo();
      break;
    case 'openSitesEditor':
      openSitesEditor();
      break;
    case 'showPermHelp':
      showPermHelp(command.kind);
      break;
  }
}

function createDemoState(): {
  model: MenuModel;
  history: Record<string, HistoryEntry>;
  info: AboutInfo;
  diary: Diary;
} {
  const coatNames = Object.keys(
    {
      Black: 'cat',
      Ginger: 'ginger',
      'Grey tabby': 'tabby',
      Tuxedo: 'tuxedo',
      White: 'white',
      Siamese: 'siamese',
      'Russian Blue': 'blue',
      Calico: 'calico',
      Tortoiseshell: 'tortoiseshell',
      'Fluffy longhair': 'longhair',
    }
  );
  const accNames = Object.keys(ACC_IDS);
  const subItems = (names: string[], active: string, none = false): MenuModel => [
    ...(none ? [{ t: 'None', on: !active, en: true }] : []),
    ...names.map((t) => ({ t, on: t === active, en: true })),
  ];
  const minutes = (values: number[], active: number): MenuModel =>
    values.map((v) => ({ t: `${v} minutes`, on: v === active, en: true }));
  const demoLevels: Record<string, number> = { rain: 35, ocean: 20 };

  const model: MenuModel = [
    { t: 'Focus · 25:00 · paused', en: true },
    { t: 'Start', en: true },
    { t: 'Reset', en: true },
    { t: 'Skip to break', en: true },
    {
      t: 'Switch to',
      sub: [
        { t: 'Focus', on: true, en: true },
        { t: 'Short break', on: false, en: true },
        { t: 'Long break', on: false, en: true },
      ],
    },
    { t: 'Show cat on desktop', toggle: true, on: true, en: true },
    { t: 'Hide cat when an app is full screen', toggle: true, on: true, en: true },
    {
      t: 'Cat size: Medium',
      sub: [
        { t: 'Small', on: false, en: true },
        { t: 'Medium', on: true, en: true },
        { t: 'Large', on: false, en: true },
      ],
    },
    { t: 'Move cat to bottom-right corner', en: true },
    { t: 'Coat', sub: subItems(coatNames, 'Black') },
    { t: 'Headwear', sub: subItems(accNames.slice(0, 8), 'Honey crown', true) },
    { t: 'Eyewear', sub: subItems(accNames.slice(8, 16), 'Round glasses', true) },
    { t: 'Neckwear', sub: subItems(accNames.slice(16, 24), '', true) },
    { t: 'Remove all accessories', en: true },
    { t: 'Keyboard style', sub: subItems(Object.keys(DESK_COL.kb), 'Classic') },
    { t: 'Mouse style', sub: subItems(Object.keys(DESK_COL.mouse), 'Classic') },
    { t: 'Clock style', sub: subItems(Object.keys(DESK_COL.clock), 'Classic') },
    { t: '', sep: true },
    { t: 'Focus: 25 min', sub: minutes([15, 20, 25, 30, 45, 50, 60, 90], 25) },
    { t: 'Short break: 5 min', sub: minutes([3, 5, 10, 15], 5) },
    { t: 'Long break: 15 min', sub: minutes([10, 15, 20, 30], 15) },
    {
      t: 'Timer preset',
      sub: [
        { t: 'Classic · 25 / 5 min (long 15)', on: true, en: true },
        { t: 'Deep work · 50 / 10 min (long 20)', on: false, en: true },
        { t: 'Flow · 90 / 20 min (long 30)', on: false, en: true },
        { t: '', sep: true },
        { t: 'Save current lengths as preset', en: false },
      ],
    },
    {
      t: 'Long break every: 4 sessions',
      sub: [2, 3, 4, 5, 6].map((v) => ({ t: `${v} sessions`, on: v === 4, en: true })),
    },
    { t: 'Cat lies across the screen on breaks', toggle: true, on: true, en: true },
    { t: 'Start next focus on its own', toggle: true, on: false, en: true },
    { t: 'Sounds', toggle: true, on: true, en: true },
    {
      t: 'Keyboard Sound',
      sub: [
        { t: 'Off', on: false, en: true },
        { t: 'Classic', on: true, en: true },
        { t: 'Deep', on: false, en: true },
        { t: 'Crisp', on: false, en: true },
        { t: 'Soft', on: false, en: true },
        { t: 'Choose Audio File…', en: true },
      ],
    },
    {
      t: 'Background sounds',
      sub: [
        ...AMBG.map(([gname, entries]) => ({
          t: gname,
          sub: entries.map(([id, label]) => ({
            t: `${label}: ${demoLevels[id] ? `${demoLevels[id]}%` : 'off'}`,
            sub: [{ t: 'Off', en: true }],
          })),
        })),
        { t: '', sep: true },
        { t: 'Only during focus sessions', on: false, toggle: true, en: true },
        { t: 'Turn all off', en: true },
      ] as MenuSubItem[],
    },
    { t: 'Show the key the cat presses', toggle: true, on: true, en: true },
    { t: 'Keyboard shortcuts', toggle: true, on: true, en: true },
    {
      t: 'Doom-scroll guard',
      sub: [
        { t: 'Swat distracting tabs during focus', toggle: true, on: true, en: true },
        { t: '', sep: true },
        { t: 'Warn first, then close the tab', on: true, en: true },
        { t: 'Strict: close right away', on: false, en: true },
        { t: 'Gentle: warn only, close nothing', on: false, en: true },
        { t: '', sep: true },
        { t: 'Edit distracting sites…', en: true },
      ],
    },
    {
      t: 'Permissions',
      sub: [
        { t: 'Accessibility', on: true, en: true },
        { t: 'Browser control', on: true, en: true },
      ],
    },
    {
      t: 'Daily goal: 4 sessions',
      sub: [2, 3, 4, 5, 6, 8, 10, 12].map((v) => ({
        t: `${v} sessions`,
        on: v === 4,
        en: true,
      })),
    },
    { t: 'Open at login', toggle: true, on: false, en: true },
    { t: '', sep: true },
    { t: 'Quit OpenMoka', en: true },
  ];

  const iso = (d: Date): string =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  const noon = new Date();
  noon.setHours(12, 0, 0, 0);
  const history: Record<string, HistoryEntry> = {};
  const counts = [
    2, 4, 3, 5, 1, 0, 4, 3, 5, 2, 3, 0, 4, 2, 5, 3, 1, 4, 2, 3, 0, 5, 4, 2, 3, 4, 1, 5, 3, 2,
    4, 0, 3, 5, 2, 4, 3,
  ];
  counts.forEach((count, i) => {
    if (!count) return;
    const d = new Date(noon);
    d.setDate(d.getDate() - i);
    history[iso(d)] = { count, minutes: Math.max(10, count * 25 - (i % 3) * 5) };
  });

  const today = new Date();
  const todayKey = iso(today);
  const yesterdayDate = new Date(today);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = iso(yesterdayDate);
  const log: LogEntry[] = [
    {
      at: today.getTime() - 3600000,
      d: todayKey,
      h: 10,
      m: 25,
      t: 'Draft the methods section',
      ok: true,
    },
    {
      at: today.getTime() - 1800000,
      d: todayKey,
      h: 11,
      m: 25,
      t: 'Outline the essay',
      ok: false,
    },
    {
      at: today.getTime() - 86400000,
      d: yesterdayKey,
      h: 15,
      m: 25,
      t: 'Read chapter 4',
      ok: true,
    },
    {
      at: today.getTime() - 90000000,
      d: yesterdayKey,
      h: 16,
      m: 25,
      t: 'Email the study group',
      ok: true,
    },
  ];

  const diary: Diary = {
    log,
    task: 'Draft the methods section',
    ask: null,
    todos: [
      { id: 'demo-1', t: 'Outline the essay' },
      { id: 'demo-2', t: 'Read chapter 4' },
      { id: 'demo-3', t: 'Email the study group', done: today.getTime() - 86400000 },
    ],
    settings: { note: 'classic', noteColor: 'yellow', taskNote: 'on' },
    guardSites: [
      'youtube.com',
      'instagram.com',
      'tiktok.com',
      'reddit.com',
      'x.com',
      'twitter.com',
      'facebook.com',
      'twitch.tv',
    ],
  };

  const info: AboutInfo = {
    version: '1.7.0',
    platform: 'linux',
    doctor: {
      placement: 'layer-shell',
      inputOk: true,
      guard: 'wlr-foreign-toplevel',
      audioOk: true,
    },
  };

  let running = false;
  let mode: 'focus' | 'short' | 'long' = 'focus';
  let focusLen = 25;
  let shortLen = 5;
  let longLen = 15;
  const modeName = (): string => (mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break');
  const activeLength = (): number => (mode === 'focus' ? focusLen : mode === 'short' ? shortLen : longLen);
  const refreshStatus = (): void => {
    model[0].t = `${modeName()} · ${String(activeLength()).padStart(2, '0')}:00 · ${running ? 'running' : 'paused'}`;
    model[1].t = running ? 'Pause' : 'Start';
  };
  const field = (prefix: string): MenuSubItem | null =>
    model.find((item) => !item.sep && item.t.startsWith(prefix)) ?? null;
  const choose = (item: MenuSubItem | null, index: number): void => {
    item?.sub?.forEach((option, i) => {
      if (!option.sep) option.on = i === index;
    });
  };
  const setModes = (): void => {
    const sw = field('Switch to');
    sw?.sub?.forEach((option, i) => {
      if (!option.sep) option.on = i === (mode === 'focus' ? 0 : mode === 'short' ? 1 : 2);
    });
  };
  const applyLength = (
    kind: 'focus' | 'short' | 'long' | 'every' | 'goal',
    index: number
  ): boolean => {
    const prefix =
      kind === 'focus'
        ? 'Focus:'
        : kind === 'short'
        ? 'Short break:'
        : kind === 'long'
        ? 'Long break:'
        : kind === 'every'
        ? 'Long break every'
        : 'Daily goal';
    const f = field(prefix);
    const option = f?.sub?.[index];
    if (!f || !option || option.sep) return false;
    const value = parseInt(option.t, 10) || 0;
    choose(f, index);
    if (kind === 'focus') {
      focusLen = value;
      f.t = `Focus: ${value} min`;
    } else if (kind === 'short') {
      shortLen = value;
      f.t = `Short break: ${value} min`;
    } else if (kind === 'long') {
      longLen = value;
      f.t = `Long break: ${value} min`;
    } else if (kind === 'every') {
      f.t = `Long break every: ${value} sessions`;
    } else {
      f.t = `Daily goal: ${value} sessions`;
    }
    return true;
  };
  const setLengthValue = (kind: 'focus' | 'short' | 'long', value: number): void => {
    const prefix = kind === 'focus' ? 'Focus:' : kind === 'short' ? 'Short break:' : 'Long break:';
    const f = field(prefix);
    const index = f?.sub?.findIndex((o) => !o.sep && parseInt(o.t, 10) === value) ?? -1;
    if (index >= 0) applyLength(kind, index);
  };
  const ambientEntries = (): Array<{ item: MenuSubItem; id: string }> => {
    const bg = field('Background sounds');
    const out: Array<{ item: MenuSubItem; id: string }> = [];
    for (const group of bg?.sub ?? []) {
      for (const item of group.sub ?? []) {
        const [label] = item.t.split(': ');
        const id = Object.keys(AMBI).find((key) => AMBI[key].n === label);
        if (id) out.push({ item, id });
      }
    }
    return out;
  };
  const setAmbientLabel = (item: MenuSubItem, id: string, value: number): void => {
    item.t = `${AMBI[id].n}: ${value ? `${value}%` : 'off'}`;
  };
  const ambientValue = (item: MenuSubItem): number => parseInt(item.t.split(': ')[1], 10) || 0;

  demoAction = (path) => {
    const [a, b] = path;
    if (a === 1) {
      running = !running;
      refreshStatus();
      render();
      return;
    }
    if (a === 2) {
      running = false;
      refreshStatus();
      render();
      return;
    }
    if (a === 3) {
      mode = mode === 'focus' ? 'short' : 'focus';
      running = false;
      setModes();
      refreshStatus();
      render();
      return;
    }
    if (a === 4 && typeof b === 'number') {
      mode = b === 0 ? 'focus' : b === 1 ? 'short' : 'long';
      running = false;
      setModes();
      refreshStatus();
      render();
      return;
    }
    if ([5, 6, 23, 24, 25, 28, 29, 33].includes(a)) {
      const item = model[a];
      if (item) item.on = !item.on;
      render();
      return;
    }
    if ((a === 7 || a === 9 || a === 14 || a === 15 || a === 16) && typeof b === 'number') {
      choose(model[a] ?? null, b);
      render();
      return;
    }
    if ((a === 10 || a === 11 || a === 12) && typeof b === 'number') {
      const item = model[a];
      const chosen = item?.sub?.[b];
      if (!item || !chosen) return;
      item.sub?.forEach((option, i) => {
        if (!option.sep) option.on = i === b;
      });
      render();
      return;
    }
    if (a === 13) {
      for (const idx of [10, 11, 12]) {
        model[idx]?.sub?.forEach((option) => {
          if (!option.sep) option.on = option.t === 'None';
        });
      }
      render();
      return;
    }
    if (a === 18 || a === 19 || a === 20 || a === 22 || a === 32) {
      if (typeof b !== 'number') return;
      const kind = a === 18 ? 'focus' : a === 19 ? 'short' : a === 20 ? 'long' : a === 22 ? 'every' : 'goal';
      if (applyLength(kind, b) && (kind === 'focus' || kind === 'short' || kind === 'long')) {
        refreshStatus();
      }
      render();
      return;
    }
    if (a === 21 && typeof b === 'number') {
      const presets: Array<[number, number, number]> = [
        [25, 5, 15],
        [50, 10, 20],
        [90, 20, 30],
      ];
      const preset = presets[b];
      if (!preset) return;
      setLengthValue('focus', preset[0]);
      setLengthValue('short', preset[1]);
      setLengthValue('long', preset[2]);
      const presetField = model[21];
      presetField?.sub?.forEach((option, i) => {
        if (!option.sep && i < 3) option.on = i === b;
      });
      running = false;
      refreshStatus();
      render();
      return;
    }
    if (a === 30 && typeof b === 'number') {
      const guard = model[30];
      if (b === 0 && guard?.sub?.[0]) guard.sub[0].on = !guard.sub[0].on;
      else if (b === 2 || b === 3 || b === 4) {
        [2, 3, 4].forEach((i) => {
          const option = guard?.sub?.[i];
          if (option) option.on = i === b;
        });
      } else if (b === 6) {
        openSitesEditor();
        return;
      }
      render();
      return;
    }
    if (a === 31 && typeof b === 'number') {
      const option = model[31]?.sub?.[b];
      if (option) option.on = true;
      render();
    }
  };
  demoAmbientToggle = (id) => {
    const entry = ambientEntries().find((item) => item.id === id);
    if (!entry) return;
    setAmbientLabel(entry.item, id, ambientValue(entry.item) ? 0 : 50);
    render();
  };
  demoSetAmbientLevel = (id, value) => {
    const entry = ambientEntries().find((item) => item.id === id);
    if (entry) setAmbientLabel(entry.item, id, value);
  };
  demoMix = (index) => {
    const mix = MIXES[index];
    if (!mix) return;
    for (const entry of ambientEntries()) setAmbientLabel(entry.item, entry.id, mix[1][entry.id] ?? 0);
    render();
  };

  return { model, history, info, diary };
}

if (DEMO) {
  const params = new URLSearchParams(location.search);
  state.page = params.get('page') || state.page;
  const demo = createDemoState();
  state.diary = demo.diary;
  render(demo.model, demo.history, demo.info, demo.diary);
} else if (IS_DESKTOP) {
  void onPanelCommand(handlePanelCommand);
  const ready: PanelMessage = { type: 'ready' };
  sendPanel(ready);
}
