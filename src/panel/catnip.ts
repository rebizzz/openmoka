// Playful demo feedback for the catnip button (native mode is handled by the cat).
let toastTimer: number | null = null;

export function triggerCatnipDemo(opener?: HTMLElement | null): void {
  const coat = document.querySelector<HTMLElement>('.coat.on');
  const anchor = coat || opener;
  if (coat) {
    coat.classList.remove('catnip');
    void coat.offsetWidth;
    coat.classList.add('catnip');
    window.setTimeout(() => {
      if (coat.isConnected) coat.classList.remove('catnip');
    }, 980);
  }

  const rect = (anchor || document.body).getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const burst = document.createElement('div');
  burst.className = 'catnip-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${cx}px`;
  burst.style.top = `${cy}px`;
  const palette = ['var(--accent)', 'var(--accent2)', 'var(--ok)', 'var(--warn)'];
  const count = 11;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('span');
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
    const dist = 34 + Math.random() * 34;
    bit.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
    bit.style.setProperty('--dy', `${(Math.sin(angle) * dist - 14).toFixed(1)}px`);
    bit.style.setProperty('--rot', `${Math.round(Math.random() * 240 - 120)}deg`);
    bit.style.setProperty('--d', `${Math.round(Math.random() * 140)}ms`);
    bit.style.background = palette[i % palette.length];
    const size = 5 + (i % 3) * 2;
    bit.style.width = `${size}px`;
    bit.style.height = `${size}px`;
    burst.appendChild(bit);
  }
  document.body.appendChild(burst);
  window.setTimeout(() => burst.remove(), 1250);

  let toast = document.getElementById('catnipToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'catnipToast';
    toast.className = 'catnip-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = 'Catnip! Your cat is feeling playful.';
  toast.classList.add('show');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast?.classList.remove('show');
    toastTimer = null;
  }, 2200);
}
