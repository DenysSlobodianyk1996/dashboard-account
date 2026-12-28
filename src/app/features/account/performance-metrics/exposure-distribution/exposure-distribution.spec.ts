import { screen } from '@testing-library/angular';

import { maritime } from '../../testing/accounts';
import {
  block,
  broken,
  openAccount,
  pending,
  policiesUrl,
  reply,
} from '../../testing/open-account';
import { cargo, liability } from '../../testing/policies';

const exposure = () => block('Exposure Distribution');
const shares = () =>
  exposure()
    .getAllByRole('listitem')
    .map(({ textContent }) => textContent?.trim());

describe('ExposureDistribution', () => {
  it('lists the share of each line of business', async () => {
    await openAccount(maritime, {
      policies: reply([liability, { ...cargo, premium: 700_000 }]),
    });

    expect(shares()).toEqual(['Marine Cargo: 80%', 'General Liability: 20%']);
  });

  it('says that it is loading', async () => {
    await openAccount(maritime, { policies: pending });

    expect(exposure().getByRole('status')).toHaveTextContent('Loading exposure');
  });

  it('says that there is nothing to show without policies', async () => {
    await openAccount(maritime, { policies: reply([]) });

    expect(exposure().getByRole('status')).toHaveTextContent('No exposure yet');
    expect(exposure().queryByRole('list')).not.toBeInTheDocument();
  });

  it.each(['Exposure Distribution', 'Policies'])(
    'loads the policies for both blocks with "Try again" in %s',
    async (name) => {
      const { user, http, answer } = await openAccount(maritime, { policies: broken });
      expect(exposure().getByRole('status')).toHaveTextContent('Exposure could not be loaded');

      await user.click(block(name).getByRole('button', { name: 'Try again' }));
      expect(exposure().getByRole('status')).toHaveTextContent('Loading exposure');
      expect(block('Policies').getByRole('status')).toHaveTextContent('Loading policies');
      await answer(policiesUrl(maritime), reply([cargo]));

      expect(shares()).toEqual(['Marine Cargo: 100%']);
      expect(block('Policies').getAllByRole('listitem')).toHaveLength(1);
      expect(screen.getByRole('region', { name })).toContainElement(
        document.activeElement as HTMLElement,
      );
      http.verify();
    },
  );
});
