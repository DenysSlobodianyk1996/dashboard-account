import { cargo, liability, workersComp } from '../../testing/policies';
import { exposureOf } from './exposure';

const property = { ...cargo, id: 5005, lob: 'Property', premium: 64_830 };
const umbrella = { ...cargo, id: 5006, lob: 'Umbrella', premium: 275_000 };

describe('exposureOf', () => {
  it('gives each line of business its share of the total premium, largest first', () => {
    expect(exposureOf([cargo, liability, workersComp, property, umbrella])).toEqual([
      { lob: 'Marine Cargo', percent: 51.4 },
      { lob: 'Umbrella', percent: 22.6 },
      { lob: 'General Liability', percent: 14.4 },
      { lob: 'Workers Comp', percent: 6.2 },
      { lob: 'Property', percent: 5.3 },
    ]);
  });

  it('adds up the policies of the same line', () => {
    const second = { ...liability, id: 5017, premium: 325_000 };

    expect(exposureOf([liability, { ...cargo, premium: 500_000 }, second])).toEqual([
      { lob: 'General Liability', percent: 50 },
      { lob: 'Marine Cargo', percent: 50 },
    ]);
  });

  it('has no shares without a premium', () => {
    expect(exposureOf([])).toEqual([]);
    expect(exposureOf([{ ...cargo, premium: 0 }])).toEqual([{ lob: 'Marine Cargo', percent: 0 }]);
  });
});
