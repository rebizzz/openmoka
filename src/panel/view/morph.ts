// Minimal DOM-morphing patch so live panel updates don't drop clicks or disrupt inputs.
export function morph(el: Element, to: Element, keep: Element | null): void {
  const a = [...el.childNodes];
  const b = [...to.childNodes];
  b.forEach((node, i) => {
    const oldNode = a[i];
    if (!oldNode || oldNode.nodeType !== node.nodeType || oldNode.nodeName !== node.nodeName) {
      if (oldNode) el.replaceChild(node, oldNode);
      else el.appendChild(node);
      return;
    }
    if (oldNode === keep) return;
    if (node.nodeType !== 1) {
      if (oldNode.nodeValue !== node.nodeValue) oldNode.nodeValue = node.nodeValue;
      return;
    }
    const oldEl = oldNode as Element;
    const newEl = node as Element;
    for (const attr of [...oldEl.attributes]) {
      if (!newEl.hasAttribute(attr.name)) oldEl.removeAttribute(attr.name);
    }
    for (const attr of [...newEl.attributes]) {
      if (oldEl.getAttribute(attr.name) !== attr.value) oldEl.setAttribute(attr.name, attr.value);
    }
    if (oldEl.tagName === 'INPUT') {
      const oldInput = oldEl as HTMLInputElement;
      const newInput = newEl as HTMLInputElement;
      if (oldInput.value !== newInput.value) oldInput.value = newInput.value;
      if (oldInput.checked !== newInput.checked) oldInput.checked = newInput.checked;
    }
    morph(oldEl, newEl, keep);
  });
  for (let i = a.length - 1; i >= b.length; i--) {
    if (a[i].parentNode === el) el.removeChild(a[i]);
  }
}
