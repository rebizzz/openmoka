import { esc, type MenuField, type PanelViewContext } from '../context';

export function renderGuardPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  void P;
  const { diary, history, info } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  void [modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg, diary, history, info, doneDay, calOff, wardTab, deskTab];
  let h = '';
      const g = find('Doom-scroll guard');
      h += `<h1>Focus guard</h1><p class="lead">While a focus session runs, your cat keeps distractions away.</p>`;
      if (g) {
        const on = sub(g, 'Swat');
        const edit = sub(g, 'Edit');
        const live = on && on.it.on;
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
        )}<div class="gbody${live ? '' : ' dim'}"><div class="row"><div class="lbl"><b>How strict</b><span>${esc(
          sel ? sel.d : ''
        )}</span></div><div class="pills">${cur
          .map(
            (x) =>
              `<button class="${x.s.it.on ? 'on' : ''}"${x.s.it.en ? '' : ' disabled'} aria-pressed="${
                !!x.s.it.on
              }" aria-label="Strictness ${x.t}" ${P(x.s.p)}>${x.t}</button>`
          )
          .join('')}</div></div>${
          edit
            ? `<div class="row"><div class="lbl"><b>Distracting sites</b><span>The sites your cat closes</span></div><button class="btn small" ${P(
                edit.p
              )}>Edit…</button></div>`
            : ''
        }</div></div>`;
      }
  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return h;
}
