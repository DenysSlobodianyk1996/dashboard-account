import { DatePipe } from '@angular/common';
import { Component, computed, DOCUMENT, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { RoleStore } from '../../../../core/role/role-store';
import { AddressSearch } from '../../../../shared/address/address-search';
import { injectAddressState } from '../../../../shared/address/address-state';
import { inAddress, readOptions } from '../../../../shared/address/address-values';
import { keepFocus } from '../../../../shared/focus/keep-focus';
import { formatMoney } from '../../../../shared/format/money';
import { LoadState } from '../../../../shared/load/load-state';
import { LossRatioBadge } from '../../../../shared/loss-ratio/loss-ratio-badge';
import { RowMenu } from '../../../../shared/row-menu/row-menu';
import { StatePanel } from '../../../../shared/state-panel/state-panel';
import { ActiveFilters } from '../../../../shared/toolbar/active-filters';
import { FilterMenu } from '../../../../shared/toolbar/filter-menu';
import { GroupMenu } from '../../../../shared/toolbar/group-menu';
import type { Account } from '../../account';
import { AccountStore } from '../../account-store';
import { LineOfBusinessIcon } from '../line-of-business-icon';
import { isUnsaved } from '../policy-changes';
import { openPolicyForm } from '../policy-form/open-policy-form';
import type { Policy, PolicyStatus } from '../with-policies';
import { findPolicies, groupPolicies, linesOf } from './find-policies';
import {
  PoliciesView,
  readPoliciesSearch,
  readPoliciesView,
  writePoliciesSearch,
  writePoliciesView,
} from './policies-address';
import { filterGroups, GROUPING_OPTIONS, PolicyFilters, PolicyGrouping } from './policies-options';
import { rateChange, totalsOf } from './policy-figures';

/** In percent. From here on a rate change is red. */
const HIGH_RATE_CHANGE = 6;

/** Not that of a form for its policies. */
const ACCOUNT_PAGE = /^\/accounts\/[^/]+$/;

@Component({
  selector: 'app-policies-table',
  imports: [
    ActiveFilters,
    DatePipe,
    FilterMenu,
    GroupMenu,
    LineOfBusinessIcon,
    LoadState,
    LossRatioBadge,
    RowMenu,
    StatePanel,
  ],
  templateUrl: './policies-table.html',
  styleUrl: './policies-table.scss',
})
export class PoliciesTable {
  private readonly router = inject(Router);
  protected readonly isUnderwriter = inject(RoleStore).isUnderwriter;
  protected readonly store = inject(AccountStore);
  protected readonly search = new AddressSearch({
    read: readPoliciesSearch,
    write: writePoliciesSearch,
    isSearchedOn: (path) => ACCOUNT_PAGE.test(path),
  });
  private readonly address = injectAddressState(readPoliciesView, writePoliciesView);

  readonly account = input.required<Account>();

  protected readonly view = this.address.value;
  private readonly lines = computed(() => linesOf(this.store.policies()));
  protected readonly filterGroups = computed(() => filterGroups(this.lines()));
  /** Without the lines in the address that the account does not have. */
  protected readonly filters = computed((): PolicyFilters => {
    const { statuses, lines } = this.view();
    return { statuses, lines: readOptions(lines, this.lines()) };
  });

  /** The rows of the table. The total row covers the same policies. */
  protected readonly shown = computed(() =>
    findPolicies(this.store.policies(), { search: this.view().search, ...this.filters() }),
  );
  /** One for each group, or a single one without a name. */
  protected readonly sections = computed(() => {
    const { group } = this.view();
    if (!group) return [{ name: null, count: '', policies: this.shown() }];
    return groupPolicies(this.shown(), group).map(({ name, policies }) => ({
      name,
      count: countPolicies(policies.length),
      policies,
    }));
  });
  protected readonly totals = computed(() => totalsOf(this.shown()));
  /** Nothing is said when no policy is left, because the message in place of the table is. */
  protected readonly announcement = computed(() => {
    const total = this.shown().length;
    if (total === 0) return '';
    const count = countPolicies(total);
    const { statuses, lines } = this.filters();
    if (!this.view().search && !statuses.length && !lines.length) return count;
    return `${count} ${total === 1 ? 'matches' : 'match'}`;
  });

  protected readonly groupings = GROUPING_OPTIONS;

  protected readonly statusColors: Record<PolicyStatus, string> = {
    Active: 'status-green',
    Pending: 'status-yellow',
  };
  protected readonly rateChange = rateChange;
  protected readonly isUnsaved = isUnsaved;

  constructor() {
    const document = inject(DOCUMENT);
    // Undoing a change can move or remove its row, which the user may have reached by then.
    keepFocus(
      this.sections,
      ({ id }) => document.getElementById(id) ?? document.getElementById('policies-table'),
    );
  }

  protected filterBy({ statuses, lines }: PolicyFilters): void {
    // Lines that are not offered while there are no policies stay as they are.
    const isLoaded = this.store.policiesLoad().status === 'loaded';
    this.change({ statuses, ...(isLoaded && { lines: lines.map(inAddress) }) });
  }

  protected groupBy(group: PolicyGrouping | null): void {
    this.change({ group });
  }

  protected clearSearchAndFilters(): void {
    this.change({ search: '', statuses: [], lines: [] });
  }

  protected addPolicy(): void {
    this.openForm('new');
  }

  protected editPolicy({ id }: Policy): void {
    this.openForm(id, 'edit');
  }

  protected menuName({ lob, policyNo }: Policy): string {
    return `${lob} policy ${policyNo ?? ''}`.trim();
  }

  private openForm(...path: (string | number)[]): void {
    openPolicyForm(this.router, this.account().id, path);
  }

  protected formatPremium(amount: number | null): string {
    return amount === null ? '—' : formatMoney(amount);
  }

  protected formatRateChange(percent: number | null): string {
    return percent === null ? 'N/A' : `${percent.toFixed(1)}%`;
  }

  protected isHigh(rateChange: number | null): boolean {
    return rateChange !== null && rateChange >= HIGH_RATE_CHANGE;
  }

  private change(changes: Partial<PoliciesView>): void {
    // Not from `view`, which misses a search that is still on its way to the address.
    this.address.change({ ...this.address.latest(), ...changes });
  }
}

function countPolicies(total: number): string {
  return `${total} ${total === 1 ? 'policy' : 'policies'}`;
}
