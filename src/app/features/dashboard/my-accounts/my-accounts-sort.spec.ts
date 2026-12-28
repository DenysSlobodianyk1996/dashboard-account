import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';

import {
  accounts,
  accountsUrl,
  block,
  button,
  named,
  openAt,
  reply,
} from './testing/open-my-accounts';

const popup = () => screen.queryByRole('dialog', { name: 'Sort accounts' });
const inPopup = () => within(screen.getByRole('dialog', { name: 'Sort accounts' }));
const radio = (name: string) => inPopup().getByRole('radio', { name });
const press = (name: string) => inPopup().getByRole('button', { name });
const sortedHeaders = () =>
  block()
    .getAllByRole('columnheader')
    .filter((header) => header.hasAttribute('aria-sort'))
    .map((header) => [header.textContent?.trim(), header.getAttribute('aria-sort')]);

describe('Sort of My Accounts', () => {
  it.each([
    ['Renewal date', 'renewalDate', 'renewal-date'],
    ['Premium', 'premium', 'premium'],
    ['Loss ratio', 'lossRatio', 'loss-ratio'],
    ['Triage', 'triageScore', 'triage-score'],
  ])('sorts by %s, ascending at first', async (label, field, inAddress) => {
    const { user, router, answer } = await openAt('/dashboard?page=2');
    await answer(accountsUrl({ page: 2 }), reply(named('Any account')));
    expect(sortedHeaders()).toEqual([]);

    await user.click(button('Sort'));
    expect(radio('Ascending')).toBeChecked();
    await user.click(radio(label));
    expect(router.url).toBe('/dashboard?page=2');
    await user.click(press('Apply'));
    await answer(
      accountsUrl({ query: `_sort=${field}&_order=asc` }),
      reply(named('Smallest account')),
    );

    expect(router.url).toBe(`/dashboard?sort=${inAddress}`);
    expect(accounts()).toEqual(['Smallest account']);
    expect(sortedHeaders()).toEqual([[label, 'ascending']]);
    expect(popup()).not.toBeInTheDocument();
    expect(button('Sort')).toHaveFocus();
  });

  it('starts from the current sort, and changes only its order', async () => {
    const { user, router, answer } = await openAt('/dashboard?sort=premium');
    await answer(accountsUrl({ query: '_sort=premium&_order=asc' }), reply(named('Smallest')));

    await user.click(button('Sort'));
    await vi.waitFor(() => expect(radio('Premium')).toHaveFocus());
    expect(radio('Premium')).toBeChecked();
    await user.click(radio('Descending'));
    await user.click(press('Apply'));
    await answer(accountsUrl({ query: '_sort=premium&_order=desc' }), reply(named('Largest')));

    expect(router.url).toBe('/dashboard?sort=premium&order=desc');
    expect(sortedHeaders()).toEqual([['Premium', 'descending']]);
  });

  it('asks what to sort by when only the order is chosen', async () => {
    const { user, router } = await openAt('/dashboard');
    await user.click(button('Sort'));
    await vi.waitFor(() => expect(radio('Renewal date')).toHaveFocus());

    await user.click(radio('Descending'));
    await user.click(press('Apply'));

    expect(popup()).toBeInTheDocument();
    expect(radio('Renewal date')).toBeInvalid();
    expect(router.url).toBe('/dashboard');
  });

  it('returns to the original order with Clear, and with Back', async () => {
    const { user, answer } = await openAt('/dashboard?sort=premium&order=desc');
    await answer(accountsUrl({ query: '_sort=premium&_order=desc' }), reply(named('Largest')));

    await user.click(button('Sort'));
    await user.click(press('Clear'));
    await answer(accountsUrl(), reply(named('First')));
    expect(accounts()).toEqual(['First']);

    TestBed.inject(Location).back();
    await answer(accountsUrl({ query: '_sort=premium&_order=desc' }), reply(named('Largest')));
    expect(accounts()).toEqual(['Largest']);
  });
});
