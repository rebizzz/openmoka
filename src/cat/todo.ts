// To-do list storage and operations for the task note.

import type { LogEntry, TodoItem } from './data';

export interface TodoState {
  task: string;
  log: LogEntry[];
  ask: number | null;
  todos: TodoItem[];
}

export interface TodoContext {
  state: TodoState;
  storeSet: (key: string, value: unknown) => void;
  dayISO: (d?: Date) => string;
  say: (text: string, ms?: number) => void;
  isFinishing: () => boolean;
  setTask: (t: string) => void;
  renderTask: () => void;
}

export function createTodos(ctx: TodoContext) {
  const { state, dayISO } = ctx;
  const TASK_MAX = 120;
  const todoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function saveTodos() {
    const today0 = new Date().setHours(0, 0, 0, 0);
    const open = state.todos.filter((x) => x && x.t && !x.done);
    const doneToday = state.todos.filter((x) => x && x.t && x.done && x.done >= today0).slice(-100);
    state.todos = [...open, ...doneToday];
    ctx.storeSet('pc-todos', state.todos);
  }
  function todoFinished(t: string, at: number) {
    if (t) state.todos.push({ id: todoId(), t, done: at || Date.now() });
    saveTodos();
  }
  function nextTodo() {
    if (state.task) return false;
    const i = state.todos.findIndex((x) => !x.done);
    if (i < 0) return false;
    const [n] = state.todos.splice(i, 1);
    saveTodos();
    state.task = n.t;
    ctx.storeSet('pc-task', state.task);
    ctx.renderTask();
    return true;
  }
  function todo(c: { op?: string; id?: string; t?: string }) {
    if (!c || typeof c !== 'object') return;
    if (c.op === 'park') {
      if (!state.task) return;
      state.todos.unshift({ id: todoId(), t: state.task });
      saveTodos();
      state.task = '';
      ctx.storeSet('pc-task', state.task);
      ctx.renderTask();
      return;
    }
    const i = state.todos.findIndex((x) => x.id === c.id), x = state.todos[i];
    if (c.op === 'add') {
      const t = String(c.t || '').replace(/\s+/g, ' ').trim().slice(0, TASK_MAX);
      if (!t) return;
      const pending = state.ask != null && state.log.some((e) => e.at === state.ask);
      if (!state.task && !pending && !ctx.isFinishing() && !state.todos.some((it) => !it.done)) {
        ctx.setTask(t);
        return;
      }
      state.todos.push({ id: todoId(), t });
    } else if (!x) return;
    else if (c.op === 'pick' && !x.done) {
      state.todos.splice(i, 1);
      if (state.task) state.todos.unshift({ id: todoId(), t: state.task });
      saveTodos();
      ctx.setTask(x.t);
      return;
    } else if (c.op === 'done' && !x.done) {
      const at = Date.now();
      state.log.push({ at, d: dayISO(), h: new Date(at).getHours(), m: 0, t: x.t, ok: true });
      ctx.storeSet('pc-log', state.log);
      x.done = at;
      ctx.say('Nice! One thing off the list.', 2600);
    } else if (c.op === 'undo' && x.done) {
      const e = state.log.find((en) => en.at === x.done && en.t === x.t);
      if (e) {
        if (e.m) e.ok = false;
        else state.log.splice(state.log.indexOf(e), 1);
        ctx.storeSet('pc-log', state.log);
      }
      delete x.done;
    } else if (c.op === 'del') {
      state.todos.splice(i, 1);
    }
    saveTodos();
  }
  
  return { saveTodos, todoFinished, nextTodo, todo };
}
