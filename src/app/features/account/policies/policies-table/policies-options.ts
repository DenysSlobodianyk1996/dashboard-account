import type { FilterGroup, Option } from '../../../../shared/toolbar/filters';
import type { PolicyStatus } from '../with-policies';

/** What the policies table can be filtered and grouped by, in the order of the menus. */
export const POLICY_STATUSES = ['Active', 'Pending'] as const satisfies PolicyStatus[];
export const POLICY_GROUPINGS = ['status', 'lineOfBusiness'] as const;

export type PolicyGrouping = (typeof POLICY_GROUPINGS)[number];

export interface PolicyFilters {
  /** Any of these. Empty for every status. */
  statuses: readonly PolicyStatus[];
  /** Any of these lines of business. Empty for every line. */
  lines: readonly string[];
}

const GROUPING_LABELS: Record<PolicyGrouping, string> = {
  status: 'Status',
  lineOfBusiness: 'Line',
};

export const GROUPING_OPTIONS: readonly Option<PolicyGrouping>[] = POLICY_GROUPINGS.map(
  (value) => ({ value, label: GROUPING_LABELS[value] }),
);

/** `lines` are those that the account has. */
export function filterGroups(lines: readonly string[]): readonly FilterGroup<PolicyFilters>[] {
  const toOption = (value: string): Option => ({ value, label: value });
  return [
    { name: 'statuses', label: 'Status', options: POLICY_STATUSES.map(toOption) },
    { name: 'lines', label: 'Line', options: lines.map(toOption) },
  ];
}
