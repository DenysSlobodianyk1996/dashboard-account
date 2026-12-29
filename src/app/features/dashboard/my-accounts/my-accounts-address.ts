import { ParamMap, Params } from '@angular/router';

import {
  inAddress,
  readOptions,
  readPage,
  withoutDefault,
  writeOptions,
} from '../../../shared/address/address-values';
import {
  ACCOUNT_APPETITES,
  ACCOUNT_GROUPINGS,
  ACCOUNT_SORT_FIELDS,
  ACCOUNT_STATUSES,
  AccountFilters,
  AccountGrouping,
  AccountSort,
} from './my-accounts-options';

/** Which part of My Accounts is shown. */
export interface MyAccountsView extends AccountFilters {
  page: number;
  /** Shared with the header, and written while typing by `AccountSearch`. */
  search: string;
  /** Without one, accounts keep the order of the API. */
  sort: AccountSort | null;
  group: AccountGrouping | null;
}

export function readMyAccountsView(params: ParamMap): MyAccountsView {
  const [field] = readOptions(params.getAll('sort'), ACCOUNT_SORT_FIELDS);
  const [group = null] = readOptions(params.getAll('group'), ACCOUNT_GROUPINGS);
  return {
    page: readPage(params.get('page')),
    search: params.get('q')?.trim() ?? '',
    statuses: readOptions(params.getAll('status'), ACCOUNT_STATUSES),
    appetites: readOptions(params.getAll('appetite'), ACCOUNT_APPETITES),
    sort: field ? { field, order: params.get('order') === 'desc' ? 'desc' : 'asc' } : null,
    group,
  };
}

export function writeMyAccountsView(view: MyAccountsView): Params {
  return {
    page: withoutDefault(view.page, 1),
    q: withoutDefault(view.search, ''),
    status: writeOptions(view.statuses),
    appetite: writeOptions(view.appetites),
    sort: view.sort && inAddress(view.sort.field),
    order: view.sort && withoutDefault(view.sort.order, 'asc'),
    group: view.group && inAddress(view.group),
  };
}
