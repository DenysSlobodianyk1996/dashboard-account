import { describe, expect, it } from 'vitest';

import type { Database } from './database';
import { queryRecords } from './query';
import seedJson from './seed.json';

const seed: Database = seedJson;

const total = (collection: string, query: string) =>
  queryRecords(seed[collection], new URLSearchParams(query)).total;

describe('seed', () => {
  it('contains the example of the assignment', () => {
    expect(seed).toMatchObject({
      accounts: expect.arrayContaining([
        expect.objectContaining({
          id: 101,
          name: 'Acme GmbH',
          status: 'Active',
          segment: 'Mid-Market',
          owner: 'Jane Doe',
        }),
      ]),
      policies: expect.arrayContaining([
        expect.objectContaining({
          id: 5001,
          accountId: 101,
          policyNo: 'PL-2025-0001',
          lob: 'Property',
          premium: 12500,
          status: 'Active',
          effective: '2025-09-01',
          expiration: '2026-08-31',
        }),
      ]),
      workQueue: expect.arrayContaining([
        expect.objectContaining({
          id: 1,
          type: 'Submission Review',
          priority: 'High',
          account: 'Acme GmbH',
          due: '2025-09-10',
        }),
      ]),
      news: expect.arrayContaining([
        expect.objectContaining({
          id: 1,
          title: 'Reinsurance rates trend up',
          source: 'MarketWatch',
          publishedAt: '2025-08-31T10:00:00Z',
        }),
      ]),
    });
  });

  it('has the counts drawn in the design', () => {
    expect(total('workQueue', 'assignee=Arthur')).toBe(12);
    expect(total('workQueue', 'status=Pending Review')).toBe(8);
    expect(total('workQueue', 'type=Underwriter Referral')).toBe(3);
    expect(total('accounts', '')).toBe(12);
  });

  it('gives Maritime Logistics Corp its five policies', () => {
    const [{ id }] = queryRecords(
      seed['accounts'],
      new URLSearchParams('name=Maritime Logistics Corp'),
    ).items;

    expect(total('policies', `accountId=${id}`)).toBe(5);
  });

  it('gives each account the total premium of its policies', () => {
    const totals = new Map<unknown, number>();
    for (const { accountId, premium } of seed['policies']) {
      totals.set(accountId, (totals.get(accountId) ?? 0) + (premium as number));
    }

    expect(seed['accounts'].map(({ name, premium }) => [name, premium])).toEqual(
      seed['accounts'].map(({ id, name }) => [name, totals.get(id)]),
    );
  });

  it('draws the target of each portfolio goal in green', () => {
    const drawn = seed['portfolioGoals']
      .filter(({ bar }) => bar)
      .map(({ targetFrom, targetTo, bar }) => {
        const { from, ranges } = bar as { from: number; ranges: { to: number; colour: string }[] };
        const green = ranges.findIndex(({ colour }) => colour === 'green');
        return [targetFrom ?? from, targetTo, ranges[green - 1]?.to ?? from, ranges[green].to];
      });

    expect(drawn).toEqual([
      [0, 55, 0, 55],
      [85, 90, 85, 90],
    ]);
  });

  it('knows the line of business of every policy, account and work item', () => {
    const known = seed['linesOfBusiness'].map(({ name }) => name);
    const used = [...seed['policies'], ...seed['accounts'], ...seed['workQueue']];

    expect(used.filter(({ lob }) => !known.includes(lob))).toEqual([]);
    expect(new Set(known).size).toBe(known.length);
  });

  it('uses every id and policy number once', () => {
    for (const records of Object.values(seed)) {
      expect(new Set(records.map(({ id }) => id)).size).toBe(records.length);
    }
    const numbers = seed['policies'].map((policy) => policy['policyNo']).filter(Boolean);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  // json-server deletes records whose account is missing as soon as anything is deleted.
  it('links records only to accounts that exist', () => {
    const names = new Map(seed['accounts'].map(({ id, name }) => [id, name]));
    const linked = Object.values(seed)
      .flat()
      .filter((record) => 'accountId' in record);

    expect(linked.filter(({ accountId }) => !names.has(accountId as number))).toEqual([]);
    for (const item of seed['workQueue']) {
      expect(names.get(item['accountId'] as number)).toBe(item['account']);
    }
  });
});
