import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CanMatchFn, NavigationError, RedirectCommand, Router } from '@angular/router';

import { StatePanel } from '../../shared/state-panel/state-panel';
import { Notifications } from '../notifications/notifications';
import { RELOAD_PAGE } from './reload-page';

const PAGE_LOAD_FAILED = Symbol('page load failed');
const CAUSE = 'The app may have been updated, or the connection was lost.';

/**
 * A page can fail to open because a new release replaced its files. Only a reload helps then: it
 * fetches the new release.
 */
export function handleNavigationError({ url, error }: NavigationError): RedirectCommand | void {
  const router = inject(Router);
  if (router.lastSuccessfulNavigation() === null) {
    // Otherwise the router reports the error itself.
    console.error(error);
    // There is no page to stay on. Without a redirect the router would also reset the address.
    return new RedirectCommand(router.parseUrl(url), { info: PAGE_LOAD_FAILED });
  }

  const location = inject(Location);
  const reloadPage = inject(RELOAD_PAGE);
  inject(Notifications).error('The page could not be loaded', {
    detail: CAUSE,
    key: 'page-load-failure',
    action: {
      label: 'Reload',
      run: () => {
        location.go(url);
        reloadPage();
      },
    },
  });
}

/** Lets `PageNotLoaded` take over any address, but only when its own page has just failed. */
export const pageLoadFailed: CanMatchFn = () =>
  inject(Router).currentNavigation()?.extras.info === PAGE_LOAD_FAILED;

@Component({
  selector: 'app-page-not-loaded',
  imports: [StatePanel],
  template: `
    <app-state-panel kind="error" heading="This page could not be loaded" [detail]="cause">
      <button class="button" type="button" (click)="reloadPage()">Reload page</button>
    </app-state-panel>
  `,
})
export class PageNotLoaded {
  protected readonly cause = CAUSE;
  protected readonly reloadPage = inject(RELOAD_PAGE);
}
