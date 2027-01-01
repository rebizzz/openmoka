import { esc, type MenuField, type PanelViewContext } from '../context';

export function renderGuardPage(ctx: PanelViewContext): string {
  const { state, find, sub, toggleRow } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  let h = '';
      const g = find('Doom-scroll guard');
      const sites = state.diary.guardSites || [];
      const on = g ? sub(g, 'Swat') : null;
      const live = !!(on && on.it.on);
      h += `<div class="page-head"><div><h1>Focus guard</h1><p class="lead">While a focus session runs, your cat keeps distractions away.</p></div><span class="statuspill${live ? ' on' : ''}"><i aria-hidden="true"></i>${live ? 'Guarding' : 'Off'}</span></div>`;
      if (g) {
        const edit = sub(g, 'Edit');
        const STYLES = [
          ['Gentle', 'Gentle', 'Your cat warns you, nothing closes.'],
          ['Warn', 'Warn first', 'A warning, then the tab closes.'],
          ['Strict', 'Strict', 'The tab closes right away.'],
        ];
        const cur = STYLES.map(([pre, t, d]) => ({ s: sub(g, pre), t, d })).filter(
          (x): x is { s: MenuField; t: string; d: string } => x.s !== null
        );
        const sel = cur.find((x) => x.s.it.on) || cur[1] || cur[0];
        h += `<div class="card gcard">${toggleRow(
          on,
          'Close distracting tabs',
          'YouTube, Instagram, TikTok and other sites you pick'
        )}<div class="gbody"><div class="${live ? '' : 'dim'}"><div class="row"><div class="lbl"><b>How strict</b><span>${esc(
          sel ? sel.d : ''
        )}</span></div><div class="pills">${cur
          .map(
            (x) =>
              `<button class="${x.s.it.on ? 'on' : ''}"${x.s.it.en ? '' : ' disabled'} aria-pressed="${
                !!x.s.it.on
              }" aria-label="Strictness ${x.t}" ${P(x.s.p)}>${x.t}</button>`
          )
          .join('')}</div></div></div>${
          edit
            ? `<div class="row"><div class="lbl"><b>Distracting sites</b><span>The sites your cat closes</span></div><button class="btn small" ${P(
                edit.p
              )}>Edit…</button></div>`
            : ''
        }${
          sites.length
            ? `<div class="row sites-row"><div class="lbl"><b>Watching ${sites.length} site${
                sites.length === 1 ? '' : 's'
              }</b></div><div class="sitechips">${sites
                .slice(0, 8)
                .map((site) => `<span class="sitechip">${esc(site.replace(/^www\./, ''))}</span>`)
                .join('')}${
                sites.length > 8 ? `<span class="sitechip more">+${sites.length - 8}</span>` : ''
              }</div></div>`
            : ''
        }</div></div><p class="note">The guard only steps in while a focus session is running — it stays quiet on breaks and while paused.</p>`;
      }
  return h;
}
