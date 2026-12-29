import { screen, within } from '@testing-library/angular';

import { maritime } from '../../testing/accounts';
import { openAccount } from '../../testing/open-account';

const sections = () => within(screen.getByRole('navigation', { name: 'Account details' }));

describe('SectionList', () => {
  it('has Winnability as the current section', async () => {
    const { user, router } = await openAccount();
    const current = sections().getByRole('link', { name: 'Winnability' });

    expect(current).toHaveAttribute('aria-current', 'true');

    await user.click(current);
    await vi.waitFor(() => expect(router.url).toBe('/accounts/104#winnability'));
  });

  it('keeps the search, filters and grouping of the policies table', async () => {
    const view = '?policySearch=cargo&policyStatus=active&policyGroup=status';
    const { user, router } = await openAccount(maritime, { query: view });

    await user.click(sections().getByRole('link', { name: 'Winnability' }));

    await vi.waitFor(() => expect(router.url).toBe(`/accounts/104${view}#winnability`));
  });

  it.each([
    ['Broker Analytics', 'Broker Analytics'],
    ['Risk Assessment 6 sections', 'Risk Assessment'],
  ])('warns with only the keyboard that %s has no screen', async (name, section) => {
    const { user } = await openAccount();

    sections().getByRole('button', { name }).focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('Not available in this demo')).toBeVisible();
    expect(screen.getByText(`${section} has no screen yet.`)).toBeVisible();
  });
});
