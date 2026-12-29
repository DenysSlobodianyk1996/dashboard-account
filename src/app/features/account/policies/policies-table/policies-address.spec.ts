import { convertToParamMap, Params } from '@angular/router';

import { PoliciesView, readPoliciesView, writePoliciesView } from './policies-address';

const read = (params: Params) => readPoliciesView(convertToParamMap(params));

const everyPolicy: PoliciesView = { search: '', statuses: [], lines: [], group: null };
const everythingSet: PoliciesView = {
  search: 'Marine 17',
  statuses: ['Active', 'Pending'],
  lines: ['marine-cargo', 'd&o-liability'],
  group: 'lineOfBusiness',
};
const addressOfEverything = {
  policySearch: 'Marine 17',
  policyStatus: ['active', 'pending'],
  policyLine: ['marine-cargo', 'd&o-liability'],
  policyGroup: 'line-of-business',
};

describe('Policies table address', () => {
  it('starts with every policy, whatever the address of the Dashboard has', () => {
    expect(read({ q: 'aon', status: 'active', group: 'status' })).toEqual(everyPolicy);
  });

  it('reads and writes everything that can be chosen', () => {
    expect(read(addressOfEverything)).toEqual(everythingSet);
    expect(writePoliciesView(everythingSet)).toEqual(addressOfEverything);
  });

  it('removes default values', () => {
    expect(writePoliciesView(everyPolicy)).toEqual({
      policySearch: null,
      policyStatus: null,
      policyLine: null,
      policyGroup: null,
    });
  });

  it('ignores outer spaces of the search, and an unknown status and grouping', () => {
    expect(
      read({ policySearch: ' 17 ', policyStatus: ['expired', 'pending'], policyGroup: 'broker' }),
    ).toEqual({ ...everyPolicy, search: '17', statuses: ['Pending'] });
  });
});
