import { HttpClient, HttpContext } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';
import type { PortfolioGoal } from './portfolio-goal';

const initialState: { goalsLoad: Load<PortfolioGoal[]> } = { goalsLoad: { status: 'loading' } };

export function withPortfolioGoals() {
  return signalStoreFeature(
    withState(initialState),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadGoals: rxMethod<void>(
        pipe(
          switchMap(() =>
            toLoad(
              http.get<PortfolioGoal[]>(`${apiBaseUrl}/portfolioGoals`, {
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((goalsLoad) => patchState(store, { goalsLoad })),
        ),
      ),
    })),
  );
}
