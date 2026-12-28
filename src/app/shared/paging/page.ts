import { HttpClient, HttpContext } from '@angular/common/http';
import { map, Observable, of, switchMap } from 'rxjs';

import { SKIP_ERROR_NOTIFICATION } from '../../core/http/error-interceptor';

/** One page of a longer list. */
export interface Page<T> {
  items: T[];
  /** Starts at 1. */
  page: number;
  size: number;
  /** How many items there are on all pages together. */
  total: number;
}

export type ListFilter = Record<string, string | number | readonly string[]>;

export interface ListSort {
  field: string;
  order: 'asc' | 'desc';
}

export function lastPage({ total, size }: Pick<Page<unknown>, 'total' | 'size'>): number {
  return Math.max(1, Math.ceil(total / size));
}

/** Requests one page for a block that shows errors itself. A page that is too high gives the last. */
export function fetchPage<T>(
  http: HttpClient,
  url: string,
  {
    filter,
    sort = [],
    page,
    size,
  }: {
    filter: ListFilter;
    /** Each next one decides where those before are equal. */
    sort?: readonly ListSort[];
    page: number;
    size: number;
  },
): Observable<Page<T>> {
  const sorted: ListFilter =
    sort.length > 0
      ? {
          _sort: sort.map(({ field }) => field).join(),
          _order: sort.map(({ order }) => order).join(),
        }
      : {};
  const request = (number: number) =>
    http
      .get<T[]>(url, {
        params: { ...filter, ...sorted, _page: number, _limit: size },
        context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
        observe: 'response',
      })
      .pipe(
        map(({ body, headers }): Page<T> => {
          const total = Number(headers.get('X-Total-Count'));
          return { items: body ?? [], page: number, size, total };
        }),
      );

  return request(page).pipe(
    switchMap((result) => (page > lastPage(result) ? request(lastPage(result)) : of(result))),
  );
}
