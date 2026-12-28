import { convertToParamMap, Params } from '@angular/router';

import { MyAccountsView, readMyAccountsView, writeMyAccountsView } from './my-accounts-address';

const read = (params: Params) => readMyAccountsView(convertToParamMap(params));

const everyAccount: MyAccountsView = {
  page: 1,
  search: '',
  statuses: [],
  appetites: [],
  sort: null,
  group: null,
};
const everythingSet: MyAccountsView = {
  page: 3,
  search: 'Aon Risk',
  statuses: ['Under Review'],
  appetites: ['High', 'Cautious'],
  sort: { field: 'lossRatio', order: 'desc' },
  group: 'lineOfBusiness',
};
const addressOfEverything = {
  page: 3,
  q: 'Aon Risk',
  status: ['under-review'],
  appetite: ['high', 'cautious'],
  sort: 'loss-ratio',
  order: 'desc',
  group: 'line-of-business',
};

describe('My Accounts address', () => {
  it('starts with the first page of every account, whatever the Work Queue shows', () => {
    expect(read({ queue: 'referrals', queuePage: '2' })).toEqual(everyAccount);
  });

  it('reads and writes everything that can be chosen', () => {
    expect(read({ ...addressOfEverything, page: '3' })).toEqual(everythingSet);
    expect(writeMyAccountsView(everythingSet)).toEqual(addressOfEverything);
  });

  it('removes default values', () => {
    expect(writeMyAccountsView(everyAccount)).toEqual({
      page: null,
      q: null,
      status: null,
      appetite: null,
      sort: null,
      order: null,
      group: null,
    });
  });

  it('leaves the ascending order out', () => {
    const view: MyAccountsView = { ...everyAccount, sort: { field: 'renewalDate', order: 'asc' } };

    expect(writeMyAccountsView(view)).toMatchObject({ sort: 'renewal-date', order: null });
    expect(read({ sort: 'renewal-date' })).toEqual(view);
  });

  it('ignores a page that is not a page number', () => {
    expect(read({ page: 'last' }).page).toBe(1);
  });

  it('ignores outer spaces of the search', () => {
    expect(read({ q: ' Aon ' }).search).toBe('Aon');
  });

  it('ignores unknown and repeated filters, and keeps the known ones in one order', () => {
    expect(
      read({ status: ['declined', 'under-review', 'active', 'active'], appetite: 'low' }),
    ).toEqual({ ...everyAccount, statuses: ['Active', 'Under Review'] });
  });

  it('ignores an unknown sort with its order, and an unknown order', () => {
    expect(read({ sort: 'broker', order: 'desc' }).sort).toBeNull();
    expect(read({ order: 'desc' }).sort).toBeNull();
    expect(read({ sort: 'premium', order: 'up' }).sort).toEqual({ field: 'premium', order: 'asc' });
  });

  it.each([
    ['status', 'status'],
    ['broker', 'broker'],
    ['line-of-business', 'lineOfBusiness'],
    ['premium', null],
  ])('reads the grouping "%s"', (inAddress, group) => {
    expect(read({ group: inAddress }).group).toBe(group);
  });
});
