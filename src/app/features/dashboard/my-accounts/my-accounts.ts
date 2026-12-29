import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Notifications } from '../../../core/notifications/notifications';
import { AccountSearch } from '../../../core/search/account-search';
import type { AccountStatus } from '../../../shared/account/account-summary';
import { injectAddressState } from '../../../shared/address/address-state';
import { formatShortMoney } from '../../../shared/format/short-money';
import { LoadState } from '../../../shared/load/load-state';
import { LossRatioBadge } from '../../../shared/loss-ratio/loss-ratio-badge';
import { lastPage } from '../../../shared/paging/page';
import { Paging } from '../../../shared/paging/paging';
import { StatePanel } from '../../../shared/state-panel/state-panel';
import { ActiveFilters } from '../../../shared/toolbar/active-filters';
import { FilterMenu } from '../../../shared/toolbar/filter-menu';
import { GroupMenu } from '../../../shared/toolbar/group-menu';
import { WinnabilityDots } from '../../../shared/winnability-dots/winnability-dots';
import { AccountMenu } from '../account-menu/account-menu';
import { DashboardStore } from '../dashboard-store';
import { AccountSortMenu } from './account-sort-menu';
import { MyAccountsView, readMyAccountsView, writeMyAccountsView } from './my-accounts-address';
import {
  AccountFilters,
  AccountGrouping,
  AccountSort,
  AccountSortField,
  FILTER_GROUPS,
  GROUPING_OPTIONS,
  NO_FILTERS,
  STATUS_LABELS,
} from './my-accounts-options';
import { MY_ACCOUNTS_PAGE_SIZE } from './with-my-accounts';

@Component({
  selector: 'app-my-accounts',
  imports: [
    AccountMenu,
    AccountSortMenu,
    ActiveFilters,
    DatePipe,
    FilterMenu,
    GroupMenu,
    LoadState,
    LossRatioBadge,
    Paging,
    RouterLink,
    StatePanel,
    WinnabilityDots,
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

  protected readonly filterGroups = FILTER_GROUPS;
  protected readonly groupings = GROUPING_OPTIONS;
  protected readonly pageSize = MY_ACCOUNTS_PAGE_SIZE;
  protected readonly statuses: Record<AccountStatus, { label: string; color: string }> = {
    Active: { label: STATUS_LABELS['Active'], color: 'status-green' },
    'Under Review': { label: STATUS_LABELS['Under Review'], color: 'status-blue' },
  };
  protected readonly formatShortMoney = formatShortMoney;

  constructor() {
    this.store.loadMyAccounts(this.view);

    // Corrects a page in the address that is too high. Old rows, shown while newer ones load, say
    // nothing about it.
    this.address.correct(() => {
      const load = this.store.myAccountsLoad();
      if (load.status !== 'loaded' || load.refreshing) return undefined;
      const page = lastPage(load.value);
      return this.view().page > page ? { ...this.view(), page } : undefined;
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

  private change(changes: Partial<MyAccountsView>): void {
    // Not from `view`, which misses a search that is still on its way to the address.
    this.address.change({ ...this.address.latest(), ...changes });
  }
}

function countAccounts(total: number): string {
  return `${total} ${total === 1 ? 'account' : 'accounts'}`;
}
