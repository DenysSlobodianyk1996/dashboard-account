import type { Policy } from '../with-policies';
import type { PolicyFilters, PolicyGrouping } from './policies-options';

/** The policies that belong together. */
export interface PolicyGroup {
  /** What they have in common, such as "Marine Cargo". */
  name: string;
  policies: Policy[];
}

const SEARCHED_FIELDS = ['lob', 'policyNo', 'status'] satisfies (keyof Policy)[];

const GROUPED_FIELDS = {
  status: 'status',
  lineOfBusiness: 'lob',
} satisfies Record<PolicyGrouping, keyof Policy>;

/** Each line of business once, by name. */
export function linesOf(policies: readonly Policy[]): string[] {
  return namesIn(policies, 'lob');
}

/** The policies that match the search and every filter. */
export function findPolicies(
  policies: readonly Policy[],
  { search, statuses, lines }: PolicyFilters & { search: string },
): Policy[] {
  const text = search.toLowerCase();
  return policies.filter(
    (policy) =>
      SEARCHED_FIELDS.some((field) => policy[field]?.toLowerCase().includes(text)) &&
      (statuses.length === 0 || statuses.includes(policy.status)) &&
      (lines.length === 0 || lines.includes(policy.lob)),
  );
}

/** The groups by name. The policies inside keep their order. */
export function groupPolicies(
  policies: readonly Policy[],
  grouping: PolicyGrouping,
): PolicyGroup[] {
  const field = GROUPED_FIELDS[grouping];
  return namesIn(policies, field).map((name) => ({
    name,
    policies: policies.filter((policy) => policy[field] === name),
  }));
}

function namesIn(policies: readonly Policy[], field: 'lob' | 'status'): string[] {
  return [...new Set(policies.map((policy) => policy[field]))].sort();
}
