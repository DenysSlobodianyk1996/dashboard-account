import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';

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
      void router.navigate([], {
        relativeTo: route,
        queryParams: write(value),
        queryParamsHandling: 'merge',
        preserveFragment: true,
        replaceUrl: replace,
        // The router would otherwise scroll to the top, or to the kept fragment.
        scroll: 'manual',
      });
    },
  };
}
