import { cargo, liability, property, umbrella, workersComp } from '../../testing/policies';
import { rateChange, totalsOf } from './policy-figures';

describe('rateChange', () => {
  it.each([
    [605_000, 625_000, 3.3],
    [165_000, 175_000, 6.1],
    [250_000, 275_000, 10],
    [200_000, 150_000, -25],
    [100_000, 100_000, 0],
  ])('from %d to %d is %d percent', (expiringPremium, premium, percent) => {
    expect(rateChange({ expiringPremium, premium })).toBe(percent);
  });

  it.each([0, null])('does not exist with an expiring premium of %s', (expiringPremium) => {
    expect(rateChange({ expiringPremium, premium: 75_000 })).toBeNull();
  });
});

describe('totalsOf', () => {
  it('adds up the premiums, and compares only the policies with an expiring premium', () => {
    expect(totalsOf([cargo, liability, workersComp, property, umbrella])).toEqual({
      count: 5,
      expiringTechnicalPremium: 992_500,
      expiringPremium: 1_020_000,
      renewalToTechnicalPremium: 1_121_000,
      renewalTechnicalPremium: 1_137_500,
      premium: 1_214_830,
      rateChange: 5.4,
      lossRatio: 41.1,
    });
  });

  it('has nothing to compare when no policy has an expiring premium', () => {
    const added = { ...property, expiringPremium: null, lossRatio: 40 };

    expect(totalsOf([workersComp, added])).toMatchObject({
      count: 2,
      expiringPremium: 0,
      premium: 139_830,
      rateChange: null,
      lossRatio: null,
    });
  });

  it('leaves a policy without a loss ratio out of the total loss ratio only', () => {
    const unknown = { ...liability, lossRatio: null };

    expect(totalsOf([cargo, unknown])).toMatchObject({ rateChange: 3.9, lossRatio: 22 });
    expect(totalsOf([unknown])).toMatchObject({ rateChange: 6.1, lossRatio: null });
  });
});
