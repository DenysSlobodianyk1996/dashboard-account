import jsonServer from 'json-server';

import { updateAccountPremium } from './account-premium';
import type { ApiRecord, Database } from './database';
import { isPolicyNoUnique, queryRecords } from './query';

type RequestHandler = ReturnType<typeof jsonServer.defaults>[number];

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

  const router = jsonServer.router<Database>(database);
  // json-server answers every request to its router with `render`, which its types leave out.
  // After a write, `data` is the written record.
  const render: RequestHandler = (request, response) => {
    const written = response.locals['data'] as Partial<ApiRecord>;
    if (request.method !== 'GET' && request.path.startsWith('/policies')) {
      updateAccountPremium(database, written);
    }
    response.jsonp(written);
  };
  server.use(Object.assign(router, { render }));
  return server;
}

function searchParams(path: string): URLSearchParams {
  return new URL(path, 'http://localhost').searchParams;
}
