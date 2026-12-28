import type { InBrowserApi } from '../../mock-api/browser';

export interface Environment {
  /** Without a trailing slash. A relative address starts from the `<base>` of the page. */
  apiBaseUrl: string;
  loadInBrowserApi: (() => Promise<InBrowserApiModule>) | null;
}

export interface InBrowserApiModule {
  createInBrowserApi(apiBaseUrl: string): InBrowserApi;
}
