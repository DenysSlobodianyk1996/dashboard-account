/**
 * Lets an element that is not a control take the focus, until the focus leaves it. A lasting
 * `tabindex` would also give it the focus at a click on empty space inside, which has to leave the
 * focus nowhere.
 */
export function makeFocusable(element: HTMLElement): HTMLElement {
  if (element.hasAttribute('tabindex')) return element;
  element.tabIndex = -1;
  const stop = () => {
    // It keeps the focus while another window is in front.
    if (element.ownerDocument.activeElement === element) return;
    element.removeAttribute('tabindex');
    element.removeEventListener('blur', stop);
  };
  element.addEventListener('blur', stop);
  return element;
}
