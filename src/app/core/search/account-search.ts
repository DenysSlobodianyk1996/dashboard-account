import { Injectable } from '@angular/core';
import { Params } from '@angular/router';

import { AddressSearch } from '../../shared/address/address-search';
import { latestAddress } from '../../shared/address/address-state';

const DASHBOARD = '/dashboard';

/** A changed search starts at the first page of My Accounts. */
const writeSearch = (search: string): Params => ({ q: search || null, page: null });

/** The search for accounts that the header and My Accounts share. */
@Injectable({ providedIn: 'root' })
export class AccountSearch extends AddressSearch {
  constructor() {
    super({
      read: (params) => params.get('q')?.trim() ?? '',
      write: writeSearch,
      isSearchedOn: (path) => path === DASHBOARD,
    });
  }

  /** Searches from any page, and moves to My Accounts. */
  openMyAccounts(): void {
    const text = this.typed().trim();
    const { queryParams, addsStep } = latestAddress(this.router);
    const isSearched = this.address.latest() === text;
    const onDashboard = this.isHere();

    this.typed.set(text);
    this.stopWaiting();
    void this.router.navigate([DASHBOARD], {
      queryParams: {
        ...(onDashboard ? queryParams : {}),
        ...(onDashboard && isSearched ? {} : writeSearch(text)),
      },
      fragment: 'my-accounts',
      replaceUrl: onDashboard && this.hasStep && !addsStep,
      // Moves there again when the address is already right.
      onSameUrlNavigation: 'reload',
    });
    this.hasStep = false;
  }
}
