// Panel HTML renderer composed from per-page view modules.
import { COAT_IMG, NAV_ICONS, PAGES, type PanelViewState } from '../data';
import { createPanelViewContext, esc, fitAccessories } from './context';
import { renderCatPage } from './pages/cat';
import { renderGuardPage } from './pages/guard';
import { renderSettingsPage } from './pages/settings';
import { renderSoundPage } from './pages/sound';
import { renderStatsPage } from './pages/stats';
import { renderTimerPage } from './pages/timer';

export { esc, fitAccessories };

const tile = (key: string): string => {
  const [bg, svg] = NAV_ICONS[key];
  return `<span class="tile" style="background:${bg}"><svg viewBox="0 0 24 24">${svg}</svg></span>`;
};

export function buildPanelHtml(state: PanelViewState): string {
  const ctx = createPanelViewContext(state);
  const { page } = state;
  const { modeName, time, extra, total, find } = ctx;

  document.body.className = /short/i.test(modeName) ? 'short' : /long/i.test(modeName) ? 'long' : '';
  const activeCoatName = (find('Coat')?.it.sub || []).find((o) => o.on)?.t || '';
  const activeCoat = COAT_IMG[activeCoatName] || 'cat';
  document.documentElement.dataset.coat = activeCoat === 'cat' ? 'black' : activeCoat;
  document.documentElement.dataset.cursor = 'mochi';
  const activeTheme = (find('Theme')?.it.sub || []).find((o) => o.on)?.t || 'Midnight';
  const normalizedTheme = activeTheme.toLowerCase();
  document.documentElement.dataset.modelTheme = normalizedTheme;
  document.documentElement.dataset.theme = normalizedTheme;

  let h = '';
  if (page === 'timer') h = renderTimerPage(ctx);
  else if (page === 'stats') h = renderStatsPage(ctx);
  else if (page === 'cat') h = renderCatPage(ctx);
  else if (page === 'sound') h = renderSoundPage(ctx);
  else if (page === 'guard') h = renderGuardPage(ctx);
  else if (page === 'settings') h = renderSettingsPage(ctx);

  const perm = find('Permissions');
  const needsAccess = !!(perm && (perm.it.sub || []).some((o) => !o.sep && !o.on));
  const quit = find('Quit');
  const running = /running/.test(extra || '');
  const paused = !running && (extra || '').includes('paused');
  const [mm, ss] = time.split(':').map(Number);
  const left = (mm || 0) * 60 + (ss || 0);
  const totalSec = total || left || 1;
  const pct = Math.max(0, Math.min(100, (left / totalSec) * 100));
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;

  return (
    `<aside><div class="brand"><img src="mark.webp" data-fallback="mark" alt=""><div class="brand-copy"><b>OpenMoka</b><small>focus companion</small></div></div><div class="nav-label">Workspace</div><nav>${PAGES.map(
      ([k, n]) =>
        `<button class="${page === k ? 'on' : ''}" data-page="${k}"${
          page === k ? ' aria-current="page"' : ''
        }>${tile(k)}<span>${n}</span>${
          k === 'settings' && needsAccess ? '<i class="attn"></i>' : ''
        }</button>`
    ).join('')}</nav><div class="now${paused ? ' paused' : ''}${running ? ' running' : ''}"><div class="now-main"><span class="dot"></span><div class="now-copy"><b>${esc(time)}</b><span>${esc(modeName)}${
      extra ? ' · ' + esc(extra) : ''
    }</span></div></div><div class="now-bar" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i></div></div>${quit ? `<button class="quit" ${P(quit.p)}>Quit OpenMoka</button>` : ''}</aside><main data-view="${page}">${h}</main>`
  );
}
