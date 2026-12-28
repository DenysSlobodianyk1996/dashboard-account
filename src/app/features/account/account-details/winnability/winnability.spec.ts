import { within } from '@testing-library/angular';

import { atlas, maritime } from '../../testing/accounts';
import { block, openAccount } from '../../testing/open-account';

const summit = {
  ...atlas,
  winnabilityScore: 42,
  winnabilityRating: 'Weak' as const,
  winnability: {
    marketAverage: 59,
    topCompetitor: 74,
    trend: [
      { date: '2025-01-01', score: 20 },
      { date: '2025-02-01', score: 42 },
    ],
    factors: [
      { name: 'Industry growth', impact: 3 },
      { name: 'Broker relationship', impact: 14 },
      { name: 'Market competition', impact: -9 },
      { name: 'Premium pricing', impact: -25 },
    ],
  },
};
const winnability = () => block('Winnability');
const factorsOf = (name: string) =>
  within(winnability().getByRole('list', { name }))
    .getAllByRole('listitem')
    .map(({ textContent }) => textContent?.replace(/\s+/g, ' ').trim());

describe('Winnability', () => {
  it('shows the overall score with its rating', async () => {
    await openAccount(summit);

    expect(winnability().getByText('42%')).toBeVisible();
    expect(winnability().getByText('Weak')).toBeVisible();
  });

  it('describes the trend in words', async () => {
    await openAccount(summit);

    expect(
      winnability().getByRole('img', {
        name: 'Winnability rose from 20% to 42%. January 1: 20%, now: 42%.',
      }),
    ).toBeVisible();
  });

  it('compares the score with the market and the top competitor', async () => {
    await openAccount(summit);

    expect(winnability().getByText('Your score: 42%')).toBeVisible();
    expect(winnability().getByText('Market avg: 59%')).toBeVisible();
    expect(winnability().getByText('Top competitor: 74%')).toBeVisible();
  });

  it('numbers the factors of each direction, strongest first', async () => {
    await openAccount(summit);

    expect(factorsOf('Increasing Winnability')).toEqual([
      '1 Broker relationship +14%',
      '2 Industry growth +3%',
    ]);
    expect(factorsOf('Decreasing Winnability')).toEqual([
      '1 Premium pricing −25%',
      '2 Market competition −9%',
    ]);
  });

  it('follows the account when it changes', async () => {
    const { goTo } = await openAccount(maritime);

    await goTo(summit);

    expect(winnability().getByText('Your score: 42%')).toBeVisible();
    expect(winnability().queryByText(/82%/)).not.toBeInTheDocument();
  });
});
