import {
  IS_DESKTOP,
  onPanelCommand,
  sendPanel,
  type PanelCommand,
  type PanelMessage,
} from '../shared/bridge';
import {
  MIXES,
  parseDiary,
  parseHistory,
  type AboutInfo,
  type HistoryEntry,
  type MenuModel,
  type PanelViewState,
} from './data';
import { createDemoController, type DemoController } from './demo/controller';
import { morph } from './view/morph';
import { buildPanelHtml, esc, fitAccessories } from './view/render';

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
const DEMO = !IS_DESKTOP;
let demo: DemoController | null = null;

if (window.MOKA_SPRITES && typeof window.MOKA_SPRITES.mountDefs === 'function') {
  window.MOKA_SPRITES.mountDefs();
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
    if (DEMO && demo) {
      demo.ambientToggle(id);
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
    if (DEMO && demo) {
      demo.mix(index);
      return;
    }
    const mix = MIXES[index];
    if (mix) sendPanel({ type: 'ambientMix', ambientMix: mix[1] });
    return;
  }
  const pathBtn = target.closest<HTMLButtonElement>('[data-p]');
  if (pathBtn && !pathBtn.disabled && pathBtn.dataset.p) {
    if (DEMO && demo) {
      demo.action(pathBtn.dataset.p.split('.').map(Number));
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

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  if (!target.closest('.modal-card')) actPanelTarget(target);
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
    if (DEMO && demo) {
      demo.setAmbientLevel(id, value);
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

if (DEMO) {
  const params = new URLSearchParams(location.search);
  state.page = params.get('page') || state.page;
  demo = createDemoController(() => render(), openSitesEditor);
  state.diary = demo.diary;
  render(demo.model, demo.history, demo.info, demo.diary);
} else if (IS_DESKTOP) {
  void onPanelCommand(handlePanelCommand);
  const ready: PanelMessage = { type: 'ready' };
  sendPanel(ready);
}
