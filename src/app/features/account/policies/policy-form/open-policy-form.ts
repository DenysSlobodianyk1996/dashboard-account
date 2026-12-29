import type { Location } from '@angular/common';
import type { Router } from '@angular/router';

import { latestAddress } from '../../../../shared/address/address-state';

/** The browser keeps it with the step in the history, also when the page is reloaded. */
const FROM_ACCOUNT_PAGE = 'fromAccountPage';

/** Opens a form over the account page, such as `['new']`. */
export function openPolicyForm(router: Router, accountId: number, path: (string | number)[]): void {
  // With a search that is still on its way to the address, which `preserve` would lose.
  const { queryParams, fragment } = latestAddress(router);
  const accountPage = router.createUrlTree(['/accounts', accountId], {
    queryParams,
    fragment: fragment ?? undefined,
  });
  void router.navigate(['/accounts', accountId, 'policies', ...path], {
    queryParams,
    // Going back would lose that search.
    state: { [FROM_ACCOUNT_PAGE]: router.serializeUrl(accountPage) === router.url },
    scroll: 'manual',
  });
}

/** Whether one step back in the history is the account page as it was. */
export function openedFromAccountPage(location: Location): boolean {
  const state = location.getState() as Record<string, unknown> | null;
  return state?.[FROM_ACCOUNT_PAGE] === true;
}
