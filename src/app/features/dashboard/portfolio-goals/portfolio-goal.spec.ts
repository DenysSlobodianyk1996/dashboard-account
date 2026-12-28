import {
  type AmountGoal,
  describeAmountGoal,
  describeRangeGoal,
  type RangeGoal,
} from './portfolio-goal';

const lossRatio: RangeGoal = {
  id: 1,
  name: 'Portfolio loss ratio',
  unit: 'percent',
  value: 48.2,
  targetFrom: null,
  targetTo: 55,
  bar: {
    from: 0,
    ranges: [
      { to: 55, colour: 'green' },
      { to: 70, colour: 'yellow' },
      { to: 100, colour: 'red' },
    ],
  },
};
const retention: RangeGoal = {
  id: 2,
  name: 'Renewal retention',
  unit: 'percent',
  value: 88,
  targetFrom: 85,
  targetTo: 90,
  bar: {
    from: 60,
    ranges: [
      { to: 70, colour: 'red' },
      { to: 85, colour: 'yellow' },
      { to: 90, colour: 'green' },
      { to: 100, colour: 'yellow' },
    ],
  },
};

describe('describeRangeGoal', () => {
  it.each([
    [lossRatio, 48.2, '6.8 pts below target', 'green'],
    [lossRatio, 55, 'On target', 'green'],
    [lossRatio, 56, '1 pt above target', 'yellow'],
    [lossRatio, 82.5, '27.5 pts above target', 'red'],
    [retention, 66, '19 pts below target', 'red'],
    [retention, 84.9, '0.1 pts below target', 'yellow'],
    [retention, 85, 'On target', 'green'],
    [retention, 88, 'On target', 'green'],
    [retention, 90, 'On target', 'green'],
    [retention, 93, '3 pts above target', 'yellow'],
  ] as const)('compares $0.name of $1% with its target', (goal, value, comparison, colour) => {
    expect(describeRangeGoal({ ...goal, value })).toMatchObject({ comparison, colour });
  });

  it('compares the value as it is displayed', () => {
    expect(describeRangeGoal({ ...lossRatio, value: 55.04 })).toMatchObject({
      value: '55%',
      comparison: 'On target',
    });
  });

  it('writes the target as a limit or as a range', () => {
    expect(describeRangeGoal(lossRatio).target).toBe('55%');
    expect(describeRangeGoal(retention).target).toBe('85–90%');
  });

  it('says the value, the target and the comparison in words', () => {
    const inWords = (goal: RangeGoal, value: number) =>
      describeRangeGoal({ ...goal, value }).inWords;

    expect(inWords(lossRatio, 48.2)).toBe(
      '48.2 percent, 6.8 points below the target of 55 percent, good',
    );
    expect(inWords(retention, 88)).toBe('88 percent, on the target of 85 to 90 percent, good');
    expect(inWords(retention, 91)).toBe(
      '91 percent, 1 point above the target of 85 to 90 percent, needs attention',
    );
    expect(inWords(lossRatio, 80)).toBe(
      '80 percent, 25 points above the target of 55 percent, poor',
    );
  });

  it('places the ranges, the value and the target along the bar', () => {
    expect(describeRangeGoal(retention)).toMatchObject({
      ranges: [
        { colour: 'red', width: 25 },
        { colour: 'yellow', width: 37.5 },
        { colour: 'green', width: 12.5 },
        { colour: 'yellow', width: 25 },
      ],
      position: 70,
      targetPosition: 68.75,
    });
    expect(describeRangeGoal(lossRatio).targetPosition).toBe(55);
  });

  // The value is written before its place on the bar, or after it near the start.
  it.each([
    [lossRatio, 48.2, false],
    [lossRatio, 69, false],
    [lossRatio, 72, true],
    [lossRatio, 100, true],
    [retention, 61, true],
    [retention, 72, true],
    [retention, 88, false],
  ] as const)('knows whether $0.name of $1% is written on red', (goal, value, valueOnRed) => {
    expect(describeRangeGoal({ ...goal, value }).valueOnRed).toBe(valueOnRed);
  });

  it('keeps a value beyond the bar at its end', () => {
    expect(describeRangeGoal({ ...retention, value: 40 })).toMatchObject({
      position: 0,
      colour: 'red',
    });
    expect(describeRangeGoal({ ...lossRatio, value: 130 })).toMatchObject({
      position: 100,
      colour: 'red',
    });
  });
});

describe('describeAmountGoal', () => {
  const newBusiness: AmountGoal = {
    id: 3,
    name: 'New business target',
    unit: 'usd',
    value: 8_100_000,
    targetFrom: 12_000_000,
  };

  it.each([
    [8_100_000, 12_000_000, '$8.1M', '$12M', 68],
    [28_400_000, 42_000_000, '$28.4M', '$42M', 68],
    [0, 12_000_000, '$0', '$12M', 0],
    [875_000, 1_000_000, '$875K', '$1M', 88],
    [12_000_000, 12_000_000, '$12M', '$12M', 100],
    [15_000_000, 12_000_000, '$15M', '$12M', 125],
  ])('measures %d against %d', (value, targetFrom, valueText, target, percent) => {
    expect(describeAmountGoal({ ...newBusiness, value, targetFrom })).toEqual({
      value: valueText,
      target,
      percent,
    });
  });
});
