import { ParamMap, Params } from '@angular/router';

import {
  inAddress,
  readOptions,
  withoutDefault,
  writeOptions,
} from '../../../../shared/address/address-values';
import type { PolicyStatus } from '../with-policies';
import { POLICY_GROUPINGS, POLICY_STATUSES, PolicyGrouping } from './policies-options';

/** Which policies the table shows. */
export interface PoliciesView {
  /** Written while typing by `AddressSearch`. */
  search: string;
  statuses: readonly PolicyStatus[];
  /**
   * As in the address, such as "marine-cargo". Which of them the account has is known only once its
   * policies are loaded.
   */
  lines: readonly string[];
  group: PolicyGrouping | null;
}

export function readPoliciesView(params: ParamMap): PoliciesView {
  const [group = null] = readOptions(params.getAll('policyGroup'), POLICY_GROUPINGS);
  return {
    search: readPoliciesSearch(params),
    statuses: readOptions(params.getAll('policyStatus'), POLICY_STATUSES),
    lines: params.getAll('policyLine'),
    group,
  };
}

/** Not the names of the Dashboard: the search of the header also reads its own on this page. */
export function writePoliciesView({ search, statuses, lines, group }: PoliciesView): Params {
  return {
    ...writePoliciesSearch(search),
    policyStatus: writeOptions(statuses),
    policyLine: lines.length > 0 ? lines : null,
    policyGroup: group && inAddress(group),
  };
}

export function readPoliciesSearch(params: ParamMap): string {
  return params.get('policySearch')?.trim() ?? '';
}

export function writePoliciesSearch(search: string): Params {
  return { policySearch: withoutDefault(search, '') };
}
