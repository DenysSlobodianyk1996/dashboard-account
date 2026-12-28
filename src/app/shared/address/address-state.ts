import { computed, inject, Signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Navigation, ParamMap, Params, Router } from '@angular/router';

export interface AddressState<T> {
  /** Changes only when this block's own part of the address does. */
  value: Signal<T>;
  /** Adds a step to the browser history, or with `replace` changes the current one. */
  change(value: T, options?: { replace?: boolean }): void;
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

  return {
    value: computed(() => read(params()), { equal: (a, b) => key(a) === key(b) }),
    change: (value, { replace = false } = {}) => {
      // Another block may have changed the address a moment ago. This navigation cancels that one,
      // so it has to make both changes.
      const pending = pendingOnSamePage(router);
      const { queryParams, fragment } = pending?.extractedUrl ?? router.parseUrl(router.url);
      const pendingAddsStep = !!pending && !pending.extras.replaceUrl;

      void router.navigate([], {
        relativeTo: route,
        queryParams: { ...queryParams, ...write(value) },
        fragment: fragment ?? undefined,
        replaceUrl: replace && !pendingAddsStep,
        // The router would otherwise scroll to the top, or to the kept fragment.
        scroll: 'manual',
      });
    },
  };
}

/** The unfinished navigation, unless it leaves the page or goes through the browser history. */
function pendingOnSamePage(router: Router): Navigation | null {
  const pending = untracked(router.currentNavigation);
  const path = (url: string) => url.split(/[?#]/)[0];
  return pending?.trigger === 'imperative' &&
    path(router.serializeUrl(pending.extractedUrl)) === path(router.url)
    ? pending
    : null;
}
