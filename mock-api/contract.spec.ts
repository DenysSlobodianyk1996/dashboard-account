import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApiRecord, Database } from './database';
import { targets, type RunningApi } from './testing/targets';

const seed: Database = {
  accounts: [
    { id: 1, name: 'Borealis Shipping', broker: 'Aon Risk', premium: 900, status: 'Active' },
    { id: 2, name: 'acme GmbH', broker: 'Marsh McLennan', premium: 12500, status: 'Active' },
    { id: 3, name: 'Cobalt Energy', broker: 'Aon Risk', premium: 1000, status: 'Under Review' },
    {
      id: 4,
      name: 'Delta Foods',
      broker: 'Willis Towers',
      premium: 1000,
      ratedPremium: 1100,
      status: 'Declined',
    },
  ],
  policies: [
    { id: 11, accountId: 2, policyNo: 'PL-2025-0001', lossRatio: 22 },
    { id: 12, accountId: 2, policyNo: null, lossRatio: null },
    { id: 13, accountId: 3, policyNo: '4631092', lossRatio: 9 },
  ],
  linesOfBusiness: [
    { id: 1, name: 'Marine Cargo' },
    { id: 2, name: 'Property' },
  ],
  messages: [
    { id: 41, accountId: 2, subject: 'Second', sentAt: '2025-04-05T09:45:00Z' },
    { id: 42, accountId: 3, subject: 'Of another account', sentAt: '2025-08-29T08:30:00Z' },
    { id: 43, accountId: 2, subject: 'Oldest', sentAt: '2025-02-28T11:15:00Z' },
    { id: 44, accountId: 2, subject: 'Newest', sentAt: '2025-04-05T14:20:00Z' },
  ],
  news: [
    { id: 1, title: 'Second', publishedAt: '2025-09-02T13:30:00Z' },
    { id: 2, title: 'Oldest', publishedAt: '2025-08-31T10:00:00Z' },
    { id: 3, title: 'Newest', publishedAt: '2025-09-03T09:00:00Z' },
    { id: 4, title: 'Third', publishedAt: '2025-09-02T08:15:00Z' },
  ],
  recommendations: [
    { id: 31, accountId: 2, title: 'Offer a discount', applied: false },
    { id: 32, accountId: 3, title: 'Offer risk control', applied: false },
    { id: 33, accountId: 2, title: 'Add a line', applied: true },
  ],
  workQueue: [
    { id: 21, assignee: 'Arthur', type: 'Email', status: 'New' },
    { id: 22, assignee: 'Jane Doe', type: 'Underwriter Referral', status: 'Pending Review' },
    { id: 23, assignee: 'Arthur', type: 'Email', status: 'Pending Review' },
    { id: 24, assignee: 'Arthur', type: 'Underwriter Referral', status: 'Completed' },
  ],
};

describe.each(targets)('$name', ({ start }) => {
  let api: RunningApi;

  beforeEach(async () => {
    api = await start(seed);
  });

  afterEach(() => api.stop());

  const send = (path: string, method = 'GET', body?: unknown) =>
    fetch(`${api.baseUrl}${path}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

  const list = async (path: string) => {
    const response = await send(path);
    const records = (await response.json()) as ApiRecord[];
    return {
      status: response.status,
      total: response.headers.get('X-Total-Count'),
      ids: records.map(({ id }) => id),
    };
  };

  describe('lists', () => {
    it('returns every record in seed order, with the total', async () => {
      expect(await list('/accounts')).toEqual({ status: 200, total: '4', ids: [1, 2, 3, 4] });
    });

    it('keeps the records whose field equals the filter', async () => {
      expect(await list('/policies?accountId=2')).toMatchObject({ total: '2', ids: [11, 12] });
    });

    it('needs every filtered field to match', async () => {
      expect((await list('/accounts?broker=Aon%20Risk&status=Active')).ids).toEqual([1]);
    });

    it('accepts any of the values given for one field', async () => {
      expect((await list('/accounts?status=Active&status=Declined')).ids).toEqual([1, 2, 4]);
    });

    it('matches nothing when no record has the filtered field', async () => {
      expect(await list('/accounts?colour=red')).toEqual({ status: 200, total: '0', ids: [] });
    });

    it('searches the text of every field, whatever the letter case', async () => {
      expect((await list('/accounts?q=ACME')).ids).toEqual([2]);
      expect((await list('/accounts?q=aon')).ids).toEqual([1, 3]);
    });

    it('searches only the named fields', async () => {
      expect((await list('/accounts?q=m&_searchIn=broker')).ids).toEqual([2]);
      expect((await list('/accounts?q=aon&_searchIn=name,status')).ids).toEqual([]);
      expect((await list('/accounts?q=ACTIVE&_searchIn=name,status')).ids).toEqual([1, 2]);
    });

    it('treats search text literally', async () => {
      expect((await list('/accounts?q=.*')).ids).toEqual([]);
    });

    it('returns everything for a blank search', async () => {
      expect((await list('/accounts?q=%20')).total).toBe('4');
    });

    it('sorts text by letter, whatever the letter case', async () => {
      expect((await list('/accounts?_sort=name')).ids).toEqual([2, 1, 3, 4]);
      expect((await list('/accounts?_sort=name&_order=desc')).ids).toEqual([4, 3, 1, 2]);
    });

    it('sorts numbers by size', async () => {
      expect((await list('/accounts?_sort=premium&_order=asc')).ids).toEqual([1, 3, 4, 2]);
    });

    it('sorts by a second field where the first is equal', async () => {
      const { ids } = await list('/accounts?_sort=premium,name&_order=asc,desc');

      expect(ids).toEqual([1, 4, 3, 2]);
    });

    it('puts records without a value last in both directions', async () => {
      expect((await list('/policies?_sort=lossRatio')).ids).toEqual([13, 11, 12]);
      expect((await list('/policies?_sort=lossRatio&_order=desc')).ids).toEqual([11, 13, 12]);
    });

    it('returns one page and the total of all pages', async () => {
      expect(await list('/accounts?_page=2&_limit=3')).toMatchObject({ total: '4', ids: [4] });
    });

    it('returns the first page when only a limit is given', async () => {
      expect(await list('/accounts?_limit=2')).toMatchObject({ total: '4', ids: [1, 2] });
    });

    it('returns an empty page after the last one', async () => {
      expect(await list('/accounts?_page=9&_limit=3')).toMatchObject({ total: '4', ids: [] });
    });

    it('filters, searches and sorts before paging', async () => {
      const query = 'q=risk&status=Active&status=Under%20Review&_sort=name&_order=desc';

      expect(await list(`/accounts?${query}&_page=1&_limit=1`)).toMatchObject({
        total: '2',
        ids: [3],
      });
    });

    it('answers a request of My Accounts with every control in use', async () => {
      const query =
        'q=risk&_searchIn=name,broker&status=Active&status=Under%20Review&_sort=premium&_order=desc';

      expect(await list(`/accounts?${query}&_page=1&_limit=4`)).toEqual({
        status: 200,
        total: '2',
        ids: [3, 1],
      });
    });

    it('keeps a group together across pages, sorted inside or in seed order', async () => {
      const grouped = '_sort=broker&_order=asc&_limit=2';
      expect((await list(`/accounts?${grouped}&_page=1`)).ids).toEqual([1, 3]);
      expect((await list(`/accounts?${grouped}&_page=2`)).ids).toEqual([2, 4]);

      const sorted = '_sort=status,premium&_order=asc,desc&_limit=3';
      expect((await list(`/accounts?${sorted}&_page=1`)).ids).toEqual([2, 1, 4]);
    });

    it('counts one group of a search with filters', async () => {
      const query = 'q=risk&_searchIn=name,broker&status=Active&broker=Aon%20Risk';

      expect(await list(`/accounts?${query}&_page=1&_limit=1`)).toMatchObject({
        total: '1',
        ids: [1],
      });
    });

    it('returns the three newest news items, newest first', async () => {
      expect(await list('/news?_sort=publishedAt&_order=desc&_limit=3')).toEqual({
        status: 200,
        total: '4',
        ids: [3, 1, 4],
      });
    });

    it.each([
      ['assignee=Arthur', 2, { total: '3', ids: [24] }],
      ['status=Pending%20Review', 1, { total: '2', ids: [23] }],
      ['type=Underwriter%20Referral', 1, { total: '2', ids: [24] }],
    ])('returns the second page of the work items with %s', async (filter, size, expected) => {
      expect(await list(`/workQueue?${filter}&_page=2&_limit=${size}`)).toEqual({
        status: 200,
        ...expected,
      });
    });

    it.each([
      ['policies', 2, [11, 12]],
      ['recommendations', 2, [31, 33]],
      ['policies', 1, []],
      ['recommendations', 1, []],
    ])('returns only the %s of account %i', async (collection, accountId, ids) => {
      expect(await list(`/${collection}?accountId=${accountId}`)).toEqual({
        status: 200,
        total: String(ids.length),
        ids,
      });
    });

    it.each([
      [2, [44, 41, 43]],
      [1, []],
    ])('returns the messages of account %i, newest first', async (accountId, ids) => {
      expect(await list(`/messages?accountId=${accountId}&_sort=sentAt&_order=desc`)).toEqual({
        status: 200,
        total: String(ids.length),
        ids,
      });
    });

    it('returns the lines of business', async () => {
      const response = await send('/linesOfBusiness');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(seed['linesOfBusiness']);
    });

    it('answers 404 for an unknown collection', async () => {
      expect((await send('/invoices')).status).toBe(404);
    });
  });

  describe('single records', () => {
    it('returns the record', async () => {
      const response = await send('/accounts/3');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(seed['accounts'][2]);
    });

    it.each(['GET', 'PUT', 'PATCH', 'DELETE'])(
      'answers %s of an unknown id with 404',
      async (method) => {
        const body = method === 'PUT' || method === 'PATCH' ? { name: 'Nobody' } : undefined;
        const response = await send('/accounts/999', method, body);

        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({});
      },
    );
  });

  describe('writes', () => {
    it('creates a record with the next id', async () => {
      const response = await send('/policies', 'POST', { accountId: 3, policyNo: 'PL-1' });

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ id: 14, accountId: 3, policyNo: 'PL-1' });
      expect(await list('/policies?accountId=3')).toMatchObject({ total: '2', ids: [13, 14] });
    });

    it('adds a policy with everything the form sends', async () => {
      const policy = {
        accountId: 3,
        policyNo: null,
        lob: 'Property',
        premium: 64830,
        status: 'Pending',
        effective: null,
        expiration: null,
        expiringTechnicalPremium: null,
        expiringPremium: null,
        renewalToTechnicalPremium: null,
        renewalTechnicalPremium: null,
        lossRatio: null,
      };

      const response = await send('/policies', 'POST', policy);

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ ...policy, id: 14 });
      const reloaded = await send('/policies?accountId=3');
      expect(await reloaded.json()).toEqual([seed['policies'][2], { ...policy, id: 14 }]);
    });

    it('refuses to create a second record with the same id', async () => {
      const silenced = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      expect((await send('/policies', 'POST', { id: 11 })).status).toBe(500);
      expect((await list('/policies')).total).toBe('3');
      silenced.mockRestore();
    });

    it('changes only the given fields with PATCH', async () => {
      const response = await send('/policies/11', 'PATCH', { id: 77, lossRatio: 30 });
      const changed = { id: 11, accountId: 2, policyNo: 'PL-2025-0001', lossRatio: 30 };

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(changed);
      expect(await (await send('/policies/11')).json()).toEqual(changed);
    });

    it('changes a policy with everything the form sends, and keeps its other fields', async () => {
      const fields = {
        policyNo: 'PL-7',
        lob: 'Property',
        premium: 64830,
        status: 'Active',
        effective: '2026-09-01',
        expiration: '2027-09-01',
      };

      const response = await send('/policies/12', 'PATCH', fields);
      const changed = { id: 12, accountId: 2, lossRatio: null, ...fields };

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(changed);
      const reloaded = await send('/policies?accountId=2');
      expect(await reloaded.json()).toEqual([seed['policies'][0], changed]);
    });

    it('applies a recommendation and keeps it applied', async () => {
      const response = await send('/recommendations/31', 'PATCH', { applied: true });
      const applied = { id: 31, accountId: 2, title: 'Offer a discount', applied: true };

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(applied);
      const reloaded = await send('/recommendations?accountId=2');
      expect(await reloaded.json()).toEqual([applied, seed['recommendations'][2]]);
    });

    it('adds a reply with its status to a message, and keeps the other fields', async () => {
      const answered = {
        status: 'Responded',
        replies: [{ author: 'Arthur', sentAt: '2025-04-06T10:00:00.000Z', body: 'Yes.\nThanks!' }],
      };

      const response = await send('/messages/44', 'PATCH', answered);
      const changed = { ...seed['messages'][3], ...answered };

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(changed);
      const reloaded = await send('/messages?accountId=2&_sort=sentAt&_order=desc');
      expect(await reloaded.json()).toEqual([changed, seed['messages'][0], seed['messages'][2]]);
    });

    it('replaces every field but the id with PUT', async () => {
      const response = await send('/policies/11', 'PUT', { id: 77, policyNo: 'PL-2' });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ id: 11, policyNo: 'PL-2' });
      expect(await (await send('/policies/11')).json()).toEqual({ id: 11, policyNo: 'PL-2' });
    });

    it('deletes a record together with the records that belong to it', async () => {
      const response = await send('/accounts/2', 'DELETE');

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({});
      expect((await list('/accounts')).ids).toEqual([1, 3, 4]);
      expect((await list('/policies')).ids).toEqual([13]);
    });

    it('answers 404 when creating in an unknown collection', async () => {
      expect((await send('/invoices', 'POST', { total: 1 })).status).toBe(404);
    });
  });

  describe('account premium', () => {
    const accounts = async () => (await (await send('/accounts')).json()) as ApiRecord[];
    const withPremium = (premium: number) =>
      seed['accounts'].map((account) => (account.id === 4 ? { ...account, premium } : account));

    /** Account 4 has no policies in the seed. The new ones get the ids 14 and 15. */
    const addPolicies = async () => {
      await send('/policies', 'POST', { accountId: 4, premium: 400, status: 'Active' });
      await send('/policies', 'POST', { accountId: 4, premium: 250, status: 'Pending' });
    };

    it('is the total of the policies after one is added, and nothing else changes', async () => {
      await addPolicies();

      expect(await accounts()).toEqual(withPremium(650));
    });

    it.each([
      ['PATCH', { premium: 900 }],
      ['PUT', { accountId: 4, premium: 900, status: 'Active' }],
    ])('follows a premium changed with %s', async (method, body) => {
      await addPolicies();

      await send('/policies/14', method, body);

      expect(await accounts()).toEqual(withPremium(1150));
    });

    it('stays the same when another field of a policy changes', async () => {
      await addPolicies();

      await send('/policies/14', 'PATCH', { status: 'Pending', policyNo: 'PL-3' });

      expect(await accounts()).toEqual(withPremium(650));
    });

    it('counts a policy without a premium as nothing', async () => {
      await addPolicies();

      await send('/policies/14', 'PATCH', { premium: null });

      expect(await accounts()).toEqual(withPremium(250));
    });

    it('does not change when a policy is only read', async () => {
      await send('/policies/11');

      expect(await accounts()).toEqual(seed['accounts']);
    });
  });

  describe('policy number check', () => {
    const isUnique = async (policyNo: string) => {
      const response = await send(`/policies/check-unique?policyNo=${policyNo}`);
      expect(response.status).toBe(200);
      return response.json();
    };

    it('tells whether another policy has the number', async () => {
      expect(await isUnique('PL-2025-0001')).toEqual({ unique: false });
      expect(await isUnique('PL-2025-0002')).toEqual({ unique: true });
    });

    it('ignores letter case and outer spaces', async () => {
      expect(await isUnique('%20pl-2025-0001%20')).toEqual({ unique: false });
    });

    it('sees policies added since the start', async () => {
      await send('/policies', 'POST', { policyNo: 'PL-2025-0002' });

      expect(await isUnique('PL-2025-0002')).toEqual({ unique: false });
    });
  });
});
