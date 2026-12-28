import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { filter, pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { keepLoaded, type Load, toLoad } from '../../../shared/load/load';
import { fetchPage, type Page } from '../../../shared/paging/page';
import type { MyAccountsView } from './my-accounts-address';

/** The fields of an account that the table shows. */
export interface AccountSummary {
  id: number;
  name: string;
  segment: string;
  lob: string;
  broker: string;
  /** Such as "2025-04-16". */
  renewalDate: string;
  premium: number;
  ratedPremium: number;
  /** In percent. */
  lossRatio: number;
  appetite: 'High' | 'Medium' | 'Cautious';
  status: 'Active' | 'Under Review';
  triageScore: number;
  winnabilityRating: 'Very Strong' | 'Strong' | 'Medium' | 'Weak';
}

export const MY_ACCOUNTS_PAGE_SIZE = 4;

interface MyAccountsState {
  myAccountsLoad: Load<Page<AccountSummary>>;
}

const initialState: MyAccountsState = { myAccountsLoad: { status: 'loading' } };

export function withMyAccounts() {
  return signalStoreFeature(
    withState(initialState),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => ({
      loadMyAccounts: rxMethod<MyAccountsView>(
        pipe(
          // True when a page that was too high has been corrected in the address.
          filter((view) => !isShown(store.myAccountsLoad(), view)),
          switchMap(({ page }) =>
            toLoad(
              fetchPage<AccountSummary>(http, `${apiBaseUrl}/accounts`, {
                filter: {},
                page,
                size: MY_ACCOUNTS_PAGE_SIZE,
              }),
            ),
          ),
          tap((load) =>
            patchState(store, ({ myAccountsLoad }) => ({
              myAccountsLoad: keepLoaded(myAccountsLoad, load),
            })),
          ),
        ),
      ),
    })),
  );
}

function isShown(load: Load<Page<AccountSummary>>, { page }: MyAccountsView): boolean {
  return load.status === 'loaded' && !load.refreshing && load.value.page === page;
}
