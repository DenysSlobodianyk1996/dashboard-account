import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';

import { Notifications } from '../notifications/notifications';

/** Set to `true` on a request whose page shows the error itself. */
export const SKIP_ERROR_NOTIFICATION = new HttpContextToken<boolean>(() => false);

/** Tells the user about a failed request. The caller still receives the error. */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.context.get(SKIP_ERROR_NOTIFICATION)) return next(request);

  const notifications = inject(Notifications);
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        const { title, detail } = describeError(error);
        notifications.error(title, { detail });
      },
    }),
  );
};

export function describeError(error: unknown): { title: string; detail: string } {
  const status = error instanceof HttpErrorResponse ? error.status : undefined;

  // HttpClient reports status 0 when no answer arrived at all.
  if (status === 0) {
    return {
      title: 'No connection to the server',
      detail: 'Check your connection and try again.',
    };
  }
  if (status === 404) {
    return { title: 'Not found', detail: 'It may have been moved or deleted.' };
  }
  if (status !== undefined && status >= 500) {
    return { title: 'The server has a problem', detail: 'Try again in a few minutes.' };
  }
  return { title: 'The request failed', detail: 'Reload the page and try again.' };
}
