import { expect, it } from 'vitest';

import type { Database } from './database';
import { startJsonServer } from './testing/targets';

it('leaves the seed unchanged by writes', async () => {
  const seed: Database = { accounts: [{ id: 1, name: 'Acme GmbH' }] };
  const api = await startJsonServer(seed);

  await fetch(`${api.baseUrl}/accounts/1`, { method: 'DELETE' });
  await api.stop();

  expect(seed).toEqual({ accounts: [{ id: 1, name: 'Acme GmbH' }] });
});

it('lets the app read the total from another origin', async () => {
  const api = await startJsonServer({ accounts: [] });

  const { headers } = await fetch(`${api.baseUrl}/accounts`, {
    headers: { Origin: 'http://localhost:4200' },
  });
  await api.stop();

  expect(headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:4200');
  expect(headers.get('Access-Control-Expose-Headers')).toContain('X-Total-Count');
});
