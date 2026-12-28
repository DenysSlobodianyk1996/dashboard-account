import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  ParamMap,
  Params,
  Router,
} from '@angular/router';

import { injectAddressState, latestAddress, pathOf } from '../../shared/address/address-state';

const DASHBOARD = '/dashboard';
/** How long the typing has to stop before the address changes. */
const TYPING_PAUSE_MS = 300;

/** A changed search starts at the first page of My Accounts. */
const writeSearch = (search: string): Params => ({ q: search || null, page: null });

/**
 * The search for accounts that the header and My Accounts share. Both show `text`, which changes on
 * every keystroke. On the Dashboard the address, and with it the table, follows when typing pauses.
 */
@Injectable({ providedIn: 'root' })
export class AccountSearch {
  private readonly router = inject(Router);
  private readonly address = injectAddressState(
    (params: ParamMap) => params.get('q')?.trim() ?? '',
    writeSearch,
  );
  private readonly typed = signal(this.address.value());

  readonly text = this.typed.asReadonly();

  /** Whether the text is newer than the address. */
  private isNewer = false;
  /** Whether the current step in the history is this search, which more typing then changes. */
  private hasStep = false;
  private timer?: ReturnType<typeof setTimeout>;
  private path?: string;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) this.followAddress();
      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        // The navigation may have been the reason to wait.
        if (this.isNewer) this.searchAfterPause();
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  type(text: string): void {
    this.typed.set(text);
    this.isNewer = true;
    this.searchAfterPause();
  }

  /** Searches without waiting for a pause. More typing is a new step in the history. */
  finish(): void {
    this.search();
    this.hasStep = false;
  }

  /** Searches from any page, and moves to My Accounts. */
  openMyAccounts(): void {
    const text = this.typed().trim();
    const { queryParams, addsStep } = latestAddress(this.router);
    const isSearched = this.address.latest() === text;
    const onDashboard = this.isOnDashboard();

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

  private searchAfterPause(): void {
    clearTimeout(this.timer);
    // Anywhere else typing must not leave the page, which may hold unsaved changes.
    if (this.isOnDashboard()) this.timer = setTimeout(() => this.search(), TYPING_PAUSE_MS);
  }

  private search(): void {
    if (!this.isNewer || !this.isOnDashboard() || this.isLeaving()) return;

    this.stopWaiting();
    const text = this.typed().trim();
    if (text === this.address.latest()) return;
    this.address.change(text, { replace: this.hasStep });
    this.hasStep = true;
  }

  private followAddress(): void {
    const throughHistory = this.router.currentNavigation()?.trigger !== 'imperative';
    const path = pathOf(this.router.url);
    const samePage = this.path === undefined || this.path === path;
    this.path = path;

    if (throughHistory) this.hasStep = false;
    // An address that arrives late must not overwrite newer typing.
    if (this.isNewer && samePage && !throughHistory) return;

    this.stopWaiting();
    const search = this.address.value();
    // Leaves outer spaces alone, which may be the start of the next word.
    if (this.typed().trim() !== search) this.typed.set(search);
  }

  private stopWaiting(): void {
    clearTimeout(this.timer);
    this.isNewer = false;
  }

  private isOnDashboard(): boolean {
    return pathOf(this.router.url) === DASHBOARD;
  }

  /** Whether a link or the browser history is about to replace what is on the page. */
  private isLeaving(): boolean {
    const navigation = this.router.currentNavigation();
    return (
      !!navigation &&
      (navigation.trigger !== 'imperative' ||
        pathOf(this.router.serializeUrl(navigation.extractedUrl)) !== DASHBOARD)
    );
  }
}
