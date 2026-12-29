import { cargo, liability, property, umbrella, workersComp } from '../../testing/policies';
import { findPolicies, groupPolicies, linesOf } from './find-policies';

const all = [cargo, liability, workersComp, property, umbrella];
const everything = { search: '', statuses: [], lines: [] };

describe('linesOf', () => {
  it('has each line of business of the policies once, by name', () => {
    expect(linesOf([umbrella, cargo, { ...cargo, id: 1 }, property])).toEqual([
      'Marine Cargo',
      'Property',
      'Umbrella',
    ]);
  });
});

describe('findPolicies', () => {
  it.each([
    ['', all],
    ['LIAB', [liability]],
    ['9182', [workersComp]],
    ['pend', [workersComp, property]],
    ['number', []],
    ['625', []],
  ])('finds "%s" in the line of business, number and status', (search, found) => {
    expect(findPolicies(all, { ...everything, search })).toEqual(found);
  });

  it('accepts any value of a filter, but needs a match in both filters and the search', () => {
    const lines = ['Marine Cargo', 'Property'];

    expect(findPolicies(all, { ...everything, statuses: ['Pending', 'Active'] })).toEqual(all);
    expect(findPolicies(all, { ...everything, lines })).toEqual([cargo, property]);
    expect(findPolicies(all, { ...everything, lines, statuses: ['Pending'] })).toEqual([property]);
    expect(findPolicies(all, { lines, statuses: ['Pending'], search: 'marine' })).toEqual([]);
  });
});

describe('groupPolicies', () => {
  it('sorts the groups by name, and keeps the order of the policies inside', () => {
    expect(groupPolicies([property, umbrella, cargo], 'status')).toEqual([
      { name: 'Active', policies: [umbrella, cargo] },
      { name: 'Pending', policies: [property] },
    ]);
    expect(groupPolicies([umbrella, cargo], 'lineOfBusiness')).toEqual([
      { name: 'Marine Cargo', policies: [cargo] },
      { name: 'Umbrella', policies: [umbrella] },
    ]);
  });
});
