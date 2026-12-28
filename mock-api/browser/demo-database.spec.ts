import { describe, expect, it, vi } from 'vitest';

import type { Database } from '../database';
import { MemoryStorage } from '../testing/memory-storage';
import { startInBrowserApi } from '../testing/targets';
import { createDemoDatabase, type DemoDatabase } from './demo-database';

const seed: Database = { accounts: [{ id: 1, name: 'Acme GmbH' }] };

/** Opens the app once: sends the requests, then closes the page. */
async function visit<T>(demo: DemoDatabase, use: (accountUrl: string) => Promise<T>): Promise<T> {
  const api = await startInBrowserApi(seed, demo);
  try {
    return await use(`${api.baseUrl}/accounts/1`);
  } finally {
    await api.stop();
  }
}

const rename = (demo: DemoDatabase, name: string) =>
  visit(demo, (url) => fetch(url, { method: 'PATCH', body: JSON.stringify({ name }) }));

const readName = (demo: DemoDatabase) =>
  visit(demo, async (url) => ((await (await fetch(url)).json()) as { name: string }).name);

describe('demo data in the browser', () => {
  it('keeps edits after a reload', async () => {
    const storage = new MemoryStorage();
    await rename(createDemoDatabase(seed, storage), 'Edited');

    expect(await readName(createDemoDatabase(seed, storage))).toBe('Edited');
  });

  it('restores the seed, also after a reload', async () => {
    const storage = new MemoryStorage();
    const demo = createDemoDatabase(seed, storage);
    await rename(demo, 'Edited');

    demo.reset();

    expect(await readName(demo)).toBe('Acme GmbH');
    expect(await readName(createDemoDatabase(seed, storage))).toBe('Acme GmbH');
  });

  it('drops edits made to an older seed', async () => {
    const storage = new MemoryStorage();
    await rename(createDemoDatabase(seed, storage), 'Edited');
    const newSeed: Database = { accounts: [{ id: 1, name: 'Acme AG' }] };

    expect(await readName(createDemoDatabase(newSeed, storage))).toBe('Acme AG');
  });

  it('starts from the seed when the stored data is damaged', async () => {
    const storage = new MemoryStorage();
    vi.spyOn(storage, 'getItem').mockReturnValue('{"seed":');

    expect(await readName(createDemoDatabase(seed, storage))).toBe('Acme GmbH');
  });

  it('keeps edits until the page closes when the browser refuses to store them', async () => {
    const refuse = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    const demo = createDemoDatabase(seed, {
      getItem: refuse,
      setItem: refuse,
      removeItem: refuse,
    });
    await rename(demo, 'Edited');

    expect(await readName(demo)).toBe('Edited');
    demo.reset();
    expect(await readName(demo)).toBe('Acme GmbH');
  });
});
