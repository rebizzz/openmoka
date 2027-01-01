import { sendPanel } from '../shared/bridge';
import { triggerCatnipDemo } from './catnip';
import { MIXES } from './data';
import { byId } from './dom';
import { closeModal, openModal, showInfoModal } from './modal';
import { openOnboarding } from './onboarding';
import { DEMO, render, runtime, state } from './runtime';
import { checkForUpdates } from './updates';
import { esc } from './view/context';

const EXTERNAL_URLS: Record<string, string> = {
  feature: 'https://github.com/rebizzz/openmoka/issues/new?labels=enhancement',
  bug: 'https://github.com/rebizzz/openmoka/issues/new?labels=bug',
  help: 'https://github.com/rebizzz/openmoka#readme',
  site: 'https://github.com/rebizzz/openmoka',
  releases: 'https://github.com/rebizzz/openmoka/releases',
};

export function commitTask(el: HTMLInputElement): void {
  const value = el.value.replace(/\s+/g, ' ').trim();
  if (value !== state.diary.task) {
    state.diary.task = value;
    sendPanel({ type: 'task', task: value });
  }
}

export function openSitesEditor(): void {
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
  byId('sitesCancel').onclick = closeModal;
  byId('sitesReset').onclick = () => {
    byId<HTMLTextAreaElement>('sitesArea').value =
      'youtube.com, instagram.com, tiktok.com, reddit.com, x.com, twitter.com, facebook.com, twitch.tv';
  };
  byId('sitesSave').onclick = () => {
    const list = byId<HTMLTextAreaElement>('sitesArea')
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

export function actPanelTarget(target: HTMLElement): void {
  const catnipBtn = target.closest<HTMLElement>('[data-catnip]');
  if (catnipBtn) {
    if (DEMO) triggerCatnipDemo(catnipBtn);
    else sendPanel({ type: 'catnip' });
    return;
  }
  const onboardBtn = target.closest<HTMLElement>('[data-onboard]');
  if (onboardBtn) {
    openOnboarding(true);
    return;
  }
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
  const updateBtn = target.closest<HTMLButtonElement>('[data-check-updates]');
  if (updateBtn) {
    void checkForUpdates();
    return;
  }
  const refreshBtn = target.closest<HTMLButtonElement>('[data-refresh-doctor]');
  if (refreshBtn) {
    if (DEMO && runtime.demo) {
      runtime.demo.refreshDoctor();
      refreshBtn.textContent = 'Refreshed';
      window.setTimeout(() => {
        if (refreshBtn.isConnected) refreshBtn.textContent = 'Refresh';
      }, 1200);
    } else {
      sendPanel({ type: 'refreshDoctor' });
    }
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
    if (targetId === 'privacy' || targetId === 'license') {
      showInfoModal(targetId);
      return;
    }
    if (DEMO) {
      const url = EXTERNAL_URLS[targetId];
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    sendPanel({ type: 'open', target: targetId });
    return;
  }
  const ambientToggle = target.closest<HTMLElement>('[data-ambt]');
  if (ambientToggle) {
    const id = ambientToggle.dataset.ambt || '';
    if (!id) return;
    if (DEMO && runtime.demo) {
      runtime.demo.ambientToggle(id);
      return;
    }
    const row = document.querySelector<HTMLInputElement>(`input[data-amb="${id}"]`);
    const current = row ? Number(row.value) : 0;
    if (current) runtime.lastLv[id] = current;
    sendPanel({ type: 'ambient', ambient: id, level: current ? 0 : runtime.lastLv[id] || 50 });
    return;
  }
  const mixEl = target.closest<HTMLElement>('[data-mix]');
  if (mixEl) {
    const index = Number(mixEl.dataset.mix);
    if (DEMO && runtime.demo) {
      runtime.demo.mix(index);
      return;
    }
    const mix = MIXES[index];
    if (mix) sendPanel({ type: 'ambientMix', ambientMix: mix[1] });
    return;
  }
  const pathBtn = target.closest<HTMLButtonElement>('[data-p]');
  if (pathBtn && !pathBtn.disabled && pathBtn.dataset.p) {
    if (DEMO && runtime.demo) {
      runtime.demo.action(pathBtn.dataset.p.split('.').map(Number));
      return;
    }
    sendPanel({
      type: 'path',
      path: pathBtn.dataset.p.split('.').map(Number),
    });
  }
}

export function focusTask(): void {
  state.page = 'timer';
  runtime.lastHTML = '';
  render();
  const input = document.getElementById('taskIn') as HTMLInputElement | null;
  if (input) {
    input.focus();
    input.select();
  }
}

export function focusTodo(): void {
  state.page = 'timer';
  runtime.lastHTML = '';
  render();
  const input = document.getElementById('todoIn') as HTMLInputElement | null;
  if (input) input.focus();
}
