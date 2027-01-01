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
  const { modeName, time, extra, find } = ctx;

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
  const paused = !/running/.test(extra) && (extra || '').includes('paused');
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;

  return (
    `<aside><div class="brand"><img src="mark.webp" data-fallback="mark" alt="">OpenMoka</div><nav>${PAGES.map(
      ([k, n]) =>
        `<button class="${page === k ? 'on' : ''}" data-page="${k}">${tile(k)}${n}${
          k === 'settings' && needsAccess ? '<i class="attn"></i>' : ''
        }</button>`
    ).join('')}</nav><div class="now${paused ? ' paused' : ''}"><span class="dot"></span><div><b>${esc(time)}</b><span>${esc(modeName)}${
      extra ? ' · ' + esc(extra) : ''
    }</span></div></div>${quit ? `<button class="quit" ${P(quit.p)}>Quit OpenMoka</button>` : ''}</aside><main data-view="${page}">${h}</main>`
  );
}
