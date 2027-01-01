// Catnip SVG overlays and face art.

export const NIP_FX = `
  <defs>
    <linearGradient id="nipLeafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6df7c"/><stop offset="1" stop-color="#5f9f40"/></linearGradient>
    <linearGradient id="nipLeafG2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d3eca6"/><stop offset="1" stop-color="#7fb456"/></linearGradient>
    <g id="nipLeaf"></g><g id="nipLeaf2"></g>
    <g id="nipHeart"><path d="M0 9 C-14 0 -13 -13 -5 -13 C-2 -13 0 -10 0 -8 C0 -10 2 -13 5 -13 C13 -13 14 0 0 9Z" fill="#ff86a8" stroke="#2a2420" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="-5.5" cy="-7" rx="3" ry="2" fill="#fff" opacity=".75" transform="rotate(-30 -5.5 -7)"/></g>
    <g id="nipSpark"><path d="M0 -14 Q2.2 -2.2 14 0 Q2.2 2.2 0 14 Q-2.2 2.2 -14 0 Q-2.2 -2.2 0 -14Z" fill="#ffd45c" stroke="#2a2420" stroke-width="2.4" stroke-linejoin="round"/></g>
    <g id="nipZee"><text text-anchor="middle" dominant-baseline="central" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="700" font-size="40" fill="#b79bd0" stroke="#2a2420" stroke-width="3" paint-order="stroke">z</text></g>
  </defs>
  <g class="nip-parts"></g>
  <g class="nip-bang" opacity="0">
    <g fill="none" stroke="#2a2420" stroke-width="7" stroke-linecap="round"><path d="M-62 -40 L-90 -70"/><path d="M-30 -66 L-38 -104"/><path d="M62 -40 L90 -70"/></g>
    <text text-anchor="middle" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="800" font-size="150" fill="#e8624a" stroke="#2a2420" stroke-width="8" paint-order="stroke" stroke-linejoin="round">!</text>
  </g>
  <g class="nip-huh" opacity="0"><text text-anchor="middle" font-family="Fredoka, Nunito, ui-rounded, sans-serif" font-weight="800" font-size="100" fill="#fff" stroke="#2a2420" stroke-width="7" paint-order="stroke" stroke-linejoin="round">?</text></g>`;
export const NIP_LEAF = (() => {
  const side = (s: number) => {
    const out: [number, number][] = [];
    for (let i = 0; i <= 36; i++) {
      const u = i / 36;
      out.push([
        s * (17 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 1.05) * (1 - 0.1 * u) + 2.1 * Math.abs(Math.sin(u * Math.PI * 6.5)) * Math.sin(Math.PI * u)),
        23 - u * 46,
      ]);
    }
    return out;
  };
  const all = [...side(1), ...side(-1).reverse()];
  return 'M' + all.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') + 'Z';
})();
export const NIP_FACE = `
  <defs><radialGradient id="nipBlushG"><stop offset="0" stop-color="#ff7fa8" stop-opacity=".95"/><stop offset=".6" stop-color="#ff7fa8" stop-opacity=".55"/><stop offset="1" stop-color="#ff7fa8" stop-opacity="0"/></radialGradient></defs>
  <g class="nip-blush" pointer-events="none">
    <ellipse cx="123" cy="117" rx="12.5" ry="6.6" fill="url(#nipBlushG)"/><ellipse cx="195" cy="117" rx="12.5" ry="6.6" fill="url(#nipBlushG)"/>
    <path d="M118 114.5 l-2.6 4.6 M123.5 114.5 l-2.6 4.6 M129 114.5 l-2.6 4.6 M190 114.5 l-2.6 4.6 M195.5 114.5 l-2.6 4.6 M201 114.5 l-2.6 4.6" stroke="#ffd2e0" stroke-width="1.5" stroke-linecap="round"/>
  </g>
  <g class="nip-m nip-o" pointer-events="none"><ellipse cx="159" cy="123.5" rx="3.6" ry="4.6" fill="#3B1420" stroke="#120b10" stroke-width="1"/><ellipse cx="159" cy="125.6" rx="2.2" ry="1.6" fill="#E27C8E"/></g>
  <g class="nip-m nip-open" pointer-events="none"><g class="jaw">
    <path d="M149.5 119 Q159 122.2 168.5 119 Q168.6 131.5 159 133.5 Q149.4 131.5 149.5 119Z" fill="#3B1420" stroke="#120b10" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M152.5 128.6 Q159 124.2 165.5 128.6 Q163.4 132.6 159 133 Q154.6 132.6 152.5 128.6Z" fill="#E27C8E"/>
    <path d="M151.3 119.8 L153.2 124 L155 120.4Z M166.7 119.8 L164.8 124 L163 120.4Z" fill="#FFF8EE"/>
  </g></g>
  <g class="nip-m nip-w" pointer-events="none">
    <path d="M156.6 119.8 h4.8 v3.4 a2.4 2.4 0 0 1 -4.8 0z" fill="#E87F97" stroke="#7a2b3b" stroke-width=".7"/>
    <path d="M151 118.6 q4 4.8 8 0 q4 4.8 8 0" fill="none" style="stroke: var(--c-iris-light, #d9cfdd)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>
  </g>`;

