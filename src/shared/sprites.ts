// Shared SVG defs registration and cat/basket scene mount points.
import { CAT_DEFS, CAT_NAP, CAT_RIG } from '../cat/models';

window.MOKA_SPRITES = {
  mountDefs() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'catDefs';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = `<defs>${CAT_DEFS}</defs>`;
    document.body.prepend(svg);
  },

  mountCatStage(catEl, lyingEl) {
    catEl.innerHTML = CAT_RIG;
    lyingEl.innerHTML = CAT_NAP;
  },
};
