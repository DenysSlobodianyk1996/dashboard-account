import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';

import {
  accounts,
  accountsUrl,
  block,
  button,
  named,
  openAt as openMyAccountsAt,
  reply,
} from './testing/open-my-accounts';

const openAt = (url: string) => openMyAccountsAt(url, { header: true });

const headerField = () => screen.getByRole('searchbox', { name: 'Search the workbench' });
const ownField = () => screen.getByRole('searchbox', { name: 'Search my accounts' });
const texts = () => [headerField(), ownField()].map((field) => (field as HTMLInputElement).value);
/** Longer than the pause in the typing that the address waits for. */
const pause = () => new Promise((resolve) => setTimeout(resolve, 400));

describe('Search of My Accounts and the header', () => {
  it('shows the same text in both fields on every keystroke', async () => {
    const { user, router } = await openAt('/dashboard');

    await user.type(ownField(), 'ao');
    expect(texts()).toEqual(['ao', 'ao']);
    expect(router.url).toBe('/dashboard');
    await user.type(headerField(), 'n');
    expect(texts()).toEqual(['aon', 'aon']);
    await user.type(headerField(), '{Backspace}');
    expect(texts()).toEqual(['ao', 'ao']);
  });

  it('finds the accounts once the typing pauses, from the first page, without moving the focus', async () => {
    const { user, router, http, answer } = await openAt('/dashboard?queue=referrals&page=2');
    await answer(accountsUrl({ page: 2 }), reply(named('Any account')));

    await user.type(headerField(), ' aon ');
    http.expectNone(({ params }) => params.has('q'));
    await answer(accountsUrl({ search: 'aon' }), reply(named('Found account'), 1));

    expect(accounts()).toEqual(['Found account']);
    expect(router.url).toBe('/dashboard?queue=referrals&q=aon');
    // The spaces may be the start of the next word.
    expect(texts()).toEqual([' aon ', ' aon ']);
    expect(headerField()).toHaveFocus();
  });

  it('keeps newer typing when the address changes late', async () => {
    const { user, router } = await openAt('/dashboard');

    await user.type(ownField(), 'ao');
    const late = router.navigateByUrl('/dashboard?q=a');
    await user.type(ownField(), 'n');
    await late;

    expect(texts()).toEqual(['aon', 'aon']);
    await vi.waitFor(() => expect(router.url).toBe('/dashboard?q=aon'));
  });

  it('shows only the result of the newest search', async () => {
    const { user, http, answer } = await openAt('/dashboard');
    await answer(accountsUrl(), reply(named('Any account')));

    await user.type(ownField(), 'a');
    const older = await vi.waitFor(() => http.expectOne(accountsUrl({ search: 'a' })));
    await user.type(ownField(), 'o');
    const newer = await vi.waitFor(() => http.expectOne(accountsUrl({ search: 'ao' })));

    expect(older.cancelled).toBe(true);
    expect(accounts()).toEqual(['Any account']);
    reply(named('Newest'), 1)(newer);
    await vi.waitFor(() => expect(accounts()).toEqual(['Newest']));
  });

  it('adds one step to the history for one search, however often the typing pauses', async () => {
    const { user, router } = await openAt('/dashboard?queue=referrals');

    await user.type(ownField(), 'a');
    await vi.waitFor(() => expect(router.url).toBe('/dashboard?queue=referrals&q=a'));
    await user.type(ownField(), 'on');
    await vi.waitFor(() => expect(router.url).toBe('/dashboard?queue=referrals&q=aon'));
    await user.keyboard('{Enter}');
    await user.clear(ownField());
    await user.type(ownField(), 'marsh{Enter}');
    await vi.waitFor(() => expect(router.url).toBe('/dashboard?queue=referrals&q=marsh'));

    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(texts()).toEqual(['aon', 'aon']));
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(texts()).toEqual(['', '']));
    expect(router.url).toBe('/dashboard?queue=referrals');
    TestBed.inject(Location).forward();
    await vi.waitFor(() => expect(texts()).toEqual(['aon', 'aon']));
  });

  it('drops typing that is not searched yet when the user goes back', async () => {
    const { user, router } = await openAt('/dashboard?q=first');
    await router.navigateByUrl('/dashboard?q=second');

    await user.type(ownField(), '!');
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(texts()).toEqual(['first', 'first']));
    await pause();

    expect(texts()).toEqual(['first', 'first']);
    expect(router.url).toBe('/dashboard?q=first');
  });

  it('keeps the page when the text ends as it was', async () => {
    const { user, router, answer } = await openAt('/dashboard?page=2');
    await answer(accountsUrl({ page: 2 }), reply(named('Second page')));

    await user.type(ownField(), 'a{Backspace}');
    await pause();

    expect(router.url).toBe('/dashboard?page=2');
  });

  it('does not lose the last letters when another control is used at once', async () => {
    const { user, router, answer } = await openAt('/dashboard?page=2');
    await answer(accountsUrl({ page: 2 }), reply(named('Second page')));

    await user.type(ownField(), 'aon');
    await user.click(button('New'));

    await vi.waitFor(() => expect(router.url).toBe('/dashboard?q=aon'));
  });

  it('does not pull the user back from a page opened while the search waits', async () => {
    const { user, router } = await openAt('/dashboard');

    await user.type(ownField(), 'aon');
    await router.navigateByUrl('/accounts/105');
    await pause();

    expect(router.url).toBe('/accounts/105');
    expect(headerField()).toHaveValue('');
  });

  it('moves to My Accounts when Enter is pressed in the header', async () => {
    const { user, router } = await openAt('/dashboard?queue=referrals&page=2');

    await user.type(headerField(), ' aon {Enter}');

    await vi.waitFor(() => expect(router.url).toBe('/dashboard?queue=referrals&q=aon#my-accounts'));
    expect(texts()).toEqual(['aon', 'aon']);
  });

  it('waits for Enter on an account page, and then moves to My Accounts', async () => {
    const { user, router, answer } = await openAt('/accounts/105');

    await user.type(headerField(), 'aon');
    await pause();
    expect(router.url).toBe('/accounts/105');
    await user.keyboard('{Enter}');
    await answer(accountsUrl({ search: 'aon' }), reply(named('Found account'), 1));

    expect(router.url).toBe('/dashboard?q=aon#my-accounts');
    expect(texts()).toEqual(['aon', 'aon']);
    expect(accounts()).toEqual(['Found account']);
  });

  it('restores the search from the address', async () => {
    const { answer } = await openAt('/dashboard?q=aon');

    await answer(accountsUrl({ search: 'aon' }), reply(named('Found account'), 1));

    expect(texts()).toEqual(['aon', 'aon']);
    expect(block().getByText('1–1 of 1')).toBeVisible();
  });
});
