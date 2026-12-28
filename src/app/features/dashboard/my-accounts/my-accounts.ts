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
import { lossRatioColour } from './loss-ratio';
import { MyAccountsView, readMyAccountsView, writeMyAccountsView } from './my-accounts-address';
import { AccountSummary, MY_ACCOUNTS_PAGE_SIZE } from './with-my-accounts';

@Component({
  selector: 'app-my-accounts',
  imports: [AccountMenu, DatePipe, LoadState, Paging, RouterLink, StatePanel],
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

  protected readonly pageSize = MY_ACCOUNTS_PAGE_SIZE;
  protected readonly statuses: Record<AccountSummary['status'], { label: string; color: string }> =
    {
      Active: { label: 'Active', color: 'status-green' },
      'Under Review': { label: 'Under review', color: 'status-blue' },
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

  protected retry(): void {
    this.store.loadMyAccounts(this.view());
  }

  private change(changes: Partial<MyAccountsView>, options?: { replace?: boolean }): void {
    // Not from `view`, which misses a search that is still on its way to the address.
    this.address.change({ ...this.address.latest(), ...changes }, options);
  }
}
