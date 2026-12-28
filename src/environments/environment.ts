import type { Environment } from './environment.model';

/** The live site has no server, so the API runs in the browser. */
export const environment: Environment = {
  apiBaseUrl: 'api',
  // The import stays in this file: development builds replace it, and so leave the API out.
  loadInBrowserApi: () => import('../../mock-api/browser'),
};
