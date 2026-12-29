import { afterRenderEffect, DOCUMENT, ElementRef, inject } from '@angular/core';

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
  /** The last element inside that had the focus. */
  let focused: EventTarget | null = null;
  host.addEventListener('focusin', ({ target }) => (focused = target));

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
