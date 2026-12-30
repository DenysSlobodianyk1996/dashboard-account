import { DOCUMENT, type ElementRef, inject, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';

/**
 * Moves the focus to `main` after moving to another page. Otherwise it would stay at a link that is
 * gone, and a screen reader would say nothing. A link to a block of the page focuses that block a
 * moment later.
 */
export function focusNewPage(main: Signal<ElementRef<HTMLElement>>): void {
  const router = inject(Router);
  const document = inject(DOCUMENT);
  let shown: string | undefined;

  router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
    if (!(event instanceof NavigationEnd)) return;
    // Without the forms that open over a page, and without filters, tabs and paging.
    const page = router.routerState.snapshot.root.firstChild?.url.join('/') ?? '';
    const isAnother = shown !== undefined && page !== shown;
    shown = page;
    // The history can also lead to an open form, which takes the focus itself.
    if (!isAnother || document.querySelector('[aria-modal="true"]')) return;
    main().nativeElement.focus({ preventScroll: true });
  });
}
