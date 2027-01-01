import { byId } from './dom';

let lastModalFocus: HTMLElement | null = null;
let pointerOpener: HTMLElement | null = null;
let modalOnClose: (() => void) | null = null;

export function setModalOpener(opener: HTMLElement | null): void {
  pointerOpener = opener;
}

export function openModal(html: string, onClose?: () => void): void {
  const opener =
    pointerOpener || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  lastModalFocus = opener;
  modalOnClose = onClose || null;
  const card = byId('modalCard');
  const backdrop = byId('modalBackdrop');
  card.innerHTML = html;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.tabIndex = -1;
  backdrop.classList.add('open');
  const focusTarget = card.querySelector<HTMLElement>('textarea, input, button, select, a[href]') || card;
  requestAnimationFrame(() => {
    if (backdrop.classList.contains('open') && focusTarget.isConnected) focusTarget.focus();
  });
}

export function closeModal(): void {
  const backdrop = byId('modalBackdrop');
  if (!backdrop.classList.contains('open')) return;
  backdrop.classList.remove('open');
  pointerOpener = null;
  const restore = lastModalFocus;
  lastModalFocus = null;
  const onClose = modalOnClose;
  modalOnClose = null;
  if (restore?.isConnected) restore.focus();
  if (onClose) onClose();
}

export function showPermHelp(kind: string, platform = 'linux'): void {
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
  byId('permOk').onclick = closeModal;
}

export function showInfoModal(kind: 'privacy' | 'license'): void {
  if (kind === 'privacy') {
    openModal(`
      <h3>Privacy &amp; local storage</h3>
      <p>OpenMoka collects zero telemetry, analytics, crash reports, or network requests. Your timer presets, focus stats, sticky notes, and distracting-site list are stored locally on your machine.</p>
      <div class="modal-actions"><button class="btn small primary" id="infoOk">Got it</button></div>
    `);
  } else {
    openModal(`
      <h3>GNU AGPL v3.0 License</h3>
      <p>OpenMoka is free, open-source software licensed under the <strong>GNU Affero General Public License v3.0 (AGPL-3.0-only)</strong>, with CC0 public-domain keyboard and ambient sound packs.</p>
      <p>Full license text and corresponding source code are available in the <a href="https://github.com/rebizzz/openmoka" target="_blank" rel="noreferrer">OpenMoka repository</a>.</p>
      <div class="modal-actions"><button class="btn small primary" id="infoOk">Close</button></div>
    `);
  }
  byId('infoOk').onclick = closeModal;
}

byId('modalBackdrop').addEventListener('click', (event) => {
  if ((event.target as HTMLElement).id === 'modalBackdrop') closeModal();
});

document.addEventListener('keydown', (event) => {
  const backdrop = byId('modalBackdrop');
  if (!backdrop.classList.contains('open')) return;
  if (event.key === 'Escape') {
    closeModal();
    return;
  }
  if (event.key === 'Tab') {
    const card = byId('modalCard');
    const focusables = [...card.querySelectorAll<HTMLElement>(
      'textarea, input, button, select, a[href], [tabindex]:not([tabindex="-1"])'
    )].filter((el) => !el.hasAttribute('disabled'));
    if (!focusables.length) {
      event.preventDefault();
      card.focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (!card.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && (active === first || active === card)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
