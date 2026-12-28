import { screen, within } from '@testing-library/angular';

import { maritime } from '../testing/accounts';
import { block, openAccount } from '../testing/open-account';

const compliance = () => block('Compliance & Documentation');

describe('Compliance', () => {
  it('tells passed checks from pending ones', async () => {
    await openAccount(maritime);

    const [kyc, approval] = compliance().getAllByRole('listitem');

    expect(kyc).toHaveTextContent('KYC verification');
    expect(within(kyc).getByRole('img', { name: 'Passed' })).toBeVisible();
    expect(kyc).not.toHaveTextContent('Pending');
    expect(approval).toHaveTextContent('Regulatory approval');
    expect(within(approval).getByText('Pending')).toBeVisible();
    expect(within(approval).queryByRole('img')).not.toBeInTheDocument();
  });

  it('warns that "See history" has no screen', async () => {
    const { user } = await openAccount(maritime);

    await user.click(compliance().getByRole('button', { name: 'See history' }));

    expect(await screen.findByText('Not available in this demo')).toBeVisible();
    expect(screen.getByText('See history has no screen yet.')).toBeVisible();
  });
});
