// First-run welcome guide. Uses the existing model paths for theme and preset choices.
import { sendPanel } from '../shared/bridge';
import { NAV_ICONS } from './data';
import { byId } from './dom';
import { closeModal, openModal } from './modal';
import { DEMO, render, runtime, state } from './runtime';
import { esc } from './view/context';

const STORAGE_KEY = 'openmoka:onboarded';
const THEME_META: Record<string, [string, string, string]> = {
  Midnight: ['#0b0f15', '#141b26', '#ff7043'],
  Paper: ['#fffaf6', '#f5f0eb', '#ff7a3d'],
  Ocean: ['#061018', '#0d1d2a', '#38bdf8'],
};
const TOTAL_STEPS = 3;

let checked = false;
let step = 0;
let selectedTheme = 'Midnight';
let selectedPreset = '';
let backendNotified = false;

const hasOnboarded = (): boolean => {
  if (!DEMO && state.info.onboarded === true) return true;
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

function markOnboarded(): void {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Storage unavailable; the guide can still be reopened from Settings.
  }
  if (!DEMO && !backendNotified) {
    backendNotified = true;
    sendPanel({ type: 'onboarded' });
  }
}

const tile = (key: string): string => {
  const [bg, svg] = NAV_ICONS[key];
  return `<span class="tile" style="background:${bg}"><svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg></span>`;
};

const activeThemeName = (): string => {
  const field = state.model.find((item) => !item.sep && item.t === 'Theme');
  return (field?.sub || []).find((o) => !o.sep && o.on)?.t || 'Midnight';
};

const themeOptions = (): Array<{ name: string; path: number[] }> => {
  const fi = state.model.findIndex((item) => !item.sep && item.t === 'Theme');
  if (fi >= 0) {
    const out: Array<{ name: string; path: number[] }> = [];
    (state.model[fi].sub || []).forEach((o, oi) => {
      if (!o.sep && o.t && ['Midnight', 'Paper', 'Ocean'].includes(o.t)) {
        out.push({ name: o.t, path: [fi, oi] });
      }
    });
    if (out.length) return out;
  }
  return ['Midnight', 'Paper', 'Ocean'].map((name) => ({ name, path: [] }));
};

type PresetOption = { name: string; detail: string; path: number[]; on: boolean };

const presetOptions = (): PresetOption[] => {
  const fi = state.model.findIndex((item) => !item.sep && /^Timer preset/i.test(item.t || ''));
  if (fi < 0) return [];
  const out: PresetOption[] = [];
  (state.model[fi].sub || []).forEach((o, oi) => {
    if (o.sep || !o.t || !o.t.includes('·') || o.en === false) return;
    const [name, ...rest] = o.t.split('·');
    out.push({
      name: name.trim(),
      detail: rest.join('·').trim(),
      path: [fi, oi],
      on: !!o.on,
    });
  });
  return out;
};

const activePresetPath = (): string => {
  const found = presetOptions().find((p) => p.on);
  return found ? found.path.join('.') : '';
};

const applyPath = (path: number[]): void => {
  if (!path.length) return;
  if (DEMO && runtime.demo) {
    runtime.demo.action(path);
    return;
  }
  sendPanel({ type: 'path', path });
};

function progress(stepIndex: number): string {
  return `<div class="onb-progress" aria-hidden="true">${Array.from(
    { length: TOTAL_STEPS },
    (_, i) => `<i class="${i === stepIndex ? 'on' : ''}"></i>`
  ).join('')}</div>`;
}

function stepWelcome(): string {
  return `<div class="onb onb-step">
    <div class="onb-hero">
      <img class="onb-mark" src="mark.webp" data-fallback="mark" alt="">
      <h2>Welcome to OpenMoka</h2>
      <p class="onb-sub">A calm little focus companion for your desktop. Start a session, keep your task close, and let your cat guard your attention.</p>
      <div class="onb-features">
        <div class="onb-feature">${tile('timer')}<span>Focus timer</span></div>
        <div class="onb-feature">${tile('cat')}<span>Your cat</span></div>
        <div class="onb-feature">${tile('sound')}<span>Calm sounds</span></div>
      </div>
    </div>
    ${progress(0)}
    <div class="onb-foot">
      <button class="onb-skip" data-onb-skip="1">Skip for now</button>
      <div class="right"><button class="btn small primary" data-onb-next="1" data-onb-primary="1">Get started</button></div>
    </div>
  </div>`;
}

function stepPersonalize(): string {
  const themes = themeOptions()
    .map((theme) => {
      const meta = THEME_META[theme.name] || ['#1b2534', '#2a3546', '#ff8a5c'];
      return `<button class="onb-theme${theme.name === selectedTheme ? ' on' : ''}" aria-pressed="${
        theme.name === selectedTheme
      }" data-onb-theme="${esc(theme.name)}"><span class="onb-preview" style="--sw-bg:${meta[0]};--sw-card:${meta[1]};--sw-accent:${meta[2]}" aria-hidden="true"></span><span>${esc(
        theme.name
      )}</span></button>`;
    })
    .join('');
  const presets = presetOptions();
  const presetsHtml = presets.length
    ? `<div class="onb-section-label">Timer rhythm</div>
      <div class="onb-presets">${presets
        .map((preset) => {
          const key = preset.path.join('.');
          const on = key === selectedPreset || (!selectedPreset && preset.on);
          return `<button class="onb-preset${on ? ' on' : ''}" aria-pressed="${on}" data-onb-preset="${key}"><b>${esc(
            preset.name
          )}</b><span>${esc(preset.detail)}</span></button>`;
        })
        .join('')}</div>`
    : '';
  return `<div class="onb onb-step">
    <div class="onb-head">
      <h2>Make it yours</h2>
      <p>Pick a palette and a rhythm. You can change both later in Settings and on the Timer page.</p>
    </div>
    <div class="onb-section-label">Theme</div>
    <div class="onb-theme-grid" role="group" aria-label="Theme">${themes}</div>
    ${presetsHtml}
    ${progress(1)}
    <div class="onb-foot">
      <button class="onb-skip" data-onb-skip="1">Skip</button>
      <div class="right">
        <button class="btn small" data-onb-back="1" data-onb-focus="1">Back</button>
        <button class="btn small primary" data-onb-next="1" data-onb-primary="1">Continue</button>
      </div>
    </div>
  </div>`;
}

function stepReady(): string {
  const MAC = /Mac/i.test(navigator.userAgent);
  const mods = MAC ? ['⌃', '⌥'] : ['Ctrl', 'Alt'];
  const keyText = (letters: string): string =>
    `<span class="onb-keys">${[...mods, ...letters.split('')]
      .map((key) => `<kbd>${esc(key)}</kbd>`)
      .join('')}</span>`;
  return `<div class="onb onb-step">
    <div class="onb-head">
      <h2>You’re all set</h2>
      <p>OpenMoka lives in your tray. A few shortcuts keep your hands on the keyboard:</p>
    </div>
    <div class="onb-tips">
      <div class="onb-tip">${keyText('P')}<span><b>Start or pause</b> the timer from any app</span></div>
      <div class="onb-tip">${keyText('N')}<span><b>Add a to-do</b> without opening the panel</span></div>
      <div class="onb-tip">${keyText('O')}<span><b>Open the panel</b> whenever you need it</span></div>
    </div>
    <p class="onb-note">Tab guarding and global shortcuts can be adjusted any time in Settings → Permissions and Keyboard shortcuts.</p>
    ${progress(2)}
    <div class="onb-foot">
      <button class="onb-skip" data-onb-skip="1">Close</button>
      <div class="right">
        <button class="btn small" data-onb-back="1" data-onb-focus="1">Back</button>
        <button class="btn small primary" data-onb-finish="1" data-onb-primary="1">Start focusing</button>
      </div>
    </div>
  </div>`;
}

const stepHtml = (): string =>
  step === 0 ? stepWelcome() : step === 1 ? stepPersonalize() : stepReady();

function focusPrimary(): void {
  requestAnimationFrame(() => {
    const card = byId('modalCard');
    if (!card || !document.getElementById('modalBackdrop')?.classList.contains('open')) return;
    const target =
      card.querySelector<HTMLElement>('[data-onb-primary]') ||
      card.querySelector<HTMLElement>('button, textarea, input');
    target?.focus();
  });
}

function paintStep(focusAfter?: string): void {
  const card = byId('modalCard');
  selectedTheme = selectedTheme || activeThemeName();
  selectedPreset = selectedPreset || activePresetPath();
  card.innerHTML = stepHtml();
  wireStep();
  if (focusAfter) {
    requestAnimationFrame(() => {
      card.querySelector<HTMLElement>(focusAfter)?.focus();
    });
  } else {
    focusPrimary();
  }
}

function wireStep(): void {
  const card = byId('modalCard');
  card.querySelectorAll<HTMLElement>('[data-onb-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.onbTheme || '';
      if (!name) return;
      selectedTheme = name;
      const theme = themeOptions().find((t) => t.name === name);
      if (theme) applyPath(theme.path);
      paintStep(`[data-onb-theme="${name}"]`);
    });
  });
  card.querySelectorAll<HTMLElement>('[data-onb-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.onbPreset || '';
      if (!key) return;
      selectedPreset = key;
      applyPath(key.split('.').map(Number));
      paintStep(`[data-onb-preset="${key}"]`);
    });
  });
  const skip = card.querySelector<HTMLElement>('[data-onb-skip]');
  if (skip) {
    skip.addEventListener('click', () => {
      markOnboarded();
      closeModal();
    });
  }
  const next = card.querySelector<HTMLElement>('[data-onb-next]');
  if (next) {
    next.addEventListener('click', () => {
      step = Math.min(TOTAL_STEPS - 1, step + 1);
      paintStep();
    });
  }
  const back = card.querySelector<HTMLElement>('[data-onb-back]');
  if (back) {
    back.addEventListener('click', () => {
      step = Math.max(0, step - 1);
      paintStep();
    });
  }
  const finish = card.querySelector<HTMLElement>('[data-onb-finish]');
  if (finish) {
    finish.addEventListener('click', () => {
      markOnboarded();
      closeModal();
      if (state.page !== 'timer') {
        state.page = 'timer';
        render();
      }
    });
  }
}

export function openOnboarding(force = false): void {
  if (!force && hasOnboarded()) return;
  step = 0;
  selectedTheme = activeThemeName();
  selectedPreset = activePresetPath();
  openModal(stepHtml(), () => markOnboarded());
  byId('modalCard').setAttribute('aria-label', 'Welcome guide');
  wireStep();
  focusPrimary();
}

export function maybeShowOnboarding(): void {
  if (checked) return;
  checked = true;
  if (!hasOnboarded()) {
    openOnboarding(false);
    return;
  }
  // Keep the native launch flag in sync if a prior completion only reached localStorage.
  if (!DEMO && state.info.onboarded === false) markOnboarded();
}
