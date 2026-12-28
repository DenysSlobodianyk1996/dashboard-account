import { formatShortMoney } from '../../../shared/format/short-money';

export type RangeColour = 'green' | 'yellow' | 'red';

/** A percentage to keep inside a range, or below a limit when `targetFrom` is null. */
export interface RangeGoal {
  id: number;
  name: string;
  unit: 'percent';
  value: number;
  targetFrom: number | null;
  targetTo: number;
  /** Each coloured range starts where the one before it ends, and the last one ends the bar. */
  bar: { from: number; ranges: { to: number; colour: RangeColour }[] };
}

/** An amount of money to reach. */
export interface AmountGoal {
  id: number;
  name: string;
  unit: 'usd';
  value: number;
  targetFrom: number;
}

export type PortfolioGoal = RangeGoal | AmountGoal;

/**
 * Room for a label, in percent of the narrowest bar. A centred label closer than this to an end
 * could leave the card.
 */
const LABEL_ROOM = 24;

const RATINGS: Record<RangeColour, string> = {
  green: 'good',
  yellow: 'needs attention',
  red: 'poor',
};

/** What the bar of a goal shows. Widths and positions are percentages of the bar. */
export function describeRangeGoal(goal: RangeGoal) {
  const { targetFrom, targetTo, bar } = goal;
  // Compared as displayed, so that "55%" is never above a target of 55%.
  const value = toTenths(goal.value);
  const lowest = targetFrom ?? targetTo;
  const side = value > targetTo ? 'above' : value < lowest ? 'below' : null;
  const distance = toTenths(side === 'above' ? value - targetTo : lowest - value);
  const isMet = side === null || (side === 'below' && targetFrom === null);

  const lastRange = bar.ranges[bar.ranges.length - 1];
  const starts = [bar.from, ...bar.ranges.map(({ to }) => to)];
  const share = (length: number) => (length * 100) / (lastRange.to - bar.from);
  const positionOf = (point: number) => Math.min(Math.max(share(point - bar.from), 0), 100);

  const position = positionOf(value);
  // The value is written before its place on the bar, but near the start after it.
  const valueFrom = labelSide(position) === 'at-start' ? position : position - LABEL_ROOM;
  const valueTo = valueFrom + LABEL_ROOM;

  // A value on the border of two ranges belongs to the target when it meets it.
  const colour = isMet ? 'green' : (bar.ranges.find(({ to }) => value <= to) ?? lastRange).colour;
  const [comparison, comparisonInWords] = side
    ? [
        `${distance} ${distance === 1 ? 'pt' : 'pts'} ${side} target`,
        `${distance} ${distance === 1 ? 'point' : 'points'} ${side}`,
      ]
    : ['On target', 'on'];
  const targetInWords = targetFrom === null ? `${targetTo}` : `${targetFrom} to ${targetTo}`;

  return {
    value: `${value}%`,
    target: targetFrom === null ? `${targetTo}%` : `${targetFrom}–${targetTo}%`,
    comparison,
    inWords: `${value} percent, ${comparisonInWords} the target of ${targetInWords} percent, ${RATINGS[colour]}`,
    colour,
    ranges: bar.ranges.map((range, index) => ({
      colour: range.colour,
      width: share(range.to - starts[index]),
    })),
    position,
    /** Whether the text of the value could touch a red range. */
    valueOnRed: bar.ranges.some(
      (range, index) =>
        range.colour === 'red' &&
        valueFrom < positionOf(range.to) &&
        valueTo > positionOf(starts[index]),
    ),
    targetPosition: positionOf((lowest + targetTo) / 2),
  };
}

/** Where a label starts or ends when it is too close to an end of the bar to be centred. */
export function labelSide(position: number): 'at-start' | 'at-end' | '' {
  return position < LABEL_ROOM ? 'at-start' : position > 100 - LABEL_ROOM ? 'at-end' : '';
}

export function describeAmountGoal({ value, targetFrom }: AmountGoal) {
  return {
    value: formatShortMoney(value),
    target: formatShortMoney(targetFrom),
    percent: Math.round((value / targetFrom) * 100),
  };
}

function toTenths(value: number): number {
  return Math.round(value * 10) / 10;
}
