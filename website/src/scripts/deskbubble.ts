const PAT_LINES = ['Purr…', 'Meow.', 'Again.', 'Good pat.', 'Okay, back to work.'];

export function createHeroBubble(el: HTMLElement | null) {
  let patIdx = 0;
  let bubbleTimer: number | null = null;

  const setBubble = (text: string, autoHideMs = 2600) => {
    if (!el) return;
    if (bubbleTimer !== null) {
      window.clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    el.textContent = text;
    el.classList.add('show');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    if (autoHideMs > 0) {
      bubbleTimer = window.setTimeout(() => {
        el.classList.remove('show');
        bubbleTimer = null;
      }, autoHideMs);
    }
  };

  const hideBubble = () => {
    if (bubbleTimer !== null) {
      window.clearTimeout(bubbleTimer);
      bubbleTimer = null;
    }
    el?.classList.remove('show');
  };

  const nextPatLine = () => {
    const line = PAT_LINES[patIdx % PAT_LINES.length];
    patIdx += 1;
    return line;
  };

  return { setBubble, hideBubble, nextPatLine };
}
