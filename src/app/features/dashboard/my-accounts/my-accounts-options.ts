import type { AccountAppetite, AccountStatus } from '../../../shared/account/account-summary';
import type { FilterGroup, Option } from '../../../shared/toolbar/filters';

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
const GROUPING_LABELS: Record<AccountGrouping, string> = {
  status: 'Status',
  broker: 'Broker',
  lineOfBusiness: 'Line',
};

export const FILTER_GROUPS: readonly FilterGroup<AccountFilters>[] = [
  {
    name: 'statuses',
    label: 'Status',
    options: ACCOUNT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
  },
  {
    name: 'appetites',
    label: 'Appetite',
    options: ACCOUNT_APPETITES.map((value) => ({ value, label: value })),
  },
];
export const GROUPING_OPTIONS: readonly Option<AccountGrouping>[] = ACCOUNT_GROUPINGS.map(
  (value) => ({ value, label: GROUPING_LABELS[value] }),
);
