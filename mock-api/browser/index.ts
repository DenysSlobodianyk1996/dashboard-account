import { setupWorker } from 'msw/browser';

import seed from '../seed.json';
import { createDemoDatabase } from './demo-database';
import { createHandlers } from './handlers';

export interface InBrowserApi {
  /** Resolves once requests are answered. */
  start(): Promise<void>;
  /** Restores the seed. Data that is already on the page stays until it is loaded again. */
  reset(): void;
}

/** Resolves `apiBaseUrl` and the worker script against the `<base>` address of the page. */
export function createInBrowserApi(apiBaseUrl: string): InBrowserApi {
  const resolve = (path: string) => new URL(path, document.baseURI).href;
  const demo = createDemoDatabase(seed, {
    // Reading `localStorage` itself throws where storage is blocked, so it is read on each call.
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
    removeItem: (key) => localStorage.removeItem(key),
  });
  const worker = setupWorker(...createHandlers(resolve(apiBaseUrl), demo));

  return {
    start: async () => {
      await worker.start({
        serviceWorker: { url: resolve('mockServiceWorker.js') },
        onUnhandledFrame: 'bypass',
        quiet: true,
      });
    },
    reset: () => demo.reset(),
  };
}
