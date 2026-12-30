// Runtime keyboard rig: maps keycodes to SVG elements and renders the desk keyboard.
import { ANY_KEYS, KB_ROWS, KEY_LABELS, type KeyEntry } from '../data';

const SVGNS = 'http://www.w3.org/2000/svg';
const $ = (id: string): HTMLElement | null => document.getElementById(id);

export const anyKey = (c: string): string => {
  let h = 0;
  for (const ch of String(c)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ANY_KEYS[h % ANY_KEYS.length];
};

const KB = { top: 252, bottom: 296, topL: 70, topR: 248, botL: 62, botR: 256 };
const ACCENT = new Set(['Backquote', 'Enter']);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const keyLabel = (c: string): string =>
  KEY_LABELS[c] || (/^Key\d+$/.test(c) ? '•' : String(c).replace(/^Key|^Digit|^Numpad/, ''));

function keySurface(face: string, leftPos: number, y: number, width: number, height: number): SVGRectElement {
  const el = document.createElementNS(SVGNS, 'rect');
  for (const [name, value] of Object.entries({ class: face, x: leftPos, y, width, height, rx: 1.5 })) {
    el.setAttribute(name, String(value));
  }
  return el;
}

export function buildKeyboard(keys: Record<string, KeyEntry>): void {
  const r = 6;
  const { top, bottom, topL, topR, botL, botR } = KB;
  const base = `M${topL + r} ${top} L${topR - r} ${top} Q${topR} ${top} ${topR + 0.6} ${top + r} L${botR - 0.4} ${bottom - r} Q${botR} ${bottom} ${botR - r} ${bottom} L${botL + r} ${bottom} Q${botL} ${bottom} ${botL + 0.4} ${bottom - r} L${topL - 0.6} ${top + r} Q${topL} ${top} ${topL + r} ${top} Z`;
  $('kbBase')?.setAttribute('d', base);
  $('kbEdge')?.setAttribute('d', base);
  $('kbEdge')?.setAttribute('transform', 'translate(0 6)');
  const g = $('keys');
  if (!g) return;

  KB_ROWS.slice().reverse().forEach((row, ri) => {
    const y0 = top + 4.5 + ri * 7.6;
    const h = 6.4;
    const yc = y0 + h / 2;
    const t = (yc - top) / (bottom - top);
    const L = lerp(topL, botL, t) + 4.5;
    const R = lerp(topR, botR, t) - 4.5;
    const unit = (R - L) / 14.5;
    let x = L;
    for (const [code, w] of row.slice().reverse()) {
      const kw = w * unit - 1.2;
      const k = document.createElementNS(SVGNS, 'g');
      k.dataset.code = code;
      k.setAttribute('class', ACCENT.has(code) ? 'key accent' : 'key');
      k.setAttribute('transform', `translate(${x + 0.7} ${y0})`);
      const wall = keySurface('wall', 0, 0.8, kw, h);
      const cap = document.createElementNS(SVGNS, 'g');
      cap.setAttribute('class', 'cap');
      cap.appendChild(keySurface('top', 0.55, -0.4, kw - 1.1, h - 0.85));
      const label = keyLabel(code);
      if (label.length === 1) {
        const legend = document.createElementNS(SVGNS, 'text');
        legend.setAttribute('x', String(kw / 2));
        legend.setAttribute('y', '3.4');
        legend.setAttribute('transform', `rotate(180 ${kw / 2} 2.4)`);
        legend.textContent = label;
        cap.appendChild(legend);
      }
      k.append(wall, cap);
      g.appendChild(k);
      keys[code] = { x: x + 0.7 + kw / 2, y: yc, el: k, t: 0 };
      x += w * unit;
    }
  });
}
