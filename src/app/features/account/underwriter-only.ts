import { Component, effect, inject, input, untracked } from '@angular/core';
import { CanActivateFn, Params, Router, RouterOutlet, UrlTree } from '@angular/router';

import { Notifications } from '../../core/notifications/notifications';
import { RoleStore } from '../../core/role/role-store';

/** Sends a Viewer who opens the address to the account page. */
export const underwriterGuard: CanActivateFn = (route) =>
  inject(RoleStore).isUnderwriter() ||
  refuseViewer(inject(Router), inject(Notifications), route.params['id'], route.queryParams);

/** Does the same when the role changes to Viewer while a page inside is open. */
@Component({
  selector: 'app-underwriter-only',
  imports: [RouterOutlet],
  template: `<router-outlet />`,
})
export class UnderwriterOnly {
  /** The account id from the address. */
  readonly id = input.required<string>();

  constructor() {
    const roles = inject(RoleStore);
    const router = inject(Router);
    const notifications = inject(Notifications);

    effect(() => {
      if (roles.isUnderwriter()) return;
      untracked(() => {
        const { queryParams } = router.parseUrl(router.url);
        const accountPage = refuseViewer(router, notifications, this.id(), queryParams);
        // Replaces the address, so that Back does not lead to a page the Viewer cannot open.
        void router.navigateByUrl(accountPage, { replaceUrl: true, scroll: 'manual' });
      });
    });
  }
}

function refuseViewer(
  router: Router,
  notifications: Notifications,
  accountId: string,
  queryParams: Params,
): UrlTree {
  notifications.warning('You have read-only access');
  return router.createUrlTree(['/accounts', accountId], { queryParams });
}
