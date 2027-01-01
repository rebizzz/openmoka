// Desk styling: keyboard, mouse, pad and clock recolor presets.

export type DeskKey = 'kb' | 'mouse' | 'clock';

export interface DeskSettings {
  kb: string;
  mouse: string;
  clock: string;
  [key: string]: unknown;
}

export const isDeskKey = (key: string): key is DeskKey =>
  key === 'kb' || key === 'mouse' || key === 'clock';

export const isDeskValue = (key: string, value: unknown): boolean =>
  isDeskKey(key) && String(value) in DESK[key];

const SVGNS = 'http://www.w3.org/2000/svg';
const $ = (id: string): HTMLElement | null => document.getElementById(id);

const DESK = {
  kb: {
    classic: null,
    snow:     [['#FFFFFF', '#E9EDF2'], '#B9C1CC', '#7D8896', ['#8EC5FF', '#5C9FE8'], '#3E78B8', ['#FFFFFF', '#F1F3F6', '#E2E6EC'], ['#D5DAE1', '#BFC5CE', '#A7AEB9'], '#C9CFD8'],
    sakura:   [['#FFE4EA', '#F9CCD7'], '#E39AAE', '#B4566F', ['#F27A98', '#DE5C7E'], '#A8405C', ['#F4A9BB', '#EC93A9', '#E07F98'], ['#D27089', '#BE5F78', '#A44F66'], '#E89AAE'],
    matcha:   [['#E9F2DF', '#D6E5C6'], '#A7BF92', '#55703F', ['#6E9A55', '#557F40'], '#3E5F2D', ['#93B37E', '#7FA26A', '#6D9058'], ['#62824F', '#557344', '#466038'], '#87A872'],
    ocean:    [['#EAF4FF', '#CFE3F7'], '#8FAAC8', '#4F6A8A', ['#FF8A6B', '#EE6A48'], '#B6462B', ['#3B5A86', '#2E4A72', '#233B5E'], ['#253D61', '#1B2F4D', '#121F35'], '#4A6A96'],
    retro:    [['#EDE6D6', '#D9D0BC'], '#A79D86', '#6E6656', ['#D9534F', '#B83B37'], '#82231F', ['#E8DFC8', '#DCD2B8', '#CBBFA2'], ['#BDB197', '#A89C82', '#91866D'], '#B5AA90'],
    carbon:   [['#4A4850', '#36343B'], '#1E1D22', '#B9B4C2', ['#6EE7B7', '#3CC796'], '#1F8A63', ['#2A2930', '#1F1E24', '#16151A'], ['#141317', '#0D0C10', '#060608'], '#3A3842'],
    lavender: [['#F1EBFC', '#E1D6F7'], '#B9A7E0', '#6B55A6', ['#9F84E6', '#8668D6'], '#5E43A8', ['#B8A3E8', '#A891DE', '#9680D2'], ['#8670C2', '#7660B0', '#634F98'], '#AE99E2'],
  },
  mouse: {
    classic: null,
    black: [['#6B6873', '#45434B', '#2E2C33', '#1B1A1F'], '#121115', '#18171B', '#3A3840', '#77727F', ['#55525C', '#2E2C33']],
    pink:  [['#FFF4F6', '#FFD3DD', '#F4AFC0', '#D98A9E'], '#B66B7E', '#D58FA0', '#EAB0BF', '#B86A7E', ['#F4A9BB', '#CF7F95']],
    mint:  [['#F4FFF9', '#CDEFDD', '#A8DCC0', '#82C2A0'], '#5E9E7D', '#7FB898', '#A4D6BA', '#5E9E7D', ['#8FCFAE', '#629F82']],
    blue:  [['#F2F8FF', '#CFE2FA', '#A8C6EE', '#7FA4D6'], '#5C7FB1', '#7F9FCC', '#A7C2E8', '#55779F', ['#8DB2E3', '#6286B8']],
    lilac: [['#FBF7FF', '#E6DAF7', '#CDB9EE', '#AE97D8'], '#8670B2', '#A28DCB', '#CDB9EE', '#7D67A8', ['#B9A3E6', '#8E77C2']],
    navy:  [['#E6EEF9', '#9FB4D3', '#5C77A0', '#3A527A'], '#25385A', '#4A628A', '#8BA2C6', '#2E4468', ['#3F5880', '#253A5C']],
    peach: [['#FFF8F2', '#FFDCC6', '#F7BC9C', '#DE9A78'], '#B8735A', '#D9997C', '#F0BFA6', '#B36F55', ['#F4A882', '#CF8160']],
  },
  clock: {
    classic: null,
    ocean:    [['#4A6A96', '#2E4A72'], '#1B2F4D', '#DCEBFA', '#8FAAC8', '#23395B', '#5A7AA6', '#8EC5FF', '#8EC5FF'],
    alarm:    [['#F7F3EC', '#DDD4C4'], '#9C9284', '#2B2A30', '#141317', '#FFB547', '#3F3D44', '#FFB547', '#C9BFAF', '<path d="M3 7 A8 8 0 0 1 14 0 Z" fill="#C9BFAF" stroke="#9C9284" stroke-width=".8"/><path d="M53 7 A8 8 0 0 0 42 0 Z" fill="#C9BFAF" stroke="#9C9284" stroke-width=".8"/><path d="M10 37 L6 42 M46 37 L50 42" stroke="#9C9284" stroke-width="2.4" stroke-linecap="round"/>'],
    wood:     [['#C99566', '#A7714A'], '#7A4E30', '#3A2618', '#2A1A10', '#FFB066', '#5E3E27', '#FFB066', '#8A5A36', '', 0, false, true],
    night:    [['#3A3842', '#24232A'], '#111015', '#0F0E12', '#000000', '#FF5A4E', '#2C2A33', '#FF5A4E', '#FF5A4E', '', 0, true],
    mint:     [['#BFEBD6', '#93D6B6'], '#5FA888', '#1F3B32', '#13261F', '#7CF2C0', '#7FC4A4', '#2E8C66', '#2E8C66', '', 0, true],
    lavender: [['#E3D8F8', '#C9B8EE'], '#9A84C7', '#FBF8FF', '#B9A7E0', '#6B55A6', '#D9CCF2', '#8668D6', '#8668D6'],
    cat:      [['#FFE1E8', '#F7C3D0'], '#D38A9E', '#FFF8FA', '#E8B4C2', '#B5506B', '#F3C6D2', '#E8728F', '#E8728F', '<path d="M6 7 L9 -4 L19 5Z M50 7 L47 -4 L37 5Z" fill="#F7C3D0" stroke="#D38A9E" stroke-width=".8" stroke-linejoin="round"/><path d="M9.6 1.5 L11 -1 L15 4Z M46.4 1.5 L45 -1 L41 4Z" fill="#E8728F" opacity=".7"/>'],
  },
} as const;

const padSvg = ([top, side]: readonly [string, string]) =>
  `<ellipse cx="0" cy="7" rx="26" ry="9" fill="${side}"/><ellipse cx="0" cy="4" rx="26" ry="9" fill="${top}"/><ellipse cx="-10" cy="1" rx="8" ry="2.4" fill="#FFFFFF" opacity=".22"/>`;

export function createDesk(settings: DeskSettings): { apply: () => void } {
  const stopsOf = (id: string) => [...document.querySelectorAll(`#${id} stop`)];
  const mouseG = $('mouse')!;
  const mouseRot = mouseG.querySelector('g[transform="rotate(8)"]')!;
  const mouseIn = mouseRot.querySelector('g')!;
  const clockBox = $('tomatoSkin')!.parentNode as Element;
  const clockRects = clockBox.querySelectorAll(':scope > rect');
  const el = {
    mouseBase: mouseRot.querySelector(':scope > path')!,
    mouseSeam: mouseIn.querySelector('path:not([id])')!,
    mouseWell: mouseIn.querySelector('rect:not([id])')!,
    clockShine: clockBox.querySelector(':scope > path')!,
    clockScreen: clockRects[1],
    clockTrack: clockRects[2],
    clockBtn: clockBox.querySelector(':scope > circle')!,
  };
  const orig = {
    stops: Object.fromEntries(['gKey', 'gAccentKey', 'gKb', 'gKbEdge', 'gMouse', 'gClockCream'].map((id) => [id, stopsOf(id).map((s) => s.getAttribute('stop-color'))])),
    pad: $('pad')!.innerHTML,
    attrs: (
      [
        [$('kbBase')!, 'stroke'], [el.mouseBase, 'fill'], [el.mouseSeam, 'stroke'], [el.mouseWell, 'fill'], [$('wheel')!, 'fill'],
        [$('tomatoSkin')!, 'stroke'], [$('tomatoSkin')!, 'rx'], [el.clockScreen, 'fill'], [el.clockScreen, 'stroke'], [el.clockTrack, 'fill'],
        [$('clockText')!, 'fill'], [$('clockText')!, 'style'], [$('clockBar')!, 'fill'], [el.clockBtn, 'fill'], [el.clockShine, 'opacity'],
      ] as [Element, string][]
    ).map(([e, a]) => [e, a, e == null ? null : e.getAttribute(a)] as [Element, string, string | null]),
  };
  const css = document.createElement('style');
  document.head.append(css);
  const stops = (id: string, cs: readonly string[]) => stopsOf(id).forEach((s, i) => s.setAttribute('stop-color', cs[i] || orig.stops[id][i] || ''));
  const set = (e: Element, a: string, v: string | number) => { if (!e) return; e.setAttribute(a, String(v)); };

  function apply() {
    for (const k of Object.keys(DESK) as DeskKey[]) {
      if (!(String(settings[k]) in DESK[k])) settings[k] = 'classic';
    }
    for (const [id, cs] of Object.entries(orig.stops)) stops(id, cs.map((x) => x || ''));
    for (const [e, a, v] of orig.attrs) {
      if (!e) continue;
      if (v === null) e.removeAttribute(a);
      else e.setAttribute(a, v);
    }
    $('pad')!.innerHTML = orig.pad;
    document.querySelectorAll('.desk-extra').forEach((e) => e.remove());
    css.textContent = '';

    const k = (DESK.kb as Record<string, any>)[settings.kb];
    if (k) {
      const [top, wall, leg, acc, accWall, body, edge, line] = k;
      stops('gKey', top);
      stops('gAccentKey', acc);
      stops('gKb', body);
      stops('gKbEdge', edge);
      set($('kbBase')!, 'stroke', line);
      css.textContent += `.key .wall{fill:${wall}}.key.accent .wall{fill:${accWall}}.key text{fill:${leg}}`;
    }
    const m = (DESK.mouse as Record<string, any>)[settings.mouse];
    if (m) {
      const [shell, base, seam, well, wheel, pad] = m;
      stops('gMouse', shell);
      set(el.mouseBase, 'fill', base);
      set(el.mouseSeam, 'stroke', seam);
      set(el.mouseWell, 'fill', well);
      set($('wheel')!, 'fill', wheel);
      $('pad')!.innerHTML = padSvg(pad);
    }
    const c = (DESK.clock as Record<string, any>)[settings.clock];
    if (c) {
      const [skin, line, screen, screenLine, digits, track, bar, btn, extra, rx, glow, dimShine] = c;
      stops('gClockCream', skin);
      set($('tomatoSkin')!, 'stroke', line);
      if (rx) set($('tomatoSkin')!, 'rx', rx);
      set(el.clockScreen, 'fill', screen);
      set(el.clockScreen, 'stroke', screenLine);
      set(el.clockTrack, 'fill', track);
      set($('clockText')!, 'fill', digits);
      set($('clockBar')!, 'fill', bar);
      set(el.clockBtn, 'fill', btn);
      if (glow) set($('clockText')!, 'style', `font-variant-numeric: tabular-nums; filter: drop-shadow(0 0 1.5px ${digits})`);
      if (glow || dimShine) set(el.clockShine, 'opacity', '.15');
      if (dimShine) {
        const gEl = document.createElementNS(SVGNS, 'path');
        gEl.setAttribute('class', 'desk-extra');
        gEl.setAttribute('d', 'M3 12 C18 10 36 14 53 11 M3 30 C20 32 34 28 53 31');
        gEl.setAttribute('stroke', '#8E5C38');
        gEl.setAttribute('stroke-width', '.7');
        gEl.setAttribute('fill', 'none');
        gEl.setAttribute('opacity', '.7');
        $('tomatoSkin')!.after(gEl);
      }
      if (extra) {
        const gEl = document.createElementNS(SVGNS, 'g');
        gEl.setAttribute('class', 'desk-extra');
        gEl.innerHTML = extra;
        clockBox.prepend(gEl);
      }
    }
  }
  return { apply };
}
