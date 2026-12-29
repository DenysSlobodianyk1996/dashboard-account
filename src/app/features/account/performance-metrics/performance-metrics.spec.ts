import { screen } from '@testing-library/angular';

import { maritime } from '../testing/accounts';
import { block, openAccount } from '../testing/open-account';

const metrics = () => block('Performance Metrics');

describe('PerformanceMetrics', () => {
  it('shows the winnability rating in words', async () => {
    await openAccount({ ...maritime, winnabilityRating: 'Strong' });

    expect(metrics().getByText('Strong')).toBeVisible();
  });

  it('leads from the rating to its factors', async () => {
    await openAccount(maritime);

    expect(metrics().getByRole('link', { name: 'See all factors' })).toHaveAttribute(
      'href',
      '/accounts/104#winnability',
    );
  });

  it('keeps the search, filters and grouping of the policies table on the way there', async () => {
    const view = '?policySearch=cargo&policyStatus=active&policyGroup=status';
    const { user, router } = await openAccount(maritime, { query: view });

    await user.click(metrics().getByRole('link', { name: 'See all factors' }));

    await vi.waitFor(() => expect(router.url).toBe(`/accounts/104${view}#winnability`));
  });

  it('shows the loss ratio and its target', async () => {
    await openAccount(maritime);

    expect(metrics().getByText('25%')).toBeVisible();
    expect(metrics().getByText('vs 42% target')).toBeVisible();
  });

  it.each([
    ['up', 12.4, '12.4%', 'YoY increase'],
    ['down', -2.7, '2.7%', 'YoY decrease'],
    ['unchanged', 0, '0%', 'YoY change'],
  ])('shows a premium that is %s', async (_, ratePercent, change, direction) => {
    await openAccount({
      ...maritime,
      premiumGrowth: { ratePercent, actual: 980_000, target: 1_200_000 },
    });

    expect(metrics().getByText(change)).toBeVisible();
    expect(metrics().getByText(direction)).toBeVisible();
    expect(metrics().getByText('$980K vs $1.2M target')).toBeVisible();
  });

  it.each(['View history', 'View trend'])('warns that "%s" has no screen', async (name) => {
    const { user } = await openAccount(maritime);

    await user.click(metrics().getByRole('button', { name }));

    expect(await screen.findByText('Not available in this demo')).toBeVisible();
    expect(screen.getByText(`${name} has no screen yet.`)).toBeVisible();
  });
});
