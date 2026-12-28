import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';

import type { InBrowserApi } from '../../../../mock-api/browser';
import { environment } from '../../../environments/environment';
import type { InBrowserApiModule } from '../../../environments/environment.model';
import { API_BASE_URL } from './api-base-url';

/** Loads the in-browser API, or is `null` where the app talks to a server. */
export const IN_BROWSER_API_LOADER = new InjectionToken('IN_BROWSER_API_LOADER', {
  factory: () => environment.loadInBrowserApi,
});

/** The usual start takes well under a second, but the first visit also downloads the API. */
const START_TIMEOUT_MS = 5_000;

/** The app's control over the API that runs in the visitor's browser on the live site. */
@Injectable({ providedIn: 'root' })
export class DemoApi {
  readonly #baseUrl = inject(API_BASE_URL);
  readonly #load = inject(IN_BROWSER_API_LOADER);
  readonly #state = signal<'inactive' | 'active' | 'failed'>('inactive');
  #api: InBrowserApi | null = null;

  /** Whether the in-browser API answers requests, and so whether `reset` has an effect. */
  readonly active = computed(() => this.#state() === 'active');

  /** Whether nothing answers requests. A start that only took too long can still end this. */
  readonly failed = computed(() => this.#state() === 'failed');

  /** Settles in a few seconds at most and never rejects, so that the app opens in any case. */
  async start(): Promise<void> {
    if (!this.#load) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('It took too long.')), START_TIMEOUT_MS);
    });
    try {
      await Promise.race([this.#startApi(this.#load), timeout]);
    } catch (error) {
      console.error('The in-browser API could not start.', error);
      this.#state.set('failed');
    } finally {
      clearTimeout(timer);
    }
  }

  /** Not cancelled by the timeout: a worker that activates late makes the API work after all. */
  async #startApi(load: () => Promise<InBrowserApiModule>): Promise<void> {
    const { createInBrowserApi } = await load();
    const api = createInBrowserApi(this.#baseUrl);
    await api.start();
    this.#api = api;
    this.#state.set('active');
  }

  /** Restores the seed. Reload the page afterwards to show the restored data. */
  reset(): void {
    this.#api?.reset();
  }
}
