import jsonServer from 'json-server';

import type { Database } from './database';
import { isPolicyNoUnique, queryRecords } from './query';

export interface ApiServerOptions {
  /** Prints each request. */
  logger: boolean;
}

/** Serves a copy of the seed from memory, so writes never reach the seed itself. */
export function createApiServer(seed: Database, { logger }: ApiServerOptions) {
  const database = structuredClone(seed);
  const server = jsonServer.create();
  server.use(jsonServer.defaults({ logger }));

  // These come before json-server's router: its list queries follow other rules, and it
  // would take "check-unique" for a policy id.
  server.get('/policies/check-unique', (request, response) => {
    const policyNo = searchParams(request.url).get('policyNo') ?? '';
    response.json({ unique: isPolicyNoUnique(database['policies'], policyNo) });
  });
  for (const name of Object.keys(database)) {
    server.get(`/${name}`, (request, response) => {
      const { items, total } = queryRecords(database[name], searchParams(request.url));
      response.setHeader('X-Total-Count', total);
      response.setHeader('Access-Control-Expose-Headers', 'X-Total-Count');
      response.json(items);
    });
  }

  server.use(jsonServer.router(database));
  return server;
}

function searchParams(path: string): URLSearchParams {
  return new URL(path, 'http://localhost').searchParams;
}
