import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../../shared/load/load';
import { AppliedRecommendations } from './applied-recommendations';

export interface Recommendation {
  id: number;
  accountId: number;
  title: string;
  description: string;
  applied: boolean;
}

const initialState: { recommendationsLoad: Load<Recommendation[]> } = {
  recommendationsLoad: { status: 'loading' },
};

/** The recommendations of the account, for the block inside Winnability. */
export function withRecommendations() {
  return signalStoreFeature(
    withState(initialState),
    withComputed(({ recommendationsLoad }, { appliedIds } = inject(AppliedRecommendations)) => ({
      /** Empty until they are loaded. */
      recommendations: computed(() => {
        const load = recommendationsLoad();
        if (load.status !== 'loaded') return [];
        // Applied since they were requested.
        return load.value.map((recommendation) =>
          appliedIds().includes(recommendation.id)
            ? { ...recommendation, applied: true }
            : recommendation,
        );
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadRecommendations: rxMethod<number>(
        pipe(
          switchMap((accountId) =>
            toLoad(
              http.get<Recommendation[]>(`${apiBaseUrl}/recommendations`, {
                params: { accountId },
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((recommendationsLoad) => patchState(store, { recommendationsLoad })),
        ),
      ),
    })),
  );
}
