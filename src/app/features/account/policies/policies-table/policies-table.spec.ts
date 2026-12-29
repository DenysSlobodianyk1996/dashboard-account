import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../../testing/accounts';
import {
  block,
  broken,
  openAccount,
  pending,
  policiesUrl,
  reply,
} from '../../testing/open-account';
import { cargo, liability, property, umbrella, workersComp } from '../../testing/policies';

const table = () => block('Policies table');
const row = (name: RegExp) => table().getByRole<HTMLTableRowElement>('row', { name });
const cells = (name: RegExp) =>
  [...row(name).cells].map(({ textContent }) => textContent.trim().replace(/\s+/g, ' '));

describe('PoliciesTable', () => {
  it('shows each policy with its premiums, rate change and loss ratio', async () => {
    await openAccount(maritime, { policies: reply([cargo, umbrella]) });

    expect(
      table()
        .getAllByRole('columnheader')
        .map(({ textContent }) => textContent?.trim()),
    ).toEqual([
      'Line',
      'Eff. date',
      'Exp. date',
      'Status',
      'Expiring tech',
      'Expiring premium',
      'Renewal to tech',
      'Renewal tech',
      'Renewal premium',
      'Rate change',
      'Loss ratio',
      'Actions',
    ]);
    expect(cells(/Marine Cargo/)).toEqual([
      'Marine Cargo 17030212',
      '06/30/2026',
      '06/30/2027',
      'Active',
      '$587,500',
      '$605,000',
      '$610,000',
      '$620,000',
      '$625,000',
      '3.3%',
      '22%',
      '',
    ]);
    expect(cells(/Umbrella/).slice(-3)).toEqual(['10.0%', '78%', '']);
  });

  it('says what is missing', async () => {
    await openAccount(maritime, {
      policies: reply([property, { ...property, id: 5020, lob: 'Cyber', expiringPremium: null }]),
    });

    expect(cells(/Property/)).toEqual([
      'Property No number yet',
      'Pending',
      'Pending',
      'Pending',
      '$0',
      '$0',
      '—',
      '—',
      '$64,830',
      'N/A',
      'N/A',
      '',
    ]);
    expect(cells(/Cyber/)[5]).toBe('—');
  });

  it('marks a rate change in red from 6%', async () => {
    await openAccount(maritime, {
      policies: reply([
        { ...cargo, expiringPremium: 1000, premium: 1059 },
        { ...umbrella, expiringPremium: 1000, premium: 1060 },
      ]),
    });

    expect(within(row(/Marine Cargo/)).getByText('5.9%')).not.toHaveClass('high');
    expect(within(row(/Umbrella/)).getByText('6.0%')).toHaveClass('high');
    expect(within(row(/Total/)).getByText('6.0%')).toHaveClass('high');
  });

  it('has the total of the policies', async () => {
    await openAccount(maritime, {
      policies: reply([cargo, liability, workersComp, property, umbrella]),
    });

    expect(cells(/Total/)).toEqual([
      '',
      'Total (5)',
      '$992,500',
      '$1,020,000',
      '$1,121,000',
      '$1,137,500',
      '$1,214,830',
      '5.4%',
      '41.1%',
      '',
    ]);
  });

  it('has no total rate change or loss ratio without a policy to compare', async () => {
    await openAccount(maritime, { policies: reply([workersComp]) });

    expect(cells(/Total/).slice(-3)).toEqual(['N/A', 'N/A', '']);
  });

  it('says that they are loading', async () => {
    await openAccount(maritime, { policies: pending });

    expect(table().getByRole('status')).toHaveTextContent('Loading policies');
  });

  it('says that the account has none', async () => {
    await openAccount(maritime, { policies: reply([]) });

    expect(table().getByRole('status')).toHaveTextContent('No policies yet');
    expect(table().queryByRole('table')).not.toBeInTheDocument();
  });

  it('says that they could not be loaded, and loads them for all blocks with "Try again"', async () => {
    const { user, http, answer } = await openAccount(maritime, { policies: broken });
    expect(table().getByRole('status')).toHaveTextContent('Policies could not be loaded');

    await user.click(table().getByRole('button', { name: 'Try again' }));
    await answer(policiesUrl(maritime), reply([cargo]));

    expect(row(/Marine Cargo/)).toBeVisible();
    expect(block('Policies').getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Policies table' })).toContainElement(
      document.activeElement as HTMLElement,
    );
    http.verify();
  });

  it('does not show those of the previous account while the next ones load', async () => {
    const { goTo } = await openAccount(maritime, { policies: reply([cargo]) });

    await goTo(atlas, { policies: pending });

    expect(table().getByRole('status')).toHaveTextContent('Loading policies');
    expect(table().queryByRole('table')).not.toBeInTheDocument();
  });
});
