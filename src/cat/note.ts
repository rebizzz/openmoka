// Sticky task note look, progress and truncation helpers.

export const NOTE_STYLES = ['classic', 'hand', 'pin', 'progress', 'stack'];

export const NOTE_COLORS: Record<string, string[]> = {
  yellow: ['#FFEC9E', '#FFE27A', '#F5D262', '#EDC54F', '#4A3B12'],
  pink:   ['#FFD6E0', '#FFB8C9', '#F7A6B9', '#EE93A8', '#5E2232'],
  mint:   ['#D4F5E2', '#B5EBCB', '#A1DEBB', '#8ED1AA', '#1F4A33'],
  blue:   ['#D8E9FF', '#BCD8FB', '#A9CAF2', '#95BAE8', '#1E3756'],
  peach:  ['#FFE1CC', '#FFC9A3', '#F7B88C', '#EEA676', '#5A2E12'],
};

export function fitMini(taskMini: HTMLElement): void {
  const el = document.getElementById('taskMiniText');
  if (!el) return;
  const full = el.dataset.full ?? el.textContent ?? '';
  el.dataset.full = full;
  el.textContent = full;
  el.style.fontSize = '';
  if (taskMini.hidden) return;
  const over = () =>
    el.scrollWidth > el.clientWidth ||
    el.scrollHeight > el.clientHeight + parseFloat(el.style.fontSize || getComputedStyle(el).fontSize) * 0.4;
  let size = parseFloat(getComputedStyle(el).fontSize);
  const min = size * 0.75;
  while (size > min && over()) {
    size -= 0.5;
    el.style.fontSize = size + 'px';
  }
  const words = full.split(' ');
  while (words.length > 1 && over()) {
    words.pop();
    el.textContent = words.join(' ') + '…';
  }
}

export function applyNoteLook(taskNote: HTMLElement, taskMini: HTMLElement, settings: { note: string; noteColor: string }): void {
  if (!NOTE_STYLES.includes(settings.note)) settings.note = 'classic';
  if (!NOTE_COLORS[settings.noteColor]) settings.noteColor = 'yellow';
  for (const el of [taskNote, taskMini]) {
    el.dataset.style = settings.note;
    NOTE_COLORS[settings.noteColor].forEach((c, i) => el.style.setProperty(i < 4 ? `--p${i + 1}` : '--nink', c));
  }
  fitMini(taskMini);
}

export function renderNoteProgress(
  taskNote: HTMLElement,
  settings: { note: string; every: number },
  S: { mode: string; running: boolean; length: number; cycle: number },
  left: () => number
): void {
  if (settings.note !== 'progress') return;
  const on = S.mode === 'focus' && (S.running || left() < S.length);
  taskNote.classList.toggle('running', on);
  const done = taskNote.classList.contains('asking') || taskNote.classList.contains('finished');
  const frac = on ? Math.max(0, Math.min(1, 1 - left() / (S.length || 1))) : done ? 1 : 0;
  const w = (frac * 100).toFixed(1) + '%';
  const taskBar = document.getElementById('taskBar');
  const taskMiniBar = document.getElementById('taskMiniBar');
  const taskLeft = document.getElementById('taskLeft');
  const taskRound = document.getElementById('taskRound');
  if (taskBar) taskBar.style.width = w;
  if (taskMiniBar) taskMiniBar.style.width = w;
  if (!on) return;
  if (taskLeft) taskLeft.textContent = `${Math.max(1, Math.ceil(left() / 60000))} min left`;
  if (taskRound) taskRound.textContent = `${(S.cycle % settings.every) + 1}/${settings.every}`;
}
