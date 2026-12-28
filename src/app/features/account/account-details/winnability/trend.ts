import type { Winnability } from '../../account';

type Trend = Winnability['trend'];

/** The drawing area, in the units of the chart. Leaves room for half the width of the line. */
const LEFT = 6;
const RIGHT = 296;
const TOP = 3;
const BOTTOM = 48;
/** The least the height stands for, so that a change of a few points does not look like a jump. */
const MIN_RANGE = 20;

// The stored dates have no time, which JavaScript reads as midnight UTC.
const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const day = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

/** Everything the chart of stored scores shows, with the oldest score first. */
export function drawTrend(trend: Trend) {
  const points = toPoints(trend);
  return { points, labels: toLabels(trend, points), description: describe(trend) };
}

function toPoints(trend: Trend): { x: number; y: number }[] {
  const times = trend.map(({ date }) => Date.parse(date));
  const scores = trend.map(({ score }) => score);
  const start = times[0];
  const duration = times[times.length - 1] - start || 1;
  const lowest = Math.min(...scores);
  const highest = Math.max(...scores);
  const range = Math.max(highest - lowest, MIN_RANGE);
  const middle = (lowest + highest) / 2;

  return trend.map(({ score }, index) => ({
    x: LEFT + ((times[index] - start) / duration) * (RIGHT - LEFT),
    y: (TOP + BOTTOM) / 2 - ((score - middle) / range) * (BOTTOM - TOP),
  }));
}

function toLabels(trend: Trend, points: { x: number }[]): { x: number; text: string }[] {
  const last = trend.length - 1;
  return trend.flatMap(({ date }, index) => {
    if (index === last) return { x: points[index].x, text: 'Now' };
    // Such as "2025-01".
    const startsMonth = date.slice(0, 7) !== trend[index - 1]?.date.slice(0, 7);
    return startsMonth ? { x: points[index].x, text: month.format(new Date(date)) } : [];
  });
}

function describe(trend: Trend): string {
  const last = trend.length - 1;
  const from = trend[0].score;
  const to = trend[last].score;
  const change =
    from === to
      ? `is ${to}%, the same as at the start`
      : `${to > from ? 'rose' : 'fell'} from ${from}% to ${to}%`;
  const scores = trend.map(
    ({ date, score }, index) => `${index === last ? 'now' : day.format(new Date(date))}: ${score}%`,
  );
  return `Winnability ${change}. ${scores.join(', ')}.`;
}
