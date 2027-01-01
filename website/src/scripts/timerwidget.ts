import { $, $$, catWindow } from './dom';

const DURATIONS: Record<string, number> = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };

export function initSubpageWidgets(catFrames: HTMLIFrameElement[]): void {
  const typingInput = $<HTMLInputElement>('[data-typing-input]');
  typingInput?.addEventListener('keydown', (event) => {
    if (event.key.length !== 1 && event.key !== 'Backspace') return;
    const code = event.key === 'Backspace' ? 'Backspace' : event.code || `Key${event.key.toUpperCase()}`;
    catFrames.forEach((frame) => catWindow(frame)?.PC?.key?.(code));
  });

  const timerRing = $<HTMLElement>('[data-timer-ring]');
  if (!timerRing) return;
  const timerText = $<HTMLElement>('[data-timer-text]');
  const timerLabel = $<HTMLElement>('[data-timer-label]');
  const timerStart = $<HTMLButtonElement>('[data-timer-start]');
  const timerReset = $<HTMLButtonElement>('[data-timer-reset]');
  const modeButtons = $$<HTMLButtonElement>('[data-timer-mode]');
  let timerMode = 'focus';
  let timeLeft = DURATIONS.focus;
  let timerId: number | null = null;

  const drawTimer = () => {
    const total = DURATIONS[timerMode];
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    if (timerText) timerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    timerRing.style.setProperty('--p', `${(timeLeft / total) * 100}%`);
    if (timerLabel) {
      timerLabel.textContent =
        timerMode === 'focus' ? 'FOCUS' : timerMode === 'short' ? 'SHORT BREAK' : 'LONG BREAK';
    }
  };
  const syncStartLabel = () => {
    if (!timerStart) return;
    const total = DURATIONS[timerMode];
    timerStart.textContent = timeLeft > 0 && timeLeft < total ? 'Resume' : 'Start';
  };
  const stopTimer = () => {
    if (timerId != null) window.clearInterval(timerId);
    timerId = null;
    syncStartLabel();
  };
  const startTimer = () => {
    if (timerId != null) {
      stopTimer();
      return;
    }
    if (timeLeft <= 0) {
      timeLeft = DURATIONS[timerMode];
      drawTimer();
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
  };

  timerStart?.addEventListener('click', startTimer);
  timerReset?.addEventListener('click', () => {
    stopTimer();
    timeLeft = DURATIONS[timerMode];
    drawTimer();
    syncStartLabel();
  });
  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      timerMode = button.dataset.timerMode ?? 'focus';
      modeButtons.forEach((b) => {
        const active = b === button;
        b.classList.toggle('on', active);
        b.setAttribute('aria-pressed', String(active));
      });
      stopTimer();
      timeLeft = DURATIONS[timerMode];
      drawTimer();
      syncStartLabel();
    });
  });
  drawTimer();
  syncStartLabel();
}
