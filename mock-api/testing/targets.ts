import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { setupServer } from 'msw/node';

import { createDemoDatabase, type DemoDatabase } from '../browser/demo-database';
import { createHandlers } from '../browser/handlers';
import type { Database } from '../database';
import { createApiServer } from '../server';
import { MemoryStorage } from './memory-storage';

export interface RunningApi {
  baseUrl: string;
  stop(): Promise<void>;
}

export async function startJsonServer(seed: Database): Promise<RunningApi> {
  const server = createApiServer(seed, { logger: false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    stop: async () => {
      server.closeAllConnections();
      server.close();
      await once(server, 'close');
    },
  };
}

/** The handlers of the live site. Only the Service Worker around them is replaced. */
export async function startInBrowserApi(
  seed: Database,
  demo: DemoDatabase = createDemoDatabase(seed, new MemoryStorage()),
): Promise<RunningApi> {
  const baseUrl = 'https://example.test/dashboard-account/api';
  const server = setupServer(...createHandlers(baseUrl, demo));
  server.listen({ onUnhandledFrame: 'error' });
  return { baseUrl, stop: async () => server.close() };
}

export const targets = [
  { name: 'json-server', start: startJsonServer },
  { name: 'in-browser API', start: (seed: Database) => startInBrowserApi(seed) },
];
