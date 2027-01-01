import { AMBI, DESK_COL, type MenuSubItem, type PanelViewState } from '../data';

export type MenuField = { it: MenuSubItem; p: number[] };

export interface PanelViewContext {
  state: PanelViewState;
  modeName: string;
  time: string;
  extra: string;
  total: number;
  go: MenuField | null;
  reset: MenuField | null;
  skip: MenuField | null;
  sw: MenuField | null;
  find: (prefix: string, list?: MenuSubItem[], base?: number[]) => MenuField | null;
  sub: (field: MenuField | null, prefix: string) => MenuField | null;
  toggleRow: (field: MenuField | null, title: string, subText?: string) => string;
  lengthRow: (prefix: string, title: string, subText: string) => string;
  pillRow: (
    field: MenuField | null,
    title: string,
    subText: string,
    label?: (value: string) => string
  ) => string;
  aicon: (id: string, cls?: string) => string;
  deskSvg: (kind: string, name: string, idx?: number) => string;
}

export const esc = (value: unknown): string =>
  String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

export function fitAccessories(): void {
  const accBox: Record<string, string> = {};
  document.querySelectorAll<SVGSVGElement>('svg.accart').forEach((svg) => {
    const id = svg.dataset.acc;
    const g = id && document.getElementById(id);
    if (!g || !id) return;
    if (!accBox[id]) {
      const defs = document.getElementById('catDefs');
      if (!defs) return;
      let probe = document.getElementById('accProbe') as unknown as SVGUseElement | null;
      if (!probe) {
        probe = document.createElementNS('http://www.w3.org/2000/svg', 'use') as SVGUseElement;
        probe.id = 'accProbe';
        defs.appendChild(probe);
      }
      probe.setAttribute('href', '#' + id);
      const b = probe.getBBox();
      if (!b.width) return;
      const r = 64 / 46;
      const w = Math.max(b.width, b.height * r) * 1.5;
      const h = w / r;
      accBox[id] = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h]
        .map((v) => +v.toFixed(1))
        .join(' ');
    }
    svg.setAttribute('viewBox', accBox[id]);
  });
}

const TOMATO_PAD =
  '<ellipse cx="0" cy="7" rx="26" ry="9" fill="#B83E2C"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="#E2553F"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/><path d="M-24 0 C-22 -5 -17 -6 -14 -3 C-17 0 -21 1 -24 0Z" fill="#3F8C4D"/>';

const miniPadSvg = (pad: unknown): string =>
  Array.isArray(pad) && pad.length >= 2
    ? `<ellipse cx="0" cy="7" rx="26" ry="9" fill="${String(pad[1])}"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="${String(pad[0])}"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/>`
    : TOMATO_PAD;

export function createPanelViewContext(state: PanelViewState): PanelViewContext {
  const { model } = state;
  const P = (path: number[]): string => `data-p="${path.join('.')}"`;

  const find = (
    prefix: string,
    list: MenuSubItem[] = model,
    base: number[] = []
  ): MenuField | null => {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item.sep && item.t && item.t.startsWith(prefix)) return { it: item, p: [...base, i] };
    }
    return null;
  };

  const sub = (field: MenuField | null, prefix: string): MenuField | null => {
    if (!field?.it.sub) return null;
    const i = field.it.sub.findIndex((o) => !o.sep && o.t.startsWith(prefix));
    return i < 0 ? null : { it: field.it.sub[i], p: [...field.p, i] };
  };

  const toggleRow = (field: MenuField | null, title: string, subText = ''): string =>
    field
      ? `<button class="row" role="switch" aria-checked="${!!field.it.on}" aria-label="${esc(
          title || field.it.t
        )}" ${P(field.p)}><div class="lbl"><b>${esc(title || field.it.t)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><span class="switch${field.it.on ? ' on' : ''}"></span></button>`
      : '';

  const lengthRow = (prefix: string, title: string, subText: string): string => {
    const field = find(prefix);
    if (!field) return '';
    return `<div class="row"><div class="lbl"><b>${esc(title)}</b><span>${esc(
      subText
    )}</span></div><div class="pills">${(field.it.sub || [])
      .map(
        (o, j) =>
          `<button class="${o.on ? 'on' : ''}" aria-pressed="${!!o.on}" aria-label="${esc(
            title
          )} ${esc(o.t)}" ${P([...field.p, j])}>${parseInt(o.t, 10)}</button>`
      )
      .join('')}</div></div>`;
  };

  const pillRow = (
    field: MenuField | null,
    title: string,
    subText: string,
    label: (value: string) => string = (value) => value
  ): string =>
    field
      ? `<div class="row"><div class="lbl"><b>${esc(title)}</b>${
          subText ? `<span>${esc(subText)}</span>` : ''
        }</div><div class="pills">${(field.it.sub || [])
          .map((o, j) =>
            o.sep || !o.en || o.toggle || /…$|^(Save|Remove|Turn all)/.test(o.t)
              ? ''
              : `<button class="${o.on ? 'on' : ''}" aria-pressed="${!!o.on}" aria-label="${esc(
                  title
                )} ${esc(o.t)}" ${P([...field.p, j])}>${esc(label(o.t))}</button>`
          )
          .join('')}</div></div>`
      : '';

  const aicon = (id: string, cls = ''): string =>
    `<span class="aico${cls}"><svg viewBox="0 0 24 24">${AMBI[id].ic}</svg></span>`;

  const deskSvg = (kind: string, name: string, idx = 0): string => {
    const col = DESK_COL[kind]?.[name];
    if (!col) return '';
    if (kind === 'kb') {
      return (
        `<rect x="2" y="7" width="40" height="19" rx="3.5" fill="${String(col[0])}"/>` +
        [10.5, 15, 19.5]
          .map((y, r) =>
            Array.from({ length: 6 }, (_, i) => {
              const fill = r === 2 && i === 5 ? col[2] : col[1];
              return `<rect x="${5 + i * 6}" y="${y}" width="5" height="3.4" rx="1" fill="${String(fill)}"/>`;
            }).join('')
          )
          .join('')
      );
    }
    if (kind === 'mouse') {
      const [shell, base, seam, well, wheel, pad] = col;
      const id = 'mg' + idx;
      return (
        `<defs><radialGradient id="${id}" cx="34%" cy="29%" r="77%">${(shell as string[])
          .map((color, k) => `<stop offset="${[0, 0.53, 0.83, 1][k]}" stop-color="${String(color)}"/>`)
          .join('')}</radialGradient></defs>` +
        miniPadSvg(pad) +
        `<g transform="translate(1 -3)"><ellipse cx="1.5" cy="8" rx="10.6" ry="5.1" fill="#55291D" opacity=".22"/><g transform="rotate(8)">` +
        `<path d="M0 -11 C6 -11 9.5 -6 10 .8 C11 9 7.5 13.3 .5 13.3 C-6 13.3 -10.5 9.6 -10 2 C-9.5 -5 -6 -11 0 -11Z" fill="${String(base)}"/>` +
        `<path d="M0 -12.8 C6 -12.8 9 -7.6 9.7 -1 C10.8 6.6 7.3 10.9 .5 11.1 C-6.3 11.3 -10.5 7.2 -9.9 0 C-9.5 -7.5 -6 -12.8 0 -12.8Z" fill="url(#${id})"/>` +
        `<g transform="translate(0 -1.6) rotate(180)"><path d="M0 -12.4 V.5 M-9.6 -.4 Q0 2.4 9.5 -.8" fill="none" stroke="${String(seam)}" stroke-width=".6"/><rect x="-2" y="-9.8" width="4" height="7.7" rx="2" fill="${String(well)}"/><rect x="-1.25" y="-8.5" width="2.5" height="4.8" rx="1.25" fill="${String(wheel)}"/></g></g></g>`
      );
    }
    return (
      String(col[4] || '') +
      `<rect x="5" y="5" width="34" height="22" rx="4" fill="${String(col[0])}" stroke="${String(col[1])}" stroke-width=".8"/>` +
      `<rect x="9" y="8.5" width="26" height="11" rx="2" fill="${String(col[2])}"/>` +
      `<text x="22" y="17.4" text-anchor="middle" font-size="8.5" font-weight="800" fill="${String(col[3])}" font-family="ui-rounded, system-ui, sans-serif">25</text>` +
      `<rect x="9" y="22" width="26" height="2" rx="1" fill="${String(col[3])}" opacity=".8"/>`
    );
  };

  const [modeName = 'Focus', time = '25:00', extra = ''] = (model[0]?.t || '').split(' · ');
  const settingLength = find(modeName + ':');
  const fallbackTotal =
    (settingLength ? (parseInt(settingLength.it.t.split(':')[1], 10) || 25) * 60 : 0) ||
    (() => {
      const [mm, ss] = time.split(':').map(Number);
      return (mm || 0) * 60 + (ss || 0) || 1;
    })();
  const total =
    typeof model[0]?.total === 'number' && model[0].total > 0 ? model[0].total : fallbackTotal;

  return {
    state,
    modeName,
    time,
    extra,
    total,
    go: model[1] ? { it: model[1], p: [1] } : null,
    reset: find('Reset'),
    skip: find('Skip to'),
    sw: find('Switch to'),
    find,
    sub,
    toggleRow,
    lengthRow,
    pillRow,
    aicon,
    deskSvg,
  };
}
