import { ParamMap, Params } from '@angular/router';

import { readPage, withoutDefault } from '../../../shared/address/address-values';

/** Which part of My Accounts is shown. */
export interface MyAccountsView {
  page: number;
}

export function readMyAccountsView(params: ParamMap): MyAccountsView {
  return { page: readPage(params.get('page')) };
}

export function writeMyAccountsView({ page }: MyAccountsView): Params {
  return { page: withoutDefault(page, 1) };
}
