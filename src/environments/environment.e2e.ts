import { environment as development } from './environment.development';
import type { Environment } from './environment.model';

/** Uses the server started by `npm run e2e`, which leaves the port of `start:api` free. */
export const environment: Environment = {
  ...development,
  apiBaseUrl: 'http://localhost:3101',
};
