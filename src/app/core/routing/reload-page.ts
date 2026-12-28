import { DOCUMENT, inject, InjectionToken } from '@angular/core';

export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', {
  factory: () => {
    const { location } = inject(DOCUMENT);
    return () => location.reload();
  },
});
