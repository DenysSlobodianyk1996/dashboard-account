import type { Environment } from './environment.model';

/** Uses the server started by `npm run start:api`. */
export const environment: Environment = {
  apiBaseUrl: 'http://localhost:3001',
  loadInBrowserApi: null,
};
