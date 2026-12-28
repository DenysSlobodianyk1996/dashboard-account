import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { filter, map, pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { keepLoaded, type Load, toLoad } from '../../../shared/load/load';
import { fetchPage, type ListFilter, type Page } from '../../../shared/paging/page';
import { type MyAccountsView, writeMyAccountsView } from './my-accounts-address';
import type { AccountAppetite, AccountStatus } from './my-accounts-options';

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
  appetite: AccountAppetite;
  status: AccountStatus;
  triageScore: number;
  winnabilityRating: 'Very Strong' | 'Strong' | 'Medium' | 'Weak';
}

export const MY_ACCOUNTS_PAGE_SIZE = 4;

/** The text columns of the table. A match elsewhere, such as in the address, would not be visible. */
const SEARCHED_FIELDS = [
  'name',
  'segment',
  'lob',
  'broker',
  'appetite',
  'status',
  'winnabilityRating',
] satisfies (keyof AccountSummary)[];

export interface MyAccountsPage extends Page<AccountSummary> {
  /** What was asked for. Its page may have been too high. */
  view: MyAccountsView;
}

interface MyAccountsState {
  myAccountsLoad: Load<MyAccountsPage>;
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
          switchMap((view) =>
            toLoad(
              fetchPage<AccountSummary>(http, `${apiBaseUrl}/accounts`, {
                filter: toListFilter(view),
                sort: view.sort ? [view.sort] : [],
                page: view.page,
                size: MY_ACCOUNTS_PAGE_SIZE,
              }).pipe(map((result): MyAccountsPage => ({ ...result, view }))),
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

function toListFilter({ search, statuses, appetites }: MyAccountsView): ListFilter {
  return {
    ...(search && { q: search, _searchIn: SEARCHED_FIELDS.join() }),
    status: statuses,
    appetite: appetites,
  };
}

function isShown(load: Load<MyAccountsPage>, view: MyAccountsView): boolean {
  if (load.status !== 'loaded' || load.refreshing) return false;
  const shown: MyAccountsView = { ...load.value.view, page: load.value.page };
  // Compares the addresses, so that nothing added to the view can be forgotten here.
  return JSON.stringify(writeMyAccountsView(shown)) === JSON.stringify(writeMyAccountsView(view));
}
