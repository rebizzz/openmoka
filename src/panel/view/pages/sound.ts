import { AMBG, AMBI, MIXES } from '../../data';
import { esc, type PanelViewContext } from '../context';

export function renderSoundPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  void P;
  const { diary, history, info } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  void [modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg, diary, history, info, doneDay, calOff, wardTab, deskTab];
  let h = '';
      h += `<h1>Sounds</h1><p class="lead">Cat sounds, keyboard clicks and background mixes.</p><div class="card">${toggleRow(
        find('Sounds'),
        'Cat sounds',
        'Purrs, chimes and soft meows'
      )}</div>`;

      const kb = find('Keyboard Sound');
      if (kb) {
        const KS: Record<string, [string, string]> = {
          Off: ['Off', 'Silent keys'],
          Classic: ['Classic', 'A real keyboard, as recorded'],
          Deep: ['Deep', 'Lower and warmer'],
          Crisp: ['Crisp', 'Brighter and snappier'],
          Soft: ['Soft', 'Muffled, for late nights'],
        };
        const kbSub = kb.it.sub || [];
        const pickJ = kbSub.findIndex((o) => o.t.endsWith('…'));
        const own = kbSub.find((o) => !o.sep && !o.en && o.on);
        h += `<div class="sec">Keyboard sound</div><div class="card"><div class="sounds">${kbSub
          .map((o, j) =>
            KS[o.t]
              ? `<button class="snd${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="Keyboard sound ${esc(
                  o.t
                )}" ${P([...kb.p, j])}><b>${KS[o.t][0]}</b><span>${KS[o.t][1]}</span></button>`
              : ''
          )
          .join('')}${
          pickJ >= 0
            ? `<button class="snd${own ? ' on' : ''}" aria-label="Keyboard sound from your own file" ${P([
                ...kb.p,
                pickJ,
              ])}><b>Your own…</b><span>${own ? esc(own.t) : 'Pick an audio file'}</span></button>`
            : ''
        }</div></div>`;
      }

      const bg = find('Background sounds');
      if (bg) {
        const lv: Record<string, number> = {};
        for (const g of bg.it.sub || []) {
          for (const o of g.sub || []) {
            const [n, v] = o.t.split(': ');
            const id = Object.keys(AMBI).find((k) => AMBI[k].n === n);
            if (id) lv[id] = parseInt(v, 10) || 0;
          }
        }
        const on = Object.keys(AMBI).filter((id) => lv[id] > 0);
        const off = sub(bg, 'Turn all off');
        h += `<div class="sec">Background sounds</div><div class="card">${
          on.length
            ? on
                .map(
                  (id) =>
                    `<div class="row mixrow">${aicon(id, ' on')}<div class="lbl"><b>${esc(
                      AMBI[id].n
                    )}</b></div><div class="vol"><input type="range" class="vol" min="0" max="100" step="1" value="${
                      lv[id]
                    }" data-amb="${id}" aria-label="${esc(AMBI[id].n)} volume" style="--v:${
                      lv[id]
                    }%"><output>${lv[id]}%</output></div><button class="x" data-ambt="${id}" aria-label="Turn off ${esc(
                      AMBI[id].n
                    )}">×</button></div>`
                )
                .join('')
            : `<div class="row"><div class="lbl"><b>Nothing playing</b><span>Pick a mix or tap sounds below to layer your own</span></div></div>`
        }${toggleRow(sub(bg, 'Only during focus'), 'Only during focus sessions', 'Quiet on breaks and while paused')}${
          on.length && off
            ? `<div class="row"><div class="lbl"><b>${on.length} sound${
                on.length > 1 ? 's' : ''
              } playing</b></div><button class="btn small" ${P(off.p)}>Turn all off</button></div>`
            : ''
        }</div>`;

        h += `<div class="sec">Mixes</div><div class="mixes">${MIXES.map(([n, mix], j) => {
          const cur = on.length === Object.keys(mix).length && on.every((id) => lv[id] === mix[id]);
          return `<button class="mix${cur ? ' on' : ''}" data-mix="${j}" aria-pressed="${cur}"><span class="ics">${Object.keys(mix)
            .map((id) => `<svg viewBox="0 0 24 24">${AMBI[id].ic}</svg>`)
            .join('')}</span><b>${esc(n)}</b></button>`;
        }).join('')}</div>`;

        h += `<div class="sec">All sounds</div><div class="card agroups"><div class="atiles">${AMBG.flatMap(([, list]) => list)
          .map(
            ([id, n]) =>
              `<button class="atile${lv[id] ? ' on' : ''}" data-ambt="${id}" aria-pressed="${
                lv[id] > 0
              }">${aicon(id)}<b>${esc(n)}</b></button>`
          )
          .join('')}</div></div>`;
      }
  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return h;
}
