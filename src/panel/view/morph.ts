// Minimal DOM-morphing patch so live panel updates don't drop clicks or disrupt inputs.
export function morph(el: Element, to: Element, keep: Element | null): void {
  const oldChildren = [...el.childNodes];
  const used = new Set<Node>();

  const findByNode = (node: Node, index: number): Node | undefined => {
    if (node.nodeType === 1) {
      const id = (node as Element).id;
      if (id) {
        const byId = oldChildren.find(
          (child) =>
            !used.has(child) &&
            child.nodeType === 1 &&
            (child as Element).id === id
        );
        if (byId) return byId;
      }
    }
    const indexed = oldChildren[index];
    if (
      indexed &&
      !used.has(indexed) &&
      indexed.nodeType === node.nodeType &&
      indexed.nodeName === node.nodeName
    ) {
      return indexed;
    }
    return undefined;
  };

  [...to.childNodes].forEach((node, i) => {
    let oldNode = findByNode(node, i);
    if (!oldNode) {
      el.insertBefore(node, el.childNodes[i] || null);
      return;
    }
    used.add(oldNode);

    if (oldNode === keep) {
      if (el.childNodes[i] !== oldNode) el.insertBefore(oldNode, el.childNodes[i] || null);
      return;
    }

    if (oldNode.nodeName !== node.nodeName || oldNode.nodeType !== node.nodeType) {
      el.replaceChild(node, oldNode);
      used.delete(oldNode);
      used.add(node);
      return;
    }

    if (el.childNodes[i] !== oldNode) el.insertBefore(oldNode, el.childNodes[i] || null);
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

  for (let i = oldChildren.length - 1; i >= 0; i--) {
    const node = oldChildren[i];
    if (!used.has(node) && node.parentNode === el) el.removeChild(node);
  }
}
