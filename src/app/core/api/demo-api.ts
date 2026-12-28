import { inject, Injectable, InjectionToken, signal } from '@angular/core';

import type { InBrowserApi } from '../../../../mock-api/browser';
import { environment } from '../../../environments/environment';
import { API_BASE_URL } from './api-base-url';

/** Loads the in-browser API, or is `null` where the app talks to a server. */
export const IN_BROWSER_API_LOADER = new InjectionToken('IN_BROWSER_API_LOADER', {
  factory: () => environment.loadInBrowserApi,
});

/** The app's control over the API that runs in the visitor's browser on the live site. */
@Injectable({ providedIn: 'root' })
export class DemoApi {
  readonly #baseUrl = inject(API_BASE_URL);
  readonly #load = inject(IN_BROWSER_API_LOADER);
  readonly #active = signal(false);
  #api: InBrowserApi | null = null;

  /** Whether the in-browser API answers requests, and so whether `reset` has an effect. */
  readonly active = this.#active.asReadonly();

  /** Never rejects: without the API the app still opens and shows its failed requests. */
  async start(): Promise<void> {
    if (!this.#load) {
      return;
    }
    try {
      const { createInBrowserApi } = await this.#load();
      const api = createInBrowserApi(this.#baseUrl);
      await api.start();
      this.#api = api;
      this.#active.set(true);
    } catch (error) {
      console.error('The in-browser API could not start.', error);
    }
  }

  /** Restores the seed. Reload the page afterwards to show the restored data. */
  reset(): void {
    this.#api?.reset();
  }
}
