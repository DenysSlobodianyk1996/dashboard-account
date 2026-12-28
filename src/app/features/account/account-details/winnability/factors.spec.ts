import { rankFactors } from './factors';

const factors = [
  { name: 'Industry growth', impact: 3 },
  { name: 'Market competition', impact: -10 },
  { name: 'Multiline opportunity', impact: 3 },
  { name: 'Broker relationship', impact: 5 },
  { name: 'Premium pricing', impact: -20 },
];

describe('rankFactors', () => {
  it('separates the two directions, each with the strongest first', () => {
    const { increasing, decreasing } = rankFactors(factors);

    expect(increasing.map(({ name, impact }) => [name, impact])).toEqual([
      ['Broker relationship', '+5%'],
      ['Industry growth', '+3%'],
      ['Multiline opportunity', '+3%'],
    ]);
    expect(decreasing.map(({ name, impact }) => [name, impact])).toEqual([
      ['Premium pricing', '−20%'],
      ['Market competition', '−10%'],
    ]);
  });

  it('measures every bar against the strongest factor of both lists', () => {
    const { increasing, decreasing } = rankFactors(factors);

    expect(decreasing.map(({ share }) => share)).toEqual([1, 0.5]);
    expect(increasing.map(({ share }) => share)).toEqual([0.25, 0.15, 0.15]);
  });
});
