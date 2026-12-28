import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Notifications } from '../../../core/notifications/notifications';
import { AccountSearch } from '../../../core/search/account-search';
import { injectAddressState } from '../../../shared/address/address-state';
import { formatShortMoney } from '../../../shared/format/short-money';
import { LoadState } from '../../../shared/load/load-state';
import { lastPage } from '../../../shared/paging/page';
import { Paging } from '../../../shared/paging/paging';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import { AccountMenu } from '../account-menu/account-menu';
import { DashboardStore } from '../dashboard-store';
import { AccountFilterMenu } from './account-filter-menu';
import { AccountGroupMenu } from './account-group-menu';
import { AccountSortMenu } from './account-sort-menu';
import { ActiveFilters } from './active-filters';
import { lossRatioColour } from './loss-ratio';
import { MyAccountsView, readMyAccountsView, writeMyAccountsView } from './my-accounts-address';
import {
  AccountFilters,
  AccountGrouping,
  AccountSort,
  AccountSortField,
  NO_FILTERS,
  STATUS_LABELS,
} from './my-accounts-options';
import { AccountSummary, MY_ACCOUNTS_PAGE_SIZE } from './with-my-accounts';

@Component({
  selector: 'app-my-accounts',
  imports: [
    AccountFilterMenu,
    AccountGroupMenu,
    AccountMenu,
    AccountSortMenu,
    ActiveFilters,
    DatePipe,
    LoadState,
    Paging,
    RouterLink,
    StatePanel,
  ],
  templateUrl: './my-accounts.html',
  styleUrl: './my-accounts.scss',
})
export class MyAccounts {
  protected readonly store = inject(DashboardStore);
  protected readonly search = inject(AccountSearch);
  protected readonly notifications = inject(Notifications);
  private readonly address = injectAddressState(readMyAccountsView, writeMyAccountsView);

  protected readonly view = this.address.value;
  protected readonly shown = computed(() => {
    const load = this.store.myAccountsLoad();
    return load.status === 'loaded' ? load.value : undefined;
  });
  /** One for each group, or a single one without a name. */
  protected readonly sections = computed(() => {
    const page = this.shown();
    if (!page?.groups) return [{ name: null, count: '', accounts: page?.items ?? [] }];
    return page.groups.map(({ name, total, accounts }) => ({
      name: page.view.group === 'status' ? STATUS_LABELS[accounts[0].status] : name,
      count: countAccounts(total),
      accounts,
    }));
  });
  /** Whether the shown answer is that to a search or filter. */
  protected readonly isNarrowed = computed(() => {
    const view = this.shown()?.view;
    return !!view && !!(view.search || view.statuses.length || view.appetites.length);
  });
  /** Nothing is said when no account is left, because the message in place of the table is. */
  protected readonly announcement = computed(() => {
    const total = this.shown()?.total;
    if (!total) return '';
    const count = countAccounts(total);
    if (!this.isNarrowed()) return count;
    return `${count} ${total === 1 ? 'matches' : 'match'}`;
  });

  protected readonly pageSize = MY_ACCOUNTS_PAGE_SIZE;
  protected readonly statuses: Record<AccountSummary['status'], { label: string; color: string }> =
    {
      Active: { label: STATUS_LABELS['Active'], color: 'status-green' },
      'Under Review': { label: STATUS_LABELS['Under Review'], color: 'status-blue' },
    };
  /** One entry per dot, true for a filled one. */
  protected readonly winnabilityDots: Record<AccountSummary['winnabilityRating'], boolean[]> = {
    'Very Strong': [true, true, true, true],
    Strong: [true, true, true, false],
    Medium: [true, true, false, false],
    Weak: [true, false, false, false],
  };
  protected readonly formatShortMoney = formatShortMoney;
  protected readonly lossRatioColour = lossRatioColour;

  constructor() {
    this.store.loadMyAccounts(this.view);

    // Corrects a page in the address that is too high. Old rows, shown while newer ones load, say
    // nothing about it.
    effect(() => {
      const load = this.store.myAccountsLoad();
      if (load.status !== 'loaded' || load.refreshing) return;
      const page = lastPage(load.value);
      if (this.view().page > page) this.change({ page }, { replace: true });
    });
  }

  protected openPage(page: number): void {
    this.change({ page });
  }

  protected filterBy({ statuses, appetites }: AccountFilters): void {
    this.change({ statuses, appetites, page: 1 });
  }

  protected sortBy(sort: AccountSort | null): void {
    this.change({ sort, page: 1 });
  }

  protected groupBy(group: AccountGrouping | null): void {
    this.change({ group, page: 1 });
  }

  protected clearSearchAndFilters(): void {
    this.change({ ...NO_FILTERS, search: '', page: 1 });
  }

  /** Describes the rows on the page, which stay in the old order until the new ones arrive. */
  protected sortDirection(field: AccountSortField): 'ascending' | 'descending' | null {
    const sort = this.shown()?.view.sort;
    if (sort?.field !== field) return null;
    return sort.order === 'asc' ? 'ascending' : 'descending';
  }

  protected retry(): void {
    this.store.loadMyAccounts(this.view());
  }

  private change(changes: Partial<MyAccountsView>, options?: { replace?: boolean }): void {
    // Not from `view`, which misses a search that is still on its way to the address.
    this.address.change({ ...this.address.latest(), ...changes }, options);
  }
}

function countAccounts(total: number): string {
  return `${total} ${total === 1 ? 'account' : 'accounts'}`;
}
