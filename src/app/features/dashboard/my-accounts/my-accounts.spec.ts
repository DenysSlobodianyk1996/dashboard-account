import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { NotificationOutlet } from '../../../core/notifications/notification-outlet';
import { DashboardStore } from '../dashboard-store';
import { MyAccounts } from './my-accounts';

@Component({ template: '<h1>Account page</h1>' })
class AccountPage {}

const namex = {
  id: 102,
  name: 'NAMEX Tech Solutions',
  status: 'Active',
  segment: 'Large Enterprise',
  lob: 'D&O Liability',
  broker: 'Willis Towers',
  renewalDate: '2025-04-16',
  premium: 2_300_000,
  ratedPremium: 2_800_000,
  lossRatio: 32,
  appetite: 'High',
  triageScore: 180,
  winnabilityRating: 'Very Strong',
};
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
/** Accounts with only a name of their own, enough to tell pages apart. */
const named = (...names: string[]) =>
  names.map((name, index) => ({ ...namex, id: 200 + index, name }));

const page = (number: number) => `api/accounts?_page=${number}&_limit=4`;
const reply =
  (items: unknown[], total = 12) =>
  (request: TestRequest) =>
    request.flush(items, { headers: { 'X-Total-Count': String(total) } });
const broken = (request: TestRequest) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

async function openAt(url: string) {
  const { fixture } = await render('<router-outlet /><app-notification-outlet />', {
    imports: [NotificationOutlet, RouterOutlet],
    providers: [
      provideRouter([
        { path: 'dashboard', component: MyAccounts, providers: [DashboardStore] },
        { path: 'accounts/:id', component: AccountPage },
      ]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: 'api' },
    ],
  });
  const router = TestBed.inject(Router);
  router.setUpLocationChangeListener();
  const http = TestBed.inject(HttpTestingController);
  const settle = () => fixture.whenStable();
  const answer = async (address: string, respond: (request: TestRequest) => void) => {
    respond(await vi.waitFor(() => http.expectOne(address)));
    await settle();
  };

  await router.navigateByUrl(url);
  await settle();
  return { user: userEvent.setup(), router, http, settle, answer };
}

const block = () => within(screen.getByRole('region', { name: 'My accounts' }));
const button = (name: string) => block().getByRole('button', { name });
const bodyRows = () => block().getAllByRole('row').slice(1);
const cellTexts = (row: HTMLElement) =>
  [...row.children].slice(0, 11).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());
const accounts = () =>
  block()
    .getAllByRole('link')
    .map((link) => link.textContent?.trim());

describe('MyAccounts', () => {
  it('shows the accounts in the order of the API, with the columns of the design', async () => {
    const { answer } = await openAt('/dashboard');

    await answer(page(1), reply([namex, greenField]));

    expect(
      block()
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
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
