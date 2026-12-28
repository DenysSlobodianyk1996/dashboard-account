import { computed, effect, inject, Signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  convertToParamMap,
  Navigation,
  ParamMap,
  Params,
  Router,
} from '@angular/router';

export interface AddressState<T> {
  /** Changes only when this block's own part of the address does. */
  value: Signal<T>;
  /** Also includes a change that the router is still working on. Not a signal. */
  latest(): T;
  /** Adds a step to the browser history, or with `replace` changes the current one. */
  change(value: T, options?: { replace?: boolean }): void;
  /**
   * Replaces the value whenever `correction` returns a better one. Waits for a running navigation,
   * which a correction would cancel, and does without when that one leaves the page.
   */
  correct(correction: () => T | undefined): void;
}

/**
 * The part of the address that belongs to one block. `write` returns every query parameter of the
 * block, with `null` for those to remove. The rest of the address stays as it is.
 */
export function injectAddressState<T>(
  read: (params: ParamMap) => T,
  write: (value: T) => Params,
): AddressState<T> {
  const router = inject(Router);
  const route = inject(ActivatedRoute);
  const params = toSignal(route.queryParamMap, { requireSync: true });
  const key = (value: T) => JSON.stringify(write(value));

  const state: AddressState<T> = {
    value: computed(() => read(params()), { equal: (a, b) => key(a) === key(b) }),
    latest: () => read(convertToParamMap(latestAddress(router).queryParams)),
    change: (value, { replace = false } = {}) => {
      // Another block may have changed the address a moment ago. This navigation cancels that one,
      // so it has to make both changes.
      const { queryParams, fragment, addsStep } = latestAddress(router);

      void router.navigate([], {
        relativeTo: route,
        queryParams: { ...queryParams, ...write(value) },
        fragment: fragment ?? undefined,
        replaceUrl: replace && !addsStep,
        // The router would otherwise scroll to the top, or to the kept fragment.
        scroll: 'manual',
      });
    },
    correct: (correction) => {
      effect(() => {
        const corrected = correction();
        if (corrected === undefined || router.currentNavigation()) return;
        untracked(() => state.change(corrected, { replace: true }));
      });
    },
  };
  return state;
}

/** The address of this page, with a change that the router is still working on. */
export function latestAddress(router: Router) {
  const pending = pendingOnSamePage(router);
  const { queryParams, fragment } = pending?.extractedUrl ?? router.parseUrl(router.url);
  /** Whether the unfinished change adds a step to the history, which its successor must keep. */
  const addsStep = !!pending && !pending.extras.replaceUrl;
  return { queryParams, fragment, addsStep };
}

export function pathOf(url: string): string {
  return url.split(/[?#]/)[0];
}

/** The unfinished navigation, unless it leaves the page or goes through the browser history. */
function pendingOnSamePage(router: Router): Navigation | null {
  const pending = untracked(router.currentNavigation);
  return pending?.trigger === 'imperative' &&
    pathOf(router.serializeUrl(pending.extractedUrl)) === pathOf(router.url)
    ? pending
    : null;
}
