import { lossRatioColour } from './loss-ratio';

describe('lossRatioColour', () => {
  it.each([
    [0, 'green'],
    [34.9, 'green'],
    [35, 'yellow'],
    [59.9, 'yellow'],
    [60, 'red'],
    [140, 'red'],
  ])('of %d percent is %s', (lossRatio, colour) => {
    expect(lossRatioColour(lossRatio)).toBe(colour);
  });
});
