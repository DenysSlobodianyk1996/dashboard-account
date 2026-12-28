import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withProps,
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

const initialState: {
  recommendationsLoad: Load<Recommendation[]>;
  /** How many of `appliedIds` were there when the recommendations were requested. */
  appliedBefore: number;
} = {
  recommendationsLoad: { status: 'loading' },
  appliedBefore: 0,
};

/** The recommendations of the account, for the block inside Winnability. */
export function withRecommendations() {
  return signalStoreFeature(
    withState(initialState),
    withProps(() => ({ _appliedIds: inject(AppliedRecommendations).appliedIds })),
    withComputed(({ recommendationsLoad, appliedBefore, _appliedIds }) => ({
      /** Empty until they are loaded. */
      recommendations: computed(() => {
        const load = recommendationsLoad();
        if (load.status !== 'loaded') return [];
        // The answer may not know of these yet. It does know of the earlier ones, and wins over them.
        const appliedSince = _appliedIds().slice(appliedBefore());
        return load.value.map((recommendation) =>
          appliedSince.includes(recommendation.id)
            ? { ...recommendation, applied: true }
            : recommendation,
        );
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadRecommendations: rxMethod<number>(
        pipe(
          tap(() => patchState(store, { appliedBefore: store._appliedIds().length })),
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
