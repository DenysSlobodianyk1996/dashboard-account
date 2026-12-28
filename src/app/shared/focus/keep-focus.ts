import { afterRenderEffect, DOCUMENT, ElementRef, inject } from '@angular/core';

/**
 * For a component in which a focused element can disappear, such as "Try again", which would take
 * the keyboard focus with it. The component then takes the focus, so it needs `tabindex="-1"`.
 * `changes` reads the signals that can remove an element.
 */
export function keepFocus(changes: () => unknown): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const document = inject(DOCUMENT);
  /** The last element inside that had the focus. */
  let focused: EventTarget | null = null;
  host.addEventListener('focusin', ({ target }) => (focused = target));

  afterRenderEffect(() => {
    changes();
    if (!(focused instanceof Node) || focused.isConnected) return;
    focused = null;
    if (document.activeElement === document.body) {
      host.focus({ preventScroll: true });
    }
  });
}
