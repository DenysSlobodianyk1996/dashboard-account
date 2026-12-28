import { drawTrend } from './trend';

const trend = [
  { date: '2025-01-01', score: 60 },
  { date: '2025-01-15', score: 67 },
  { date: '2025-02-01', score: 65 },
  { date: '2025-03-01', score: 82 },
];
const falling = [
  { date: '2025-01-01', score: 82 },
  { date: '2025-02-01', score: 60 },
];
const flat = [
  { date: '2025-01-01', score: 50 },
  { date: '2025-02-01', score: 50 },
];

describe('drawTrend', () => {
  it('labels the first score of each month, and the last score as now', () => {
    expect(drawTrend(trend).labels.map(({ text }) => text)).toEqual(['Jan', 'Feb', 'Now']);
  });

  it('labels the same month of two years', () => {
    const { labels } = drawTrend([
      { date: '2024-01-01', score: 50 },
      { date: '2025-01-01', score: 55 },
      { date: '2025-02-01', score: 60 },
    ]);

    expect(labels.map(({ text }) => text)).toEqual(['Jan', 'Jan', 'Now']);
  });

  it('spreads the scores by date, with a higher score drawn higher', () => {
    const { points } = drawTrend(trend);
    const [start, middle, dip, now] = points;

    expect(start).toEqual({ x: 6, y: 48 });
    expect(now).toEqual({ x: 296, y: 3 });
    expect(middle.x - start.x).toBeLessThan(dip.x - middle.x);
    expect(dip.y).toBeGreaterThan(middle.y);
  });

  it('draws small changes small, and no change as a level line', () => {
    const { points } = drawTrend([
      { date: '2025-01-01', score: 50 },
      { date: '2025-02-01', score: 52 },
    ]);

    expect(points[0].y - points[1].y).toBeCloseTo(4.5);
    expect(drawTrend(flat).points.map(({ y }) => y)).toEqual([25.5, 25.5]);
  });

  it('describes the change and every score', () => {
    expect(drawTrend(trend).description).toBe(
      'Winnability rose from 60% to 82%. January 1: 60%, January 15: 67%, February 1: 65%, now: 82%.',
    );
    expect(drawTrend(falling).description).toContain('Winnability fell from 82% to 60%.');
    expect(drawTrend(flat).description).toContain('Winnability is 50%, the same as at the start.');
  });
});
