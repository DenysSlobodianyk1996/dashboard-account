import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { filter, forkJoin, map, Observable, of, pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { keepLoaded, type Load, toLoad } from '../../../shared/load/load';
import { fetchPage, type ListFilter, type ListSort, type Page } from '../../../shared/paging/page';
import { type MyAccountsView, writeMyAccountsView } from './my-accounts-address';
import type { AccountAppetite, AccountGrouping, AccountStatus } from './my-accounts-options';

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

const GROUPED_FIELDS = {
  status: 'status',
  broker: 'broker',
  lineOfBusiness: 'lob',
} satisfies Record<AccountGrouping, keyof AccountSummary>;

/** The accounts on the page that belong together. */
export interface AccountGroup {
  /** What they have in common, such as "Aon Risk". */
  name: string;
  /** How many matching accounts there are on all pages together. */
  total: number;
  accounts: AccountSummary[];
}

export interface MyAccountsPage extends Page<AccountSummary> {
  /** What was asked for. Its page may have been too high. */
  view: MyAccountsView;
  /** `null` without a grouping. */
  groups: AccountGroup[] | null;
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
          switchMap((view) => toLoad(fetchMyAccounts(http, `${apiBaseUrl}/accounts`, view))),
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

/** The rows and the counts of their groups arrive or fail together, so that they always agree. */
function fetchMyAccounts(
  http: HttpClient,
  url: string,
  view: MyAccountsView,
): Observable<MyAccountsPage> {
  return fetchPage<AccountSummary>(http, url, {
    filter: toListFilter(view),
    sort: toListSort(view),
    page: view.page,
    size: MY_ACCOUNTS_PAGE_SIZE,
  }).pipe(
    switchMap((page) =>
      fetchGroups(http, url, view, page.items).pipe(
        map((groups): MyAccountsPage => ({ ...page, view, groups })),
      ),
    ),
  );
}

function fetchGroups(
  http: HttpClient,
  url: string,
  view: MyAccountsView,
  accounts: AccountSummary[],
): Observable<AccountGroup[] | null> {
  if (!view.group) return of(null);
  if (accounts.length === 0) return of([]);
  const field = GROUPED_FIELDS[view.group];
  const names = [...new Set(accounts.map((account) => account[field]))];
  return forkJoin(
    names.map((name) =>
      // One account is requested, because only the total is needed. When the accounts are also
      // filtered by this field, the name replaces the chosen values, of which it is one.
      fetchPage(http, url, {
        filter: { ...toListFilter(view), [field]: name },
        page: 1,
        size: 1,
      }).pipe(
        map(({ total }) => ({
          name,
          total,
          accounts: accounts.filter((account) => account[field] === name),
        })),
      ),
    ),
  );
}

function toListSort({ group, sort }: MyAccountsView): ListSort[] {
  return [
    ...(group ? [{ field: GROUPED_FIELDS[group], order: 'asc' } as const] : []),
    ...(sort ? [sort] : []),
  ];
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
