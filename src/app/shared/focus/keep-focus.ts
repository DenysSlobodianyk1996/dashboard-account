import { afterRenderEffect, DestroyRef, DOCUMENT, ElementRef, inject } from '@angular/core';

/**
 * For a component in which a focused element can disappear, such as "Try again", which would take
 * the keyboard focus with it. The component then takes the focus, so it needs `tabindex="-1"`.
 * `changes` reads the signals that can remove an element. `replacement` can choose another element
 * than the component itself.
 */
export function keepFocus(
  changes: () => unknown,
  replacement?: (lost: Element) => HTMLElement | null,
): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const document = inject(DOCUMENT);
  /** The element inside that has the focus, or had it when it was removed. */
  let focused: EventTarget | null = null;
  const follow = ({ target }: FocusEvent) => {
    if (host.contains(target as Node)) focused = target;
    // The menu of the element goes away together with it, and leaves the focus nowhere.
    else if (!isInMenu(target as Element)) focused = null;
  };
  // On the document, because a menu is outside the host, and the focus can move on from there.
  document.addEventListener('focusin', follow);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('focusin', follow));

  afterRenderEffect(() => {
    changes();
    if (!(focused instanceof Element) || focused.isConnected) return;
    const lost = focused;
    focused = null;
    if (document.activeElement === document.body) {
      (replacement?.(lost) ?? host).focus({ preventScroll: true });
    }
  });
}

/** In an overlay that belongs to the element that had the focus before. A dialog does not. */
function isInMenu(element: Element): boolean {
  return !!element.closest('.cdk-overlay-container') && !element.closest('[aria-modal="true"]');
}
