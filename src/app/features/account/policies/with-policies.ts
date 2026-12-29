import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, effect, inject, untracked } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { type Load, toLoad } from '../../../shared/load/load';
import { PolicyChanges, withChanges } from './policy-changes';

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

const initialState: {
  policiesLoad: Load<Policy[]>;
  /** The account whose policies were requested last. */
  policiesAccountId: number | null;
  /** How many of the saved changes were there when the policies were requested. */
  savedBefore: number;
} = { policiesLoad: { status: 'loading' }, policiesAccountId: null, savedBefore: 0 };

/** The page asks for the policies once. The blocks that show them share the answer. */
export function withPolicies() {
  return signalStoreFeature(
    withState(initialState),
    withProps(() => ({ _changes: inject(PolicyChanges) })),
    withComputed(({ policiesLoad, policiesAccountId, savedBefore, _changes }) => ({
      /** Empty until they are loaded. With the changes that are being saved. */
      policies: computed(() => {
        const load = policiesLoad();
        if (load.status !== 'loaded') return [];
        // The answer may not know of these yet. It does know of the earlier ones, and wins over them.
        const savedSince = _changes.saved().slice(savedBefore());
        return withChanges(load.value, policiesAccountId(), savedSince, _changes.saving());
      }),
    })),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadPolicies: rxMethod<number>(
        pipe(
          tap((policiesAccountId) =>
            patchState(store, { policiesAccountId, savedBefore: store._changes.saved().length }),
          ),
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
    withHooks((store) => ({
      onInit: () => {
        // A save can end before there is anything to change, also after loading has failed.
        effect(() => {
          const accountId = store.policiesAccountId();
          const saved = store._changes.saved().slice(store.savedBefore());
          if (accountId === null || !saved.some((policy) => policy.accountId === accountId)) return;
          untracked(() => {
            if (store.policiesLoad().status !== 'loaded') store.loadPolicies(accountId);
          });
        });
      },
    })),
  );
}
