import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';

import { formatMoney } from '../../../../shared/format/money';
import { LoadState } from '../../../../shared/load/load-state';
import { LossRatioBadge } from '../../../../shared/loss-ratio/loss-ratio-badge';
import { StatePanel } from '../../../../shared/state-panel/state-panel';
import type { Account } from '../../account';
import { AccountStore } from '../../account-store';
import { LineOfBusinessIcon } from '../line-of-business-icon';
import type { PolicyStatus } from '../with-policies';
import { rateChange, totalsOf } from './policy-figures';

/** In percent. From here on a rate change is red. */
const HIGH_RATE_CHANGE = 6;

@Component({
  selector: 'app-policies-table',
  imports: [DatePipe, LineOfBusinessIcon, LoadState, LossRatioBadge, StatePanel],
  templateUrl: './policies-table.html',
  styleUrl: './policies-table.scss',
})
export class PoliciesTable {
  protected readonly store = inject(AccountStore);

  readonly account = input.required<Account>();

  /** The rows of the table. The total row covers the same policies. */
  protected readonly shown = computed(() => this.store.policies());
  protected readonly totals = computed(() => totalsOf(this.shown()));

  protected readonly statusColors: Record<PolicyStatus, string> = {
    Active: 'status-green',
    Pending: 'status-yellow',
  };
  protected readonly rateChange = rateChange;

  protected formatPremium(amount: number | null): string {
    return amount === null ? '—' : formatMoney(amount);
  }

  protected formatRateChange(percent: number | null): string {
    return percent === null ? 'N/A' : `${percent.toFixed(1)}%`;
  }

  protected isHigh(rateChange: number | null): boolean {
    return rateChange !== null && rateChange >= HIGH_RATE_CHANGE;
  }
}
