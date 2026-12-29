const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const dayAndYear = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/** The local day of a time, such as "Apr 5", or "Apr 5, 2025" when it is not in this year. */
export function formatDay(time: string, today = new Date()): string {
  const date = new Date(time);
  return (date.getFullYear() === today.getFullYear() ? day : dayAndYear).format(date);
}
