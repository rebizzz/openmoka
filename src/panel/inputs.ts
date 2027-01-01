import { sendPanel } from '../shared/bridge';
import { actPanelTarget, commitTask } from './actions';
import { setModalOpener } from './modal';
import { DEMO, render, runtime, state, stopSliding } from './runtime';

document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  const target = event.target as HTMLElement;
  if (
    document.activeElement instanceof HTMLInputElement &&
    document.activeElement.id === 'taskIn' &&
    !runtime.redrawing
  ) {
    commitTask(document.activeElement);
  }
  setModalOpener(target.closest<HTMLElement>('button, a, [data-p]') || null);
  if (!target.closest('.modal-card')) actPanelTarget(target);
  window.setTimeout(() => setModalOpener(null), 0);
});

document.addEventListener('click', (event) => {
  if (event.detail !== 0) return;
  const target = event.target as HTMLElement;
  if (!target.closest('.modal-card')) actPanelTarget(target);
});

document.addEventListener(
  'error',
  (event) => {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;
    if (target.dataset.fallback === 'mark') {
      delete target.dataset.fallback;
      if (!/mark\.svg$/.test(target.src)) target.src = 'mark.svg';
      return;
    }
    const fill = target.dataset.coatFallback;
    if (fill) {
      target.outerHTML = `<svg class="coat-fallback" viewBox="0 0 64 56"><circle cx="32" cy="32" r="18" fill="${fill}" stroke="#2b232022"/><polygon points="18,22 20,8 29,18" fill="${fill}"/><polygon points="46,22 44,8 35,18" fill="${fill}"/></svg>`;
    }
  },
  true
);

document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.matches('input[data-amb]')) {
    runtime.sliding = true;
    const value = Number(input.value);
    const id = input.dataset.amb || '';
    runtime.lastLv[id] = value || runtime.lastLv[id] || 50;
    input.style.setProperty('--v', value + '%');
    const out = input.nextElementSibling;
    if (out) out.textContent = value + '%';
    if (DEMO && runtime.demo) {
      runtime.demo.setAmbientLevel(id, value);
      render();
      return;
    }
    sendPanel({ type: 'ambient', ambient: id, level: value });
  }
});

document.addEventListener(
  'pointerdown',
  (event) => {
    if ((event.target as HTMLElement).matches('input[data-amb]')) runtime.sliding = true;
  },
  true
);

document.addEventListener('pointerup', stopSliding);
document.addEventListener('pointercancel', stopSliding);

document.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.matches('input[data-amb]')) stopSliding();
  if (input.id === 'taskIn' && !runtime.redrawing) commitTask(input);
});

document.addEventListener('focusout', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.id === 'taskIn' && !runtime.redrawing) commitTask(input);
});

document.addEventListener('keydown', (event) => {
  const targetEl = event.target as HTMLElement;
  if ((event.key === 'Enter' || event.key === ' ') && targetEl.matches?.('[data-todo-pick]')) {
    event.preventDefault();
    actPanelTarget(targetEl);
    return;
  }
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
      const nextTodo = document.getElementById('todoIn') as HTMLInputElement | null;
      if (nextTodo) nextTodo.focus();
    } else if (event.key === 'Escape') {
      input.value = '';
      input.blur();
    }
  }
});
