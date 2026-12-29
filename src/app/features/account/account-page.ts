import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AccountDetails } from './account-details/account-details';
import { AccountHeader } from './account-header/account-header';
import { type AccountLoad, accountOf } from './account-load';
import { AccountStatus } from './account-status/account-status';
import { AccountStore } from './account-store';
import { Communication } from './communication/communication';
import { Compliance } from './compliance/compliance';
import { PerformanceMetrics } from './performance-metrics/performance-metrics';
import { PoliciesTable } from './policies/policies-table/policies-table';
import { PolicyCards } from './policies/policy-cards';

@Component({
  selector: 'app-account-page',
  imports: [
    AccountDetails,
    AccountHeader,
    AccountStatus,
    Communication,
    Compliance,
    PerformanceMetrics,
    PoliciesTable,
    PolicyCards,
    RouterOutlet,
  ],
  providers: [AccountStore],
  template: `
    @if (account(); as account) {
      <app-account-header [account]="account" />
      <div class="blocks">
        <app-performance-metrics [account]="account" />
        <app-policy-cards [account]="account" />
        <div class="progress">
          <app-account-status [account]="account" />
          <app-compliance [account]="account" />
        </div>
        <app-account-details [account]="account" />
        <app-communication [account]="account" />
        <app-policies-table [account]="account" />
      </div>
    }
    <!-- For the dialogs that open over the page. -->
    <router-outlet />
  `,
  styleUrl: './account-page.scss',
})
export class AccountPage {
  readonly accountLoad = input.required<AccountLoad>();

  /** Always there, except for a moment when the next account turns out not to exist. */
  protected readonly account = computed(() => accountOf(this.accountLoad()));

  constructor() {
    const store = inject(AccountStore);
    const accountId = computed(() => this.account()?.id);

    // Here and not in the blocks, because several of them share the policies. The router keeps this
    // page when only the account changes, so it also has to load again.
    effect(() => {
      const id = accountId();
      if (id === undefined) return;
      untracked(() => {
        store.loadPolicies(id);
        store.loadRecommendations(id);
        store.loadMessages(id);
      });
    });
  }
}
