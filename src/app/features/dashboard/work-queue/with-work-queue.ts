import { HttpClient, HttpContext } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStoreFeature, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, map, merge, pipe, switchMap, tap } from 'rxjs';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { CURRENT_USER } from '../../../core/current-user';
import { SKIP_ERROR_NOTIFICATION } from '../../../core/http/error-interceptor';
import { keepLoaded, type Load, toLoad } from '../../../shared/load/load';
import { fetchPage, type ListFilter, type Page } from '../../../shared/paging/page';
import { WORK_QUEUE_TABS, WorkQueueTab, WorkQueueView } from './work-queue-address';

export interface WorkItem {
  id: number;
  type: string;
  account: string;
  accountId: number;
  lob: string;
  originator: string;
  status: 'New' | 'Pending Review' | 'Completed';
  /** Such as "2025-04-16". */
  created: string;
}

export interface WorkQueuePage extends Page<WorkItem> {
  tab: WorkQueueTab;
}

export const WORK_QUEUE_PAGE_SIZE = 6;

const FILTERS: Record<WorkQueueTab, ListFilter> = {
  assigned: { assignee: CURRENT_USER.name },
  'pending-review': { status: 'Pending Review' },
  referrals: { type: 'Underwriter Referral' },
};

interface WorkQueueState {
  workQueueLoad: Load<WorkQueuePage>;
  /** Without the tabs whose count is not known. */
  workQueueCounts: Partial<Record<WorkQueueTab, number>>;
}

const initialState: WorkQueueState = { workQueueLoad: { status: 'loading' }, workQueueCounts: {} };

export function withWorkQueue() {
  return signalStoreFeature(
    withState(initialState),
    withMethods((store, http = inject(HttpClient), apiBaseUrl = inject(API_BASE_URL)) => {
      const url = `${apiBaseUrl}/workQueue`;
      /** One work item is requested, because only the total is needed. */
      const fetchCount = (tab: WorkQueueTab) =>
        fetchPage(http, url, {
          filter: FILTERS[tab],
          page: 1,
          size: 1,
          // The tab is then shown without a count.
          context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
        }).pipe(map(({ total }) => ({ tab, total })));

      return {
        loadWorkQueue: rxMethod<WorkQueueView>(
          pipe(
            // True when a page that was too high has been corrected in the address.
            filter((view) => !isShown(store.workQueueLoad(), view)),
            switchMap(({ tab, page }) =>
              toLoad(
                fetchPage<WorkItem>(http, url, {
                  filter: FILTERS[tab],
                  page,
                  size: WORK_QUEUE_PAGE_SIZE,
                }).pipe(map((result): WorkQueuePage => ({ ...result, tab }))),
              ),
            ),
            tap((load) =>
              patchState(store, ({ workQueueLoad }) => ({
                workQueueLoad: keepLoaded(workQueueLoad, load),
              })),
            ),
          ),
        ),
        loadWorkQueueCounts: rxMethod<void>(
          pipe(
            switchMap(() =>
              // One by one: a tab whose count fails is shown without it.
              merge(...WORK_QUEUE_TABS.map((tab) => fetchCount(tab).pipe(catchError(() => EMPTY)))),
            ),
            tap(({ tab, total }) =>
              patchState(store, ({ workQueueCounts }) => ({
                workQueueCounts: { ...workQueueCounts, [tab]: total },
              })),
            ),
          ),
        ),
      };
    }),
  );
}

function isShown(load: Load<WorkQueuePage>, { tab, page }: WorkQueueView): boolean {
  return (
    load.status === 'loaded' &&
    !load.refreshing &&
    load.value.tab === tab &&
    load.value.page === page
  );
}
