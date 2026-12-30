import { ACC_IDS, COAT_FALLBACK, COAT_IMG, NOTE_COLORS, NOTE_STYLES } from '../../data';
import { esc, type MenuField, type PanelViewContext } from '../context';

export function renderCatPage(ctx: PanelViewContext): string {
  const { state, modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg } = ctx;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;
  void P;
  const { diary, history, info } = state;
  let { doneDay, calOff, wardTab, deskTab } = state;
  void [modeName, time, extra, go, reset, skip, sw, find, sub, toggleRow, lengthRow, pillRow, aicon, deskSvg, diary, history, info, doneDay, calOff, wardTab, deskTab];
  let h = '';
      const coat = find('Coat');
      h += `<h1>Your cat</h1><p class="lead">Pick a coat, dress your cat up, and choose how it behaves.</p><div class="sec" style="margin-top:4px">Coat</div>`;
      if (coat) {
        h += `<div class="card"><div class="coats">${(coat.it.sub || [])
          .map((o, j) => {
            const img = COAT_IMG[o.t] || 'cat';
            const fill = COAT_FALLBACK[o.t] || '#18161C';
            return `<button class="coat${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="Coat ${esc(o.t)}" ${P([
              ...coat.p,
              j,
            ])}><img src="coats/${img}.webp" alt="" onerror="this.outerHTML='<svg class=coat-fallback viewBox=\\'0 0 64 56\\'><circle cx=32 cy=32 r=18 fill=\\'${fill}\\' stroke=\\'#2b232022\\'/><polygon points=18,22 20,8 29,18 fill=\\'${fill}\\'/><polygon points=46,22 44,8 35,18 fill=\\'${fill}\\'/></svg>'"><span>${esc(
              o.t
            )}</span></button>`;
          })
          .join('')}</div></div>`;
      }

      const SLOTS = [
        ['Headwear', 'Hats'],
        ['Eyewear', 'Glasses'],
        ['Neckwear', 'Neck'],
      ];
      const groups = SLOTS.map(([t, short]) => ({ t, short, g: find(t) })).filter(
        (x): x is { t: string; short: string; g: MenuField } => x.g !== null
      );
      if (groups.length) {
        if (!groups.some((x) => x.t === wardTab)) wardTab = groups[0].t;
        const clearAcc = find('Remove all accessories');
        const hasAnyAcc = groups.some((x) =>
          (x.g.it.sub || []).some((o) => o.on && o.t !== 'None')
        );
        h += `<div class="sec">Accessories</div><div class="card ward"><div class="ward-top"><div class="pills" role="tablist">${groups
          .map(
            (x) =>
              `<button role="tab" aria-selected="${x.t === wardTab}" class="${
                x.t === wardTab ? 'on' : ''
              }" data-ward="${x.t}">${x.short}</button>`
          )
          .join('')}</div>${
          clearAcc && hasAnyAcc
            ? `<button class="btn small" aria-label="Remove all accessories" ${P(clearAcc.p)}>Take all off</button>`
            : ''
        }</div>`;
        for (const x of groups) {
          const subItems = x.g.it.sub || [];
          const noneJ = subItems.findIndex((o) => o.t === 'None');
          h += `<div class="ward-pane${x.t === wardTab ? ' show' : ''}">${subItems
            .map((o, j) => {
              if (j === noneJ) return '';
              const path = o.on && noneJ >= 0 ? [...x.g.p, noneJ] : [...x.g.p, j];
              const aid = ACC_IDS[o.t] || '';
              return `<button class="acc${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="${x.t} ${esc(o.t)}${
                o.on ? ' (click to take off)' : ''
              }" title="${esc(o.t)}${o.on ? ' · click to take off' : ''}" ${P(path)}><svg class="accart" data-acc="${aid}" aria-hidden="true"><use href="#${aid}"/></svg><span>${esc(
                o.t
              )}</span></button>`;
            })
            .join('')}</div>`;
        }
        h += `</div>`;
      }

      const DESKS = [
        ['Keyboard style', 'Keyboard', 'kb'],
        ['Mouse style', 'Mouse', 'mouse'],
        ['Clock style', 'Clock', 'clock'],
      ]
        .map(([t, short, k]) => ({ t, short, k, g: find(t) }))
        .filter((x): x is { t: string; short: string; k: string; g: MenuField } => x.g !== null);
      if (DESKS.length) {
        if (!DESKS.some((x) => x.t === deskTab)) deskTab = DESKS[0].t;
        h += `<div class="sec">Desk</div><div class="card ward"><div class="ward-top"><div class="pills" role="tablist">${DESKS.map(
          (x) =>
            `<button role="tab" aria-selected="${x.t === deskTab}" class="${
              x.t === deskTab ? 'on' : ''
            }" data-desk="${x.t}">${x.short}</button>`
        ).join('')}</div></div>`;
        for (const x of DESKS) {
          h += `<div class="ward-pane${x.t === deskTab ? ' show' : ''}">${(x.g.it.sub || [])
            .map(
              (o, j) =>
                `<button class="acc${o.on ? ' on' : ''}" aria-pressed="${!!o.on}" aria-label="${x.short} ${esc(o.t)}" title="${esc(
                  o.t
                )}" ${P([...x.g.p, j])}><svg class="deskart" viewBox="${
                  x.k === 'mouse' ? '-27 -16 54 34' : '0 0 44 30'
                }" aria-hidden="true">${deskSvg(x.k, o.t, j)}</svg><span>${esc(o.t)}</span></button>`
            )
            .join('')}</div>`;
        }
        h += `</div>`;
      }

      const noteSetting = diary.settings.note;
      const noteColorSetting = diary.settings.noteColor;
      const nst =
        typeof noteSetting === 'string' && NOTE_STYLES.some(([k]) => k === noteSetting)
          ? noteSetting
          : 'classic';
      const ncol =
        typeof noteColorSetting === 'string' && NOTE_COLORS[noteColorSetting]
          ? noteColorSetting
          : 'yellow';
      const nc = NOTE_COLORS[ncol];
      const nvars = `--p1:${nc[0]};--p2:${nc[1]};--p3:${nc[2]};--p4:${nc[3]};--nink:${nc[4]}`;
      const tnOn = diary.settings.taskNote !== 'off';
      h += `<div class="sec">Task note</div><div class="card"><button class="row" role="switch" aria-checked="${tnOn}" aria-label="Task note" data-tasknote="${
        tnOn ? 'off' : 'on'
      }"><div class="lbl"><b>Task note</b><span>A sticky note by the cat with what you’re working on</span></div><span class="switch${
        tnOn ? ' on' : ''
      }"></span></button>${
        tnOn
          ? `<div class="notes" style="${nvars}">${NOTE_STYLES.map(
              ([k, n]) =>
                `<button class="nt${k === nst ? ' on' : ''}" aria-pressed="${
                  k === nst
                }" aria-label="Task note ${n}" data-note="${k}"><span class="stage"><span class="mn v-${k}${
                  k === 'classic' ? '' : ' hd'
                }"><b>Working on</b>Finish the slides</span></span>${n}</button>`
            ).join('')}</div><div class="ncolors"><span>Colour</span>${Object.entries(NOTE_COLORS)
              .map(
                ([k, c]) =>
                  `<button class="${k === ncol ? 'on' : ''}" aria-pressed="${
                    k === ncol
                  }" aria-label="Note colour ${k}" title="${k[0].toUpperCase() + k.slice(1)}" data-notecolor="${k}" style="background:${
                    c[1]
                  }"></button>`
              )
              .join('')}</div>`
          : ''
      }</div>`;

      h += `<div class="sec">Desktop</div><div class="card">${toggleRow(
        find('Show cat on desktop'),
        'Show the cat on your desktop'
      )}${toggleRow(
        find('Hide cat when an app is full screen'),
        'Hide during full screen',
        'Steps aside for full-screen videos, games and slideshows'
      )}${toggleRow(find('Show the key'), 'Show the key the cat presses', 'A little key pops up as you type')}${pillRow(
        find('Cat size'),
        'Size',
        'How big the cat is on your desktop'
      )}`;
      const mv = find('Move cat');
      if (mv)
        h += `<div class="row"><div class="lbl"><b>Lost your cat?</b><span>Bring it back to the bottom-right corner</span></div><button class="btn small" ${P(
          mv.p
        )}>Move to corner</button></div>`;
      h += `</div>`;
  state.doneDay = doneDay;
  state.calOff = calOff;
  state.wardTab = wardTab;
  state.deskTab = deskTab;
  return h;
}
