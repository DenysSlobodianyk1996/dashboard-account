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
import { fireEvent, render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { API_BASE_URL } from '../../../core/api/api-base-url';
import { DashboardStore } from '../dashboard-store';
import { WorkQueue } from './work-queue';

@Component({ template: '<h1>Account page</h1>' })
class AccountPage {}

const ASSIGNED = 'assignee=Arthur';
const PENDING = 'status=Pending%20Review';
const REFERRALS = 'type=Underwriter%20Referral';

const samRequest = {
  id: 2,
  type: 'Underwriter Referral',
  account: 'NAMEX Tech Solutions',
  accountId: 102,
  lob: 'Cyber Liability',
  originator: 'Sam Masters',
  status: 'New',
  created: '2025-04-16',
};
const ownEmail = {
  id: 7,
  type: 'Email',
  account: 'QuantumTech Industries',
  accountId: 107,
  lob: 'Product Liability',
  originator: 'Arthur',
  status: 'Completed',
  created: '2025-04-20',
};
/** One work item per account name, enough to tell pages apart. */
const about = (...accounts: string[]) =>
  accounts.map((account, index) => ({ ...samRequest, id: 100 + index, account }));

const page = (filter: string, number: number) => `api/workQueue?${filter}&_page=${number}&_limit=6`;
const reply = (items: unknown[], total: number) => (request: TestRequest) =>
  request.flush(items, { headers: { 'X-Total-Count': String(total) } });
const broken = (request: TestRequest) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

async function openAt(url: string, { answerCounts = true } = {}) {
  const { fixture } = await render('<router-outlet />', {
    imports: [RouterOutlet],
    providers: [
      provideRouter([
        { path: 'dashboard', component: WorkQueue, providers: [DashboardStore] },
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
  if (answerCounts) {
    for (const [filter, total] of [
      [ASSIGNED, 12],
      [PENDING, 8],
      [REFERRALS, 3],
    ] as const) {
      await answer(`api/workQueue?${filter}&_page=1&_limit=1`, reply([samRequest], total));
    }
  }
  return { user: userEvent.setup(), router, http, settle, answer };
}

const block = () => within(screen.getByRole('region', { name: 'Work Queue' }));
const tab = (name: string | RegExp) => block().getByRole('tab', { name });
const tabNames = () =>
  block()
    .getAllByRole('tab')
    .map((element) => element.textContent?.trim());
const selectedTab = () => block().getByRole('tab', { selected: true }).textContent?.trim();
const bodyRows = () => block().getAllByRole('row').slice(1);
const cellTexts = (row: HTMLElement) =>
  [...row.children].slice(0, 5).map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());
const button = (name: string) => block().getByRole('button', { name });
const accounts = () =>
  bodyRows().map((row) =>
    within(row)
      .getByRole('button')
      .getAttribute('aria-label')
      ?.replace(/^Actions for /, ''),
  );

describe('WorkQueue', () => {
  it('shows the work assigned to the user, with the count of every tab', async () => {
    const { answer } = await openAt('/dashboard');

    await answer(page(ASSIGNED, 1), reply([samRequest, ownEmail], 12));

    expect(tabNames()).toEqual(['Assigned to me (12)', 'Pending review (8)', 'Referrals (3)']);
    expect(selectedTab()).toBe('Assigned to me (12)');
    expect(bodyRows().map(cellTexts)).toEqual([
      [
        'SM Sam Masters',
        'NAMEX Tech SolutionsCyber Liability',
        'Underwriter Referral',
        'New',
        '04/16/2025',
      ],
      ['AR Me', 'QuantumTech IndustriesProduct Liability', 'Email', 'Completed', '04/20/2025'],
    ]);
    expect(block().getByText('1–6 of 12')).toBeVisible();
  });

  describe('tabs', () => {
    it('shows another tab from its first page, and leaves the rest of the address alone', async () => {
      const { user, router, answer } = await openAt('/dashboard?q=acme&queuePage=2#my-accounts');
      await answer(page(ASSIGNED, 2), reply(about('Second page'), 12));

      await user.click(tab(/^Referrals/));
      await answer(page(REFERRALS, 1), reply(about('Referred'), 3));

      expect(router.url).toBe('/dashboard?q=acme&queue=referrals#my-accounts');
      expect(selectedTab()).toBe('Referrals (3)');
      expect(accounts()).toEqual(['Referred']);
    });

    it('moves between tabs with the arrow keys, and opens one with Enter', async () => {
      const { user, router, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('Assigned'), 12));

      await user.tab();
      expect(tab(/^Assigned/)).toHaveFocus();
      await user.keyboard('{ArrowLeft}');
      expect(tab(/^Referrals/)).toHaveFocus();
      await user.keyboard('{ArrowRight}{ArrowRight}');
      expect(tab(/^Pending/)).toHaveFocus();
      await user.keyboard('{End}');
      expect(tab(/^Referrals/)).toHaveFocus();
      await user.keyboard('{Home}');
      expect(tab(/^Assigned/)).toHaveFocus();
      expect(router.url).toBe('/dashboard');

      await user.keyboard('{ArrowRight}{Enter}');
      await answer(page(PENDING, 1), reply(about('Pending'), 8));

      expect(selectedTab()).toBe('Pending review (8)');
      expect(tab(/^Pending/)).toHaveFocus();
      expect(accounts()).toEqual(['Pending']);
    });

    it('leaves keys with a modifier, such as Alt+Left for Back, to the browser', async () => {
      const { answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('Assigned'), 12));
      tab(/^Assigned/).focus();

      for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey']) {
        for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
          // False when the default action was prevented.
          expect(fireEvent.keyDown(document.activeElement!, { key, [modifier]: true })).toBe(true);
          expect(tab(/^Assigned/)).toHaveFocus();
        }
      }
    });

    it('shows a tab without its count when the count could not be loaded', async () => {
      const { answer } = await openAt('/dashboard?queue=referrals', { answerCounts: false });

      await answer(`api/workQueue?${ASSIGNED}&_page=1&_limit=1`, reply([samRequest], 12));
      await answer(`api/workQueue?${PENDING}&_page=1&_limit=1`, broken);
      await answer(`api/workQueue?${REFERRALS}&_page=1&_limit=1`, reply([], 0));

      expect(tabNames()).toEqual(['Assigned to me (12)', 'Pending review', 'Referrals (0)']);
    });
  });

  describe('paging', () => {
    it('steps through the pages, and keeps the old rows until the new ones arrive', async () => {
      const { user, router, answer, settle } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));
      expect(button('Previous page')).toHaveAttribute('aria-disabled', 'true');

      button('Next page').focus();
      await user.keyboard('{Enter}');
      await vi.waitFor(() => expect(router.url).toBe('/dashboard?queuePage=2'));
      await settle();
      expect(accounts()).toEqual(['First page']);
      expect(block().getByRole('tabpanel')).toHaveAttribute('aria-busy', 'true');

      await answer(page(ASSIGNED, 2), reply(about('Second page'), 12));
      expect(accounts()).toEqual(['Second page']);
      expect(block().getByRole('tabpanel')).toHaveAttribute('aria-busy', 'false');
      expect(block().getByText('7–12 of 12')).toBeVisible();
      expect(button('Next page')).toHaveFocus();
      expect(button('Next page')).toHaveAttribute('aria-disabled', 'true');

      await user.keyboard('{Enter}');
      await settle();
      expect(router.url).toBe('/dashboard?queuePage=2');

      await user.click(button('Previous page'));
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));
      expect(router.url).toBe('/dashboard');
    });

    it('ends the range at the last item', async () => {
      const { answer } = await openAt('/dashboard?queue=pending-review&queuePage=2');

      await answer(page(PENDING, 2), reply(about('Seventh', 'Eighth'), 8));

      expect(block().getByText('7–8 of 8')).toBeVisible();
    });

    it('goes back to the page before', async () => {
      const { user, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));
      await user.click(button('Next page'));
      await answer(page(ASSIGNED, 2), reply(about('Second page'), 12));

      TestBed.inject(Location).back();
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      expect(accounts()).toEqual(['First page']);
    });

    it('shows the last page for one that is too high, without a step in the history', async () => {
      const { router, answer, http, settle } = await openAt('/dashboard?q=acme');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      await router.navigateByUrl('/dashboard?q=acme&queue=pending-review&queuePage=9#my-accounts');
      await answer(page(PENDING, 9), reply([], 8));
      await answer(page(PENDING, 2), reply(about('Last page'), 8));

      expect(accounts()).toEqual(['Last page']);
      await vi.waitFor(() =>
        expect(router.url).toBe('/dashboard?q=acme&queue=pending-review&queuePage=2#my-accounts'),
      );
      await settle();
      http.verify();

      TestBed.inject(Location).back();
      await vi.waitFor(() => expect(router.url).toBe('/dashboard?q=acme'));
    });

    it('shows only the newest result when requests overlap', async () => {
      const { user, http, answer, settle } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      await user.click(tab(/^Pending/));
      const slow = await vi.waitFor(() => http.expectOne(page(PENDING, 1)));
      await user.click(tab(/^Referrals/));
      await answer(page(REFERRALS, 1), reply(about('Referred'), 3));
      if (!slow.cancelled) reply(about('Late'), 8)(slow);
      await settle();

      expect(accounts()).toEqual(['Referred']);
    });

    it('returns to the visible page before the next one has arrived', async () => {
      const { user, http, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      await user.click(button('Next page'));
      const slow = await vi.waitFor(() => http.expectOne(page(ASSIGNED, 2)));
      await user.click(button('Previous page'));
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      expect(slow.cancelled).toBe(true);
      expect(accounts()).toEqual(['First page']);
    });
  });

  describe('states', () => {
    it('says that it is loading', async () => {
      await openAt('/dashboard');

      expect(block().getByRole('status')).toHaveTextContent('Loading work queue');
      expect(block().queryByRole('table')).not.toBeInTheDocument();
    });

    it.each([
      ['assigned', ASSIGNED, 'Nothing assigned to you'],
      ['pending-review', PENDING, 'Nothing to review'],
      ['referrals', REFERRALS, 'No referrals'],
    ])('says that the tab %s is empty', async (queue, filter, message) => {
      const { answer } = await openAt(`/dashboard?queue=${queue}`);

      await answer(page(filter, 1), reply([], 0));

      expect(block().getByRole('status')).toHaveTextContent(message);
      expect(block().queryByRole('table')).not.toBeInTheDocument();
      expect(block().queryByRole('navigation')).not.toBeInTheDocument();
    });

    it('says that the work could not be loaded, and tries the same page again', async () => {
      const { user, answer } = await openAt('/dashboard?queuePage=2', { answerCounts: false });
      for (const filter of [ASSIGNED, PENDING, REFERRALS]) {
        await answer(`api/workQueue?${filter}&_page=1&_limit=1`, broken);
      }
      await answer(page(ASSIGNED, 2), broken);
      expect(block().getByRole('status')).toHaveTextContent('Work queue could not be loaded');

      await user.click(button('Try again'));
      await answer(page(ASSIGNED, 2), reply(about('Second page'), 12));
      for (const [filter, total] of [
        [ASSIGNED, 12],
        [PENDING, 8],
        [REFERRALS, 3],
      ] as const) {
        await answer(`api/workQueue?${filter}&_page=1&_limit=1`, reply([samRequest], total));
      }

      expect(accounts()).toEqual(['Second page']);
      expect(tabNames()).toEqual(['Assigned to me (12)', 'Pending review (8)', 'Referrals (3)']);
    });

    it('keeps the keyboard focus inside the block when the focused button disappears', async () => {
      const { user, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply(about('First page'), 12));

      button('Next page').focus();
      await user.keyboard('{Enter}');
      await answer(page(ASSIGNED, 2), broken);

      expect(block().getByRole('tabpanel')).toHaveFocus();
    });
  });

  describe('row menu', () => {
    it('opens the account with the pointer', async () => {
      const { user, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply([samRequest], 12));

      await user.click(button('Actions for NAMEX Tech Solutions'));
      await user.click(screen.getByRole('menuitem', { name: 'Open account' }));

      expect(await screen.findByRole('heading', { name: 'Account page' })).toBeVisible();
      expect(TestBed.inject(Router).url).toBe('/accounts/102');
    });

    it.each(['{Enter}', ' '])('opens the account with the key "%s"', async (key) => {
      const { user, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply([samRequest], 12));

      button('Actions for NAMEX Tech Solutions').focus();
      await user.keyboard(key);
      expect(screen.getByRole('menuitem', { name: 'Open account' })).toHaveFocus();
      await user.keyboard(key);

      expect(await screen.findByRole('heading', { name: 'Account page' })).toBeVisible();
      expect(TestBed.inject(Router).url).toBe('/accounts/102');
    });

    it('returns the focus to its button when it closes with Escape', async () => {
      const { user, answer } = await openAt('/dashboard');
      await answer(page(ASSIGNED, 1), reply([samRequest], 12));

      await user.click(button('Actions for NAMEX Tech Solutions'));
      // The CDK reads `keyCode`, which user-event does not set and browsers do.
      fireEvent.keyDown(document.activeElement!, { key: 'Escape', keyCode: 27 });

      await vi.waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
      expect(button('Actions for NAMEX Tech Solutions')).toHaveFocus();
    });
  });
});
