import { formatDay } from './day';

// Times near midday, so that the day is the same in the time zone of any developer.
describe('formatDay', () => {
  const today = new Date('2026-06-15T12:00:00Z');

  it.each([
    ['2026-04-05T12:00:00Z', 'Apr 5'],
    ['2025-04-05T12:00:00Z', 'Apr 5, 2025'],
    ['2027-01-10T12:00:00Z', 'Jan 10, 2027'],
  ])('writes %s as "%s"', (time, expected) => {
    expect(formatDay(time, today)).toBe(expected);
  });
});
