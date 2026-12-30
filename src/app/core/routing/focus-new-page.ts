import {
  afterNextRender,
  DOCUMENT,
  type ElementRef,
  inject,
  Injector,
  type Signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

import { makeFocusable } from '../../shared/focus/make-focusable';

/**
 * Moves the focus to `main` after moving to another page. Otherwise it would stay at a link that is
 * gone, and a screen reader would say nothing. A link to a block of the page focuses that block a
 * moment later.
 */
export function focusNewPage(main: Signal<ElementRef<HTMLElement>>): void {
  const router = inject(Router);
  const document = inject(DOCUMENT);
  const injector = inject(Injector);
  let shown: string | undefined;
  let focusedBefore: Element | null = null;

  const moveFocus = () => {
    // Not when the user has moved it while the page was loading, or a form over the page has it.
    const { activeElement, body } = document;
    if (activeElement !== body && activeElement !== focusedBefore) return;
    makeFocusable(main().nativeElement).focus({ preventScroll: true });
  };

  router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
    if (event instanceof NavigationStart) focusedBefore = document.activeElement;
    if (!(event instanceof NavigationEnd)) return;
    // Without the forms that open over a page, and without filters, tabs and paging.
    const page = router.routerState.snapshot.root.firstChild?.url.join('/') ?? '';
    const isAnother = shown !== undefined && page !== shown;
    shown = page;
    // The router sets the title, which names `main`, only after this event.
    if (isAnother) afterNextRender(moveFocus, { injector });
  });
}
