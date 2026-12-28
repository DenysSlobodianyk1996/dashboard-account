import { HttpClient, HttpContext } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';

export interface NewsItem {
  id: number;
  title: string;
  impact: 'High' | 'Medium' | 'Information';
}

/** How many news items the block has room for. */
export const NEWS_COUNT = 3;

const initialState: { newsLoad: Load<NewsItem[]> } = { newsLoad: { status: 'loading' } };

export function withMarketNews() {
  return signalStoreFeature(
    withState(initialState),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadNews: rxMethod<void>(
        pipe(
          switchMap(() =>
            toLoad(
              http.get<NewsItem[]>(`${apiBaseUrl}/news`, {
                params: { _sort: 'publishedAt', _order: 'desc', _limit: NEWS_COUNT },
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((newsLoad) => patchState(store, { newsLoad })),
        ),
      ),
    })),
  );
}
