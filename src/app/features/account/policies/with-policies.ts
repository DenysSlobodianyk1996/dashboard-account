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
import { type Observable, pipe, switchMap, tap } from 'rxjs';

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

/** A new policy has nothing to compare with yet. */
const WITHOUT_FIGURES = {
  expiringTechnicalPremium: null,
  expiringPremium: null,
  renewalToTechnicalPremium: null,
  renewalTechnicalPremium: null,
  lossRatio: null,
} satisfies Partial<Policy>;

const initialState: {
  policiesLoad: Load<Policy[]>;
  /** The account whose policies were requested last. */
  policiesAccountId: number | null;
} = { policiesLoad: { status: 'loading' }, policiesAccountId: null };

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
          tap((policiesAccountId) => patchState(store, { policiesAccountId })),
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
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => {
      const options = { context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true) };

      /** Shows a saved policy, if the page still belongs to the same account. */
      const show = (accountId: number, change: (policies: Policy[], saved: Policy) => Policy[]) =>
        tap((saved: Policy) => {
          if (store.policiesAccountId() !== accountId) return;
          const load = store.policiesLoad();
          if (load.status === 'loaded') {
            patchState(store, { policiesLoad: { ...load, value: change(load.value, saved) } });
          } else {
            // An answer that is still on its way may not have the saved policy.
            store.loadPolicies(accountId);
          }
        });

      return {
        /** Saves a new policy, and then shows it. */
        addPolicy: (accountId: number, fields: PolicyFields): Observable<Policy> =>
          http
            .post<Policy>(
              `${apiBaseUrl}/policies`,
              { ...WITHOUT_FIGURES, ...fields, accountId },
              options,
            )
            .pipe(show(accountId, (policies, added) => [...policies, added])),

        /** Saves the fields of the form, and then shows them. The rest of the policy stays. */
        editPolicy: (accountId: number, id: number, fields: PolicyFields): Observable<Policy> =>
          http
            .patch<Policy>(`${apiBaseUrl}/policies/${id}`, fields, options)
            .pipe(
              show(accountId, (policies, edited) =>
                policies.map((policy) => (policy.id === id ? edited : policy)),
              ),
            ),
      };
    }),
  );
}
