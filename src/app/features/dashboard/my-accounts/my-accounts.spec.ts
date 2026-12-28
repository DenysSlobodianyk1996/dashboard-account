import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';

import {
  accounts,
  accountsUrl,
  block,
  broken,
  button,
  named,
  namex,
  openAt,
  reply,
} from './testing/open-my-accounts';

const greenField = {
  id: 105,
  name: 'GreenField Energy Ltd',
  status: 'Under Review',
  segment: 'Energy Sector',
  lob: 'Environmental Liability',
  broker: 'Aon Risk',
  renewalDate: '2025-07-22',
  premium: 875_000,
  ratedPremium: 1_400_000,
  lossRatio: 67,
  appetite: 'Cautious',
  triageScore: 158,
  winnabilityRating: 'Medium',
};

const page = (number: number) => accountsUrl({ page: number });
const bodyRows = () => block().getAllByRole('row').slice(1);
const cellTexts = (row: HTMLElement) =>
  [...row.children].slice(0, 11).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());

describe('MyAccounts', () => {
  it('shows the accounts in the order of the API, with the columns of the design', async () => {
    const { answer } = await openAt('/dashboard');

    await answer(page(1), reply([namex, greenField]));

    expect(
      block()
        .getAllByRole('columnheader')
        .map((header) => header.textContent?.trim()),
    ).toEqual([
      'Account name / type',
      'Line',
      'Broker',
      'Renewal date',
      'Premium',
      'Rated premium',
      'Loss ratio',
      'Appetite',
      'Status',
      'Triage',
      'Winnability',
      'Actions',
    ]);
    expect(bodyRows().map(cellTexts)).toEqual([
      [
        'NAMEX Tech SolutionsLarge Enterprise',
        'D&O Liability',
        'Willis Towers',
        '04/16/2025',
        '$2.3M',
        '$2.8M',
        '32%',
        'High',
        'Active',
        '180',
        'Very Strong',
      ],
      [
        'GreenField Energy LtdEnergy Sector',
        'Environmental Liability',
        'Aon Risk',
        '07/22/2025',
        '$875K',
        '$1.4M',
        '67%',
        'Cautious',
        'Under review',
        '158',
        'Medium',
      ],
    ]);
    expect(block().getByText('1–4 of 12')).toBeVisible();
  });

  it('opens the account from its name', async () => {
    const { user, router, answer } = await openAt('/dashboard?queue=referrals');
    await answer(page(1), reply([namex, greenField]));

    await user.click(block().getByRole('link', { name: 'GreenField Energy Ltd' }));

    expect(await screen.findByRole('heading', { name: 'Account page' })).toBeVisible();
    expect(router.url).toBe('/accounts/105');
  });

  it('opens the account from the menu of its row', async () => {
    const { user, router, answer } = await openAt('/dashboard');
    await answer(page(1), reply([namex, greenField]));

    await user.click(button('Actions for GreenField Energy Ltd'));
    await user.click(screen.getByRole('menuitem', { name: 'Open account' }));

    expect(await screen.findByRole('heading', { name: 'Account page' })).toBeVisible();
    expect(router.url).toBe('/accounts/105');
  });

  it('says that a new account is not available', async () => {
    const { user } = await openAt('/dashboard');

    await user.click(button('New'));

    expect(await screen.findByText('Not available in this demo')).toBeVisible();
  });

  describe('paging', () => {
    it('steps through the pages, and keeps the old rows until the new ones arrive', async () => {
      const { user, router, answer, settle } = await openAt(
        '/dashboard?queue=referrals&queuePage=2#my-accounts',
      );
      await answer(page(1), reply(named('First page')));
      expect(button('Previous page')).toHaveAttribute('aria-disabled', 'true');

      button('Next page').focus();
      await user.keyboard('{Enter}');
      await vi.waitFor(() =>
        expect(router.url).toBe('/dashboard?queue=referrals&queuePage=2&page=2#my-accounts'),
      );
      await settle();
      expect(accounts()).toEqual(['First page']);

      await answer(page(2), reply(named('Second page')));
      expect(accounts()).toEqual(['Second page']);
      expect(block().getByText('5–8 of 12')).toBeVisible();
      expect(button('Next page')).toHaveFocus();

      await user.click(button('Previous page'));
      await answer(page(1), reply(named('First page')));
      expect(router.url).toBe('/dashboard?queue=referrals&queuePage=2#my-accounts');
    });

    it('restores the page from the address, and with Back and Forward', async () => {
      const { user, answer } = await openAt('/dashboard?page=2');
      await answer(page(2), reply(named('Second page')));
      expect(accounts()).toEqual(['Second page']);
      await user.click(button('Next page'));
      await answer(page(3), reply(named('Third page')));
      expect(button('Next page')).toHaveAttribute('aria-disabled', 'true');

      TestBed.inject(Location).back();
      await answer(page(2), reply(named('Second page')));
      expect(accounts()).toEqual(['Second page']);

      TestBed.inject(Location).forward();
      await answer(page(3), reply(named('Third page')));
      expect(accounts()).toEqual(['Third page']);
    });

    it('does not load again when only the page of the Work Queue changes', async () => {
      const { router, answer, http, settle } = await openAt('/dashboard?page=2');
      await answer(page(2), reply(named('Second page')));

      await router.navigateByUrl('/dashboard?page=2&queuePage=2');
      await settle();

      http.verify();
      expect(accounts()).toEqual(['Second page']);
    });

    it('shows the last page for one that is too high, without a step in the history', async () => {
      const { router, answer, http, settle } = await openAt('/dashboard?queue=referrals');
      await answer(page(1), reply(named('First page'), 10));
      await router.navigateByUrl('/accounts/105');

      await router.navigateByUrl('/dashboard?queue=referrals&page=9');
      await answer(page(9), reply([], 10));
      await answer(page(3), reply(named('Last page'), 10));

      expect(accounts()).toEqual(['Last page']);
      expect(block().getByText('9–10 of 10')).toBeVisible();
      await vi.waitFor(() => expect(router.url).toBe('/dashboard?queue=referrals&page=3'));
      await settle();
      http.verify();

      TestBed.inject(Location).back();
      await vi.waitFor(() => expect(router.url).toBe('/accounts/105'));
    });
  });

  describe('states', () => {
    it('says that it is loading', async () => {
      await openAt('/dashboard');

      expect(block().getByRole('status')).toHaveTextContent('Loading accounts');
      expect(block().queryByRole('table')).not.toBeInTheDocument();
    });

    it('says that there are no accounts', async () => {
      const { answer } = await openAt('/dashboard');

      await answer(page(1), reply([], 0));

      expect(block().getByRole('status')).toHaveTextContent('No accounts yet');
      expect(block().queryByRole('table')).not.toBeInTheDocument();
      expect(block().queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('says that no accounts match, and clears the search and the filters but not the sort', async () => {
      const { user, router, answer } = await openAt(
        '/dashboard?q=aon&status=active&appetite=high&sort=premium',
      );
      await answer(
        accountsUrl({
          search: 'aon',
          query: 'status=Active&appetite=High&_sort=premium&_order=asc',
        }),
        reply([], 0),
      );
      expect(block().getByText('No accounts match')).toBeVisible();
      expect(block().queryByRole('table')).not.toBeInTheDocument();

      button('Clear filters').focus();
      await user.keyboard('{Enter}');
      await answer(accountsUrl({ query: '_sort=premium&_order=asc' }), reply(named('Smallest')));

      expect(accounts()).toEqual(['Smallest']);
      expect(router.url).toBe('/dashboard?sort=premium');
      expect(screen.getByRole('searchbox', { name: 'Search my accounts' })).toHaveValue('');
      expect(document.body).not.toHaveFocus();
    });

    it('announces how many accounts match when the number changes', async () => {
      const { user, router, answer } = await openAt('/dashboard');
      const announced = () => screen.getByTestId('matching-accounts').textContent?.trim();
      expect(announced()).toBe('');
      await answer(page(1), reply(named('Any account')));
      expect(announced()).toBe('12 accounts');

      await router.navigateByUrl('/dashboard?status=active');
      await answer(accountsUrl({ query: 'status=Active' }), reply(named('A', 'B', 'C', 'D'), 7));
      expect(announced()).toBe('7 accounts match');
      await user.click(button('Next page'));
      expect(announced()).toBe('7 accounts match');

      await router.navigateByUrl('/dashboard?q=acme');
      await answer(accountsUrl({ search: 'acme' }), reply(named('Acme'), 1));
      expect(announced()).toBe('1 account matches');

      // "No accounts match" is announced instead.
      await router.navigateByUrl('/dashboard?q=nobody');
      await answer(accountsUrl({ search: 'nobody' }), reply([], 0));
      expect(announced()).toBe('');
      expect(block().getByRole('status')).toHaveTextContent('No accounts match');
    });

    it('says that the accounts could not be loaded, and tries the same page again', async () => {
      const { user, answer } = await openAt('/dashboard?page=2');
      await answer(page(2), broken);
      expect(block().getByRole('status')).toHaveTextContent('Accounts could not be loaded');

      await user.click(button('Try again'));
      await answer(page(2), reply(named('Second page')));

      expect(accounts()).toEqual(['Second page']);
    });
  });
});
