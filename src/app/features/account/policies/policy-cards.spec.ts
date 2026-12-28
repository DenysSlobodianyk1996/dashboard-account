import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../testing/accounts';
import { block, broken, openAccount, pending, policiesUrl, reply } from '../testing/open-account';
import { cargo, workersComp } from '../testing/policies';

const policies = () => block('Policies');

describe('PolicyCards', () => {
  it('shows each policy with its premium and effective date', async () => {
    await openAccount(maritime, { policies: reply([cargo, workersComp]) });

    const [first, second] = policies().getAllByRole('listitem');

    expect(within(first).getByRole('heading', { name: 'Marine Cargo' })).toBeVisible();
    expect(within(first).getByText('Premium: $625,000')).toBeVisible();
    expect(within(first).getByText('Eff. date: 06/30/2026')).toBeVisible();
    expect(within(second).getByRole('heading', { name: 'Workers Comp' })).toBeVisible();
    expect(within(second).getByText('Eff. date: Pending')).toBeVisible();
  });

  it('says that they are loading', async () => {
    await openAccount(maritime, { policies: pending });

    expect(policies().getByRole('status')).toHaveTextContent('Loading policies');
  });

  it('says that the account has none', async () => {
    await openAccount(maritime, { policies: reply([]) });

    expect(policies().getByRole('status')).toHaveTextContent('No policies yet');
    expect(policies().queryByRole('list')).not.toBeInTheDocument();
  });

  it('says that they could not be loaded, and can try again', async () => {
    const { user, answer } = await openAccount(maritime, { policies: broken });
    expect(policies().getByRole('status')).toHaveTextContent('Policies could not be loaded');

    await user.click(policies().getByRole('button', { name: 'Try again' }));
    await answer(policiesUrl(maritime), reply([cargo]));

    expect(policies().getAllByRole('listitem')).toHaveLength(1);
    expect(policies().getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('region', { name: 'Policies' })).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it('does not show those of the previous account while the next ones load', async () => {
    const { goTo } = await openAccount(maritime, { policies: reply([cargo]) });

    await goTo(atlas, { policies: pending });

    expect(policies().getByRole('status')).toHaveTextContent('Loading policies');
    expect(policies().queryByRole('list')).not.toBeInTheDocument();
  });
});
