import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, switchMap, take } from 'rxjs';

import { DemoApi } from '../api/demo-api';
import { isForOwnApi } from './own-api';

/**
 * Holds requests back while the in-browser API is not running. Sent anyway, they would reach the
 * host of the site, whose 404 looks like a missing record. `App` explains the problem meanwhile.
 */
export const demoApiInterceptor: HttpInterceptorFn = (request, next) => {
  const { failed } = inject(DemoApi);
  if (!failed() || !isForOwnApi(request)) return next(request);

  return toObservable(failed).pipe(
    filter((stillFailed) => !stillFailed),
    take(1),
    switchMap(() => next(request)),
  );
};
