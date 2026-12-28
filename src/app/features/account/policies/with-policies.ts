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

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';

export interface Policy {
  id: number;
  accountId: number;
  lob: string;
  premium: number;
  /** Such as "2026-06-30". `null` while it is pending. */
  effective: string | null;
}

const initialState: { policiesLoad: Load<Policy[]> } = { policiesLoad: { status: 'loading' } };

/** The page asks for the policies once. The blocks that show them share the answer. */
export function withPolicies() {
  return signalStoreFeature(
    withState(initialState),
    withComputed(({ policiesLoad }) => ({
      /** Empty until they are loaded. */
      policies: computed(() => {
        const load = policiesLoad();
        return load.status === 'loaded' ? load.value : [];
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadPolicies: rxMethod<number>(
        pipe(
          switchMap((accountId) =>
            toLoad(
              http.get<Policy[]>(`${apiBaseUrl}/policies`, {
                params: { accountId },
                context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
              }),
            ),
          ),
          tap((policiesLoad) => patchState(store, { policiesLoad })),
        ),
      ),
    })),
  );
}
