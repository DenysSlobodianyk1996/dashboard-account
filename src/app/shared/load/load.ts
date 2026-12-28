import { catchError, map, Observable, of, startWith } from 'rxjs';

/** Where a request for the data of one block stands. */
export type Load<T> =
  | { status: 'loading' }
  /** While `refreshing`, a newer value has been requested and the old one is still shown. */
  | { status: 'loaded'; value: T; refreshing?: boolean }
  | { status: 'failed' };

/**
 * Turns a request into the states that `LoadState` shows. It never fails, so it can be used inside
 * `switchMap`. The request should set `SKIP_ERROR_NOTIFICATION`, because the block shows the error.
 */
export function toLoad<T>(request: Observable<T>): Observable<Load<T>> {
  return request.pipe(
    map((value): Load<T> => ({ status: 'loaded', value })),
    catchError(() => of<Load<T>>({ status: 'failed' })),
    startWith<Load<T>>({ status: 'loading' }),
  );
}

/** Keeps a loaded value on the page while the next one loads, instead of the loading state. */
export function keepLoaded<T>(current: Load<T>, next: Load<T>): Load<T> {
  return next.status === 'loading' && current.status === 'loaded'
    ? { ...current, refreshing: true }
    : next;
}
