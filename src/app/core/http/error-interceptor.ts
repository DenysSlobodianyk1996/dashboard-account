import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { tap } from 'rxjs';

import { Notifications } from '../notifications/notifications';

/** Set to `true` on a request whose failure is explained elsewhere, or that nobody has to know of. */
export const SKIP_ERROR_NOTIFICATION = new HttpContextToken<boolean>(() => false);

/**
 * Tells the user why a request failed. Many can fail together, so they share one message. The caller
 * still receives the error, and shows what is missing because of it.
 */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.context.get(SKIP_ERROR_NOTIFICATION)) return next(request);

  const failures = inject(RequestFailures);
  const name = `${request.method} ${request.url}`;
  return next(request).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) failures.remove(name);
      },
      error: (error: unknown) => failures.add(name, error),
    }),
  );
};

const FAILURE_KEY = 'request-failure';

/** The requests that failed and have not succeeded since, whatever their parameters. */
@Service()
class RequestFailures {
  private readonly notifications = inject(Notifications);
  private readonly names = new Set<string>();

  add(name: string, error: unknown): void {
    this.names.add(name);
    const { title, detail } = describeError(error);
    this.notifications.error(title, { detail, key: FAILURE_KEY });
  }

  /** The message is no longer true once all of them have succeeded. */
  remove(name: string): void {
    if (this.names.delete(name) && this.names.size === 0) this.notifications.withdraw(FAILURE_KEY);
  }
}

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
