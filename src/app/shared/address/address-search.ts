import { DestroyRef, inject, Signal, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  ParamMap,
  Params,
  Router,
} from '@angular/router';

import { AddressState, injectAddressState, pathOf } from './address-state';

/** How long the typing has to stop before the address changes. */
const TYPING_PAUSE_MS = 300;

interface AddressSearchOptions {
  read: (params: ParamMap) => string;
  /** Returns every query parameter that a new search changes, with `null` for those to remove. */
  write: (search: string) => Params;
  /** Whether typing changes the address of the page with this path. */
  isSearchedOn: (path: string) => boolean;
}

/**
 * The text of a search field that is kept in the address. The address, and with it the table,
 * follows when typing pauses. Has to be created where `inject` works.
 */
export class AddressSearch {
  protected readonly router = inject(Router);
  protected readonly address: AddressState<string>;
  protected readonly typed: WritableSignal<string>;

  /** What the search field shows. Changes on every keystroke. */
  readonly text: Signal<string>;

  /** Whether the text is newer than the address. */
  private isNewer = false;
  /** Whether the current step in the history is this search, which more typing then changes. */
  protected hasStep = false;
  private timer?: ReturnType<typeof setTimeout>;
  /** The page that the text belongs to. */
  private path?: string;

  constructor(private readonly options: AddressSearchOptions) {
    this.address = injectAddressState(options.read, options.write);
    this.typed = signal(this.address.value());
    this.text = this.typed.asReadonly();
    // Created after the navigation to its page, it would otherwise not notice the next one.
    if (this.router.navigated) this.path = pathOf(this.router.url);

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

  private searchAfterPause(): void {
    clearTimeout(this.timer);
    // Anywhere else typing must not leave the page, which may hold unsaved changes.
    if (this.isHere()) this.timer = setTimeout(() => this.search(), TYPING_PAUSE_MS);
  }

  private search(): void {
    if (!this.isNewer || !this.isHere() || this.isLeaving()) return;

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

  protected stopWaiting(): void {
    clearTimeout(this.timer);
    this.isNewer = false;
  }

  protected isHere(): boolean {
    return this.options.isSearchedOn(pathOf(this.router.url));
  }

  /** Whether a link or the browser history is about to replace what is on the page. */
  private isLeaving(): boolean {
    const navigation = this.router.currentNavigation();
    return (
      !!navigation &&
      (navigation.trigger !== 'imperative' ||
        pathOf(this.router.serializeUrl(navigation.extractedUrl)) !== pathOf(this.router.url))
    );
  }
}
