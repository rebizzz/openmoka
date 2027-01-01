// Sticky task note, to-do list, and task session accounting.
import type { PcMessage } from '../shared/bridge';
import type { LogEntry, TodoItem } from './data';
import { createTodos } from './todo';
import { applyNoteLook as applyNoteLookView, fitMini as fitMiniView, renderNoteProgress as renderNoteProgressView } from './note';

export interface DayStats {
  date: string;
  count: number;
  minutes: number;
}

export interface TaskState {
  today: DayStats | null;
  task: string;
  log: LogEntry[];
  ask: number | null;
  todos: TodoItem[];
  credited: number;
}

export interface TaskSettings {
  note: string;
  noteColor: string;
  taskNote: string;
  every: number;
}

export interface TaskTimerState {
  mode: 'focus' | 'short' | 'long';
  running: boolean;
  length: number;
  cycle: number;
}

export interface TaskContext {
  desktop: boolean;
  $: (id: string) => HTMLElement | null;
  storeSet: (key: string, value: unknown) => void;
  settings: TaskSettings;
  S: TaskTimerState;
  left: () => number;
  dayISO: (d?: Date) => string;
  say: (text: string, ms?: number) => void;
  sendPc: (msg: PcMessage) => void;
  overlay: HTMLElement;
  catWrap: HTMLElement;
  state: TaskState;
}

export function createTask(ctx: TaskContext) {
  const { $, settings, S, left, dayISO, state } = ctx;
  const TASK_MAX = 120;
  const taskNote = $('taskNote')!, taskMini = $('taskMini')!;
  const applyNoteLook = () => applyNoteLookView(taskNote, taskMini, settings);
  const renderNoteProgress = () => renderNoteProgressView(taskNote, settings, S, left);
  const fitMini = () => fitMiniView(taskMini);
  let noteOpen = false, noteTimer: ReturnType<typeof setTimeout> | null = null, prompting = false, editing = false;
  let finishing: string | null = null, finishTimer: ReturnType<typeof setTimeout> | null = null;
  function openNote(ms?: number) {
    if (noteTimer) clearTimeout(noteTimer);
    taskNote.classList.remove('leaving');
    noteOpen = true;
    renderTask();
    if (ms) noteTimer = setTimeout(closeNote, ms);
  }
  function closeNote() {
    if (noteTimer) clearTimeout(noteTimer);
    if (!noteOpen || finishing || editing) return;
    taskNote.classList.add('leaving');
    noteTimer = setTimeout(() => {
      taskNote.classList.remove('leaving');
      noteOpen = false;
      renderTask();
    }, 280);
  }
  function renderTask() {
    const pending = state.ask != null && state.log.some((e) => e.at === state.ask);
    if ((state.task || pending) && finishing) {
      if (finishTimer) clearTimeout(finishTimer);
      finishing = null;
      taskNote.classList.remove('finished', 'leaving');
    }
    if (state.task || pending) stopPrompt();
    if (!state.task && !pending && !finishing && !editing) noteOpen = false;
    taskNote.classList.toggle('open', noteOpen);
    taskNote.classList.toggle('asking', pending);
    const n = state.today!.date === new Date().toDateString() ? state.today!.count : 0;
    taskNote.dataset.done = taskMini.dataset.done = String(Math.min(2, n));
    if ($('taskCount')) $('taskCount')!.textContent = String(n);
    if ($('taskMiniCount')) $('taskMiniCount')!.textContent = String(n);
    const entry = pending ? state.log.find((e) => e.at === state.ask) : null;
    taskMini.hidden = !ctx.desktop || settings.taskNote === 'off' || noteOpen || !!finishing || !(state.task || pending || prompting);
    taskMini.classList.toggle('asking', pending);
    taskMini.classList.toggle('prompt', !state.task && !pending);
    const miniText = $('taskMiniText')!;
    miniText.textContent = pending && entry ? entry.t : state.task || 'Task?';
    delete miniText.dataset.full;
    taskMini.title = pending && entry ? `Did you finish “${entry.t}”?` : state.task || 'Add what you’re working on';
    fitMini();
    renderNoteProgress();
    const ovTask = $('ovTask');
    if (ovTask) {
      ovTask.hidden = !pending;
      if (pending && entry && $('ovTaskQ')) $('ovTaskQ')!.textContent = `Did you finish “${entry.t}”?`;
    }
    const label = taskNote.querySelector('.tn-k');
    if (finishing) {
      $('taskText')!.textContent = finishing;
      if (label) label.textContent = 'Nice!';
      return;
    }
    $('taskText')!.textContent = pending && entry ? entry.t : state.task;
    if (label) label.textContent = editing && editMode === 'todo' ? 'New to-do' : pending ? 'Finished?' : 'Working on';
  }
  if (document.fonts) void document.fonts.ready.then(fitMini);
  function setTask(t: string) {
    state.task = String(t || '').replace(/\s+/g, ' ').trim().slice(0, TASK_MAX);
    ctx.storeSet('pc-task', state.task);
    renderTask();
    if (state.task && !S.running) ctx.say('Got it. Start the clock when you’re ready.', 3000);
  }
  function setAsk(at: number | null) {
    state.ask = at;
    ctx.storeSet('pc-ask', state.ask);
    renderTask();
  }
  function logSession() {
    const m = Math.max(state.credited ? 0 : 1, Math.round((S.length - state.credited) / 60000)), at = Date.now();
    state.credited = 0;
    const t = state.task;
    state.log.push({ at, d: dayISO(), h: new Date(at - S.length).getHours(), m, t });
    const cutoff = dayISO(new Date(at - 60 * 864e5));
    state.log = state.log.filter((e) => e && e.d >= cutoff).slice(-1000);
    ctx.storeSet('pc-log', state.log);
    setAsk(t ? at : null);
  }
  function showFinished(t: string, then?: () => void) {
    if (!ctx.desktop || settings.taskNote === 'off') {
      if (then) then();
      return;
    }
    if (finishTimer) clearTimeout(finishTimer);
    if (noteTimer) clearTimeout(noteTimer);
    finishing = t;
    noteOpen = true;
    taskNote.classList.remove('leaving', 'editing');
    taskNote.classList.add('finished');
    finishTimer = setTimeout(() => {
      taskNote.classList.add('leaving');
      finishTimer = setTimeout(() => {
        finishing = null;
        noteOpen = false;
        taskNote.classList.remove('finished', 'leaving');
        renderTask();
        if (then) then();
      }, 300);
    }, 2600);
  }
  function finishTaskNow() {
    if (!state.task) return;
    const at = Date.now(), inFocus = S.mode === 'focus' && (S.running || left() < S.length);
    const worked = inFocus ? Math.max(0, S.length - left() - state.credited) : 0;
    state.credited += worked;
    state.log.push({ at, d: dayISO(), h: new Date(at - worked).getHours(), m: Math.round(worked / 60000), t: state.task, ok: true });
    const cutoff = dayISO(new Date(at - 60 * 864e5));
    state.log = state.log.filter((x) => x && x.d >= cutoff).slice(-1000);
    ctx.storeSet('pc-log', state.log);
    const t = state.task;
    state.task = '';
    ctx.storeSet('pc-task', state.task);
    todoFinished(t, at);
    editing = false;
    showFinished(t, () => {
      if (!nextTodo() && S.running && S.mode === 'focus') promptTask();
    });
    renderTask();
    ctx.say('Nice! One thing off the list.', 2600);
  }

  const todoApi = createTodos({
    state,
    storeSet: ctx.storeSet,
    dayISO,
    say: ctx.say,
    isFinishing: () => !!finishing,
    setTask,
    renderTask,
  });
  const { saveTodos, todoFinished, nextTodo, todo } = todoApi;
  saveTodos();

  function answerTask(done: boolean) {
    const e = state.ask != null && state.log.find((x) => x.at === state.ask);
    if (!e) {
      if (done) finishTaskNow();
      return;
    }
    e.ok = !!done;
    ctx.storeSet('pc-log', state.log);
    if (done) {
      state.task = '';
      ctx.storeSet('pc-task', state.task);
      todoFinished(e.t, Date.now());
      showFinished(e.t, nextTodo);
    }
    setAsk(null);
    if (!done) closeNote();
    const line = done ? 'Nice! One thing off the list.' : 'No rush. We’ll keep at it next round.';
    ctx.say(line, 3500);
    if (!ctx.overlay.hidden && $('ovNote')) $('ovNote')!.textContent = line;
  }
  const editTask = () => {
    if (ctx.desktop) ctx.sendPc({ type: 'openPanel', focus: 'task' });
    else {
      const t = prompt('What are you working on?', state.task);
      if (t != null) setTask(t);
    }
  };
  for (const el of [taskMini, taskNote]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
  taskMini.addEventListener('click', (e) => {
    if ((e.target as Element).closest('.tm-done')) {
      finishTaskNow();
      return;
    }
    if (state.ask != null) {
      openNote(2000);
      return;
    }
    if (prompting) {
      stopPrompt();
      renderTask();
    }
    editTask();
  });

  const taskInput = $('taskInput') as HTMLTextAreaElement;
  let editMode: 'task' | 'todo' = 'task';
  function startEdit(mode: 'task' | 'todo' = 'task') {
    if (noteTimer) clearTimeout(noteTimer);
    if (finishTimer) clearTimeout(finishTimer);
    finishing = null;
    taskNote.classList.remove('leaving', 'finished');
    editMode = mode;
    stopPrompt();
    editing = true;
    noteOpen = true;
    renderTask();
    taskNote.classList.add('editing');
    const open = mode === 'todo' ? [] : state.todos.filter((x) => !x.done).slice(0, 4);
    const picks = $('taskPicks')!;
    picks.replaceChildren(
      ...open.map((x) => {
        const b = document.createElement('button');
        b.className = 'tn-pick';
        b.dataset.id = x.id;
        b.title = x.t;
        const t = document.createElement('span');
        t.textContent = x.t;
        b.append(t);
        return b;
      })
    );
    if (open.length) {
      const or = document.createElement('span');
      or.className = 'tn-or';
      or.textContent = 'or type a new one';
      picks.append(or);
    }
    taskNote.classList.toggle('has-picks', open.length > 0);
    taskInput.value = mode === 'todo' ? '' : state.task;
    taskInput.placeholder = mode === 'todo' ? 'Add a to-do…' : 'Type a task…';
    ctx.sendPc({ type: 'typing', on: true });
    fitInput();
    setTimeout(() => {
      taskInput.focus();
      taskInput.select();
    }, 30);
  }
  function endEdit(keep: boolean) {
    if (!editing) return;
    editing = false;
    taskNote.classList.remove('editing', 'has-picks');
    const mode = editMode;
    editMode = 'task';
    if (keep && mode === 'todo') {
      const t = taskInput.value.replace(/\s+/g, ' ').trim();
      if (t) {
        const was = state.task;
        todo({ op: 'add', t });
        if (state.task === was) ctx.say('Added to your list.', 2200);
      }
      renderTask();
    } else if (keep) setTask(taskInput.value);
    taskInput.blur();
    ctx.sendPc({ type: 'typing', on: false });
    closeNote();
  }
  taskInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      endEdit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      endEdit(false);
    }
  });
  taskInput.addEventListener('blur', () => endEdit(true));
  $('taskPicks')?.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('.tn-pick')) e.preventDefault();
  });
  $('taskPicks')?.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.tn-pick');
    if (!b) return;
    endEdit(false);
    todo({ op: 'pick', id: b.dataset.id });
  });
  function fitInput() {
    taskInput.style.height = '';
    taskInput.style.height = taskInput.scrollHeight + 'px';
  }
  taskInput.addEventListener('input', fitInput);
  taskNote.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('.tn-ask, .tn-edit, .tn-in, .tn-picks')) closeNote();
  });
  $('taskEdit')?.addEventListener('click', () => {
    editTask();
    closeNote();
  });

  function noteAt(x: number, y: number): Element | null {
    if (!ctx.desktop) return null;
    const mine = (el: Element) => taskNote.contains(el) || taskMini.contains(el);
    const hit = document.elementsFromPoint(x, y).find((el) => mine(el) || (el instanceof SVGElement && el.tagName !== 'svg'));
    return hit && mine(hit) ? hit : null;
  }
  ctx.catWrap.addEventListener('click', (e) => {
    if (taskNote.contains(e.target as Node) || taskMini.contains(e.target as Node)) return;
    const hit = noteAt(e.clientX, e.clientY);
    if (hit && hit === taskInput) taskInput.focus();
    else if (hit && hit.closest('.tm-done')) finishTaskNow();
    else if (hit) (hit.closest<HTMLElement>('button, .task-note, .task-mini'))?.click();
  });

  let promptTimer: ReturnType<typeof setTimeout> | null = null;
  function stopPrompt() {
    if (promptTimer) clearTimeout(promptTimer);
    prompting = false;
    taskMini.classList.remove('leaving');
  }
  function promptTask() {
    if (!ctx.desktop || state.task || settings.taskNote === 'off') return;
    stopPrompt();
    prompting = true;
    renderTask();
    promptTimer = setTimeout(() => {
      taskMini.classList.add('leaving');
      promptTimer = setTimeout(() => {
        stopPrompt();
        renderTask();
      }, 300);
    }, 6000);
  }
  function hideNote() {
    stopPrompt();
    noteOpen = false;
  }
  function isEditing() {
    return editing;
  }
  function setMiniHover(hit: Element | null) {
    taskMini.classList.toggle('hov', !!(hit && taskMini.contains(hit)));
  }
  $('taskYes')?.addEventListener('click', () => answerTask(true));
  $('taskNo')?.addEventListener('click', () => answerTask(false));
  $('ovTaskYes')?.addEventListener('click', () => answerTask(true));
  $('ovTaskNo')?.addEventListener('click', () => answerTask(false));

  return {
    state,
    applyNoteLook,
    renderNoteProgress,
    renderTask,
    setTask,
    setAsk,
    promptTask,
    stopPrompt,
    hideNote,
    finishTaskNow,
    answerTask,
    todo,
    quickAdd: () => {
      if (ctx.desktop) ctx.sendPc({ type: 'openPanel', focus: 'todo' });
      else startEdit('todo');
    },
    noteAt,
    setMiniHover,
    isEditing,
    logSession,
  };
}
