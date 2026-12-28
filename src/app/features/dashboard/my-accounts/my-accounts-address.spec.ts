import { convertToParamMap, Params } from '@angular/router';

import { readMyAccountsView, writeMyAccountsView } from './my-accounts-address';

const read = (params: Params) => readMyAccountsView(convertToParamMap(params));

describe('My Accounts address', () => {
  it('starts with the first page, whatever the page of the Work Queue is', () => {
    expect(read({ queuePage: '2' })).toEqual({ page: 1 });
  });

  it('reads the page, and ignores one that is not a page number', () => {
    expect(read({ page: '3' })).toEqual({ page: 3 });
    expect(read({ page: 'last' })).toEqual({ page: 1 });
  });

  it('writes the page, and removes the first one', () => {
    expect(writeMyAccountsView({ page: 3 })).toEqual({ page: 3 });
    expect(writeMyAccountsView({ page: 1 })).toEqual({ page: null });
  });
});
