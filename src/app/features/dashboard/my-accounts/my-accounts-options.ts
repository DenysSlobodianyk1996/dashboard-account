import type { AccountAppetite, AccountStatus } from '../../../shared/account/account-summary';

/** What My Accounts can be filtered, sorted and grouped by, in the order of the menus. */
export const ACCOUNT_STATUSES = ['Active', 'Under Review'] as const satisfies AccountStatus[];
export const ACCOUNT_APPETITES = [
  'High',
  'Medium',
  'Cautious',
] as const satisfies AccountAppetite[];
export const ACCOUNT_SORT_FIELDS = ['renewalDate', 'premium', 'lossRatio', 'triageScore'] as const;
export const ACCOUNT_GROUPINGS = ['status', 'broker', 'lineOfBusiness'] as const;

export type AccountSortField = (typeof ACCOUNT_SORT_FIELDS)[number];
export type AccountGrouping = (typeof ACCOUNT_GROUPINGS)[number];

export interface AccountFilters {
  /** Any of these. Empty for every status. */
  statuses: readonly AccountStatus[];
  /** Any of these. Empty for every appetite. */
  appetites: readonly AccountAppetite[];
}

export interface AccountSort {
  field: AccountSortField;
  order: 'asc' | 'desc';
}

export const NO_FILTERS: AccountFilters = { statuses: [], appetites: [] };

export const STATUS_LABELS: Record<AccountStatus, string> = {
  Active: 'Active',
  'Under Review': 'Under review',
};
export const SORT_LABELS: Record<AccountSortField, string> = {
  renewalDate: 'Renewal date',
  premium: 'Premium',
  lossRatio: 'Loss ratio',
  triageScore: 'Triage',
};
export const GROUPING_LABELS: Record<AccountGrouping, string> = {
  status: 'Status',
  broker: 'Broker',
  lineOfBusiness: 'Line',
};
