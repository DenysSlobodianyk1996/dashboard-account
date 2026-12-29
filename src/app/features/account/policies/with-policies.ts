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

export type PolicyStatus = 'Active' | 'Pending';

export interface Policy {
  id: number;
  accountId: number;
  /** `null` until it has one. */
  policyNo: string | null;
  lob: string;
  /** The renewal premium. */
  premium: number;
  status: PolicyStatus;
  /** Such as "2026-06-30". `null` while it is pending. */
  effective: string | null;
  expiration: string | null;
  expiringTechnicalPremium: number | null;
  /** 0 or `null` for a policy that was not insured before. */
  expiringPremium: number | null;
  renewalToTechnicalPremium: number | null;
  renewalTechnicalPremium: number | null;
  /** In percent. */
  lossRatio: number | null;
}

/** What the policy form sets. */
export type PolicyFields = Pick<
  Policy,
  'policyNo' | 'lob' | 'effective' | 'expiration' | 'premium' | 'status'
>;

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
