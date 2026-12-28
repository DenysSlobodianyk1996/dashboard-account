import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, within } from '@testing-library/angular';

import {
  accounts,
  accountsUrl,
  block,
  button,
  named,
  openAt,
  reply,
} from './testing/open-my-accounts';

const popup = () => screen.queryByRole('dialog', { name: 'Filter accounts' });
const inPopup = () => within(screen.getByRole('dialog', { name: 'Filter accounts' }));
const checkbox = (name: string) => inPopup().getByRole('checkbox', { name });
const checked = () =>
  inPopup()
    .getAllByRole('checkbox', { checked: true })
    .map((box) => (box as HTMLInputElement).labels?.[0].textContent?.trim());

const BOTH_FILTERS = 'status=Active&appetite=High';

describe('Filter of My Accounts', () => {
  it('changes nothing before Apply, and then filters by every chosen value from the first page', async () => {
    const { user, router, http, answer } = await openAt('/dashboard?queue=referrals&page=2');
    await answer(accountsUrl({ page: 2 }), reply(named('Any account')));

    await user.click(button('Filter'));
    await user.click(checkbox('Under review'));
    await user.click(checkbox('High'));
    await user.click(checkbox('Cautious'));
    expect(router.url).toBe('/dashboard?queue=referrals&page=2');
    http.verify();
    await user.click(inPopup().getByRole('button', { name: 'Apply' }));
    await answer(
      accountsUrl({ query: 'status=Under%20Review&appetite=High&appetite=Cautious' }),
      reply(named('Match'), 1),
    );

    expect(accounts()).toEqual(['Match']);
    expect(router.url).toBe(
      '/dashboard?queue=referrals&status=under-review&appetite=high&appetite=cautious',
    );
    expect(popup()).not.toBeInTheDocument();
    expect(button('Filter (3)')).toHaveFocus();
  });

  it('is used with only the keyboard, and starts from the filters that are on', async () => {
    const { user, router, answer } = await openAt('/dashboard?status=active&appetite=high');
    await answer(accountsUrl({ query: BOTH_FILTERS }), reply(named('Match'), 1));

    button('Filter (2)').focus();
    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(checkbox('Active')).toHaveFocus());
    expect(checked()).toEqual(['Active', 'High']);
    await user.keyboard(' {Tab} {Enter}');

    await vi.waitFor(() => expect(router.url).toBe('/dashboard?status=under-review&appetite=high'));
  });

  it('forgets choices that were not applied', async () => {
    const { user, router } = await openAt('/dashboard?status=active');
    await user.click(button('Filter (1)'));
    await user.click(checkbox('High'));

    fireEvent.keyDown(document.activeElement!, { key: 'Escape', keyCode: 27 });
    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument());
    expect(button('Filter (1)')).toHaveFocus();
    await user.click(button('Filter (1)'));

    expect(checked()).toEqual(['Active']);
    expect(router.url).toBe('/dashboard?status=active');
  });

  it('is removed with Clear, which keeps the search', async () => {
    const { user, router } = await openAt('/dashboard?q=aon&status=active&appetite=high');
    await user.click(button('Filter (2)'));

    await user.click(inPopup().getByRole('button', { name: 'Clear' }));

    await vi.waitFor(() => expect(router.url).toBe('/dashboard?q=aon'));
    await vi.waitFor(() => expect(button('Filter')).toHaveFocus());
  });

  it('returns with Back and Forward', async () => {
    const { user, answer } = await openAt('/dashboard');
    await answer(accountsUrl(), reply(named('Any account')));
    await user.click(button('Filter'));
    await user.click(checkbox('Active'));
    await user.click(inPopup().getByRole('button', { name: 'Apply' }));
    await answer(accountsUrl({ query: 'status=Active' }), reply(named('Match'), 1));

    TestBed.inject(Location).back();
    await answer(accountsUrl(), reply(named('Any account')));
    expect(button('Filter')).toBeVisible();

    TestBed.inject(Location).forward();
    await answer(accountsUrl({ query: 'status=Active' }), reply(named('Match'), 1));
    expect(button('Filter (1)')).toBeVisible();
  });

  describe('active filters', () => {
    const activeFilters = () =>
      block()
        .queryAllByRole('button', { name: /^Remove filter/ })
        .map((chip) => chip.textContent?.trim());

    it('are shown only while there are any', async () => {
      const { router, settle } = await openAt('/dashboard?q=aon');
      expect(activeFilters()).toEqual([]);
      expect(block().queryByRole('button', { name: 'Clear all' })).not.toBeInTheDocument();

      await router.navigateByUrl('/dashboard?status=under-review&appetite=high');
      await settle();

      expect(activeFilters()).toEqual(['Status: Under review', 'Appetite: High']);
      expect(button('Clear all')).toBeVisible();
    });

    it('are removed one by one, and the focus moves to the next one or to Filter', async () => {
      const { user, router } = await openAt(
        '/dashboard?status=active&appetite=high&appetite=medium&page=2',
      );

      button('Remove filter Appetite: High').focus();
      await user.keyboard('{Enter}');
      await vi.waitFor(() => expect(router.url).toBe('/dashboard?status=active&appetite=medium'));
      await vi.waitFor(() => expect(button('Remove filter Appetite: Medium')).toHaveFocus());

      await user.keyboard('{Enter}');
      await vi.waitFor(() => expect(button('Remove filter Status: Active')).toHaveFocus());

      await user.keyboard('{Enter}');
      await vi.waitFor(() => expect(button('Filter')).toHaveFocus());
      expect(router.url).toBe('/dashboard');
    });

    it('are removed all together, which keeps the search', async () => {
      const { user, router } = await openAt('/dashboard?q=aon&status=active&appetite=high');

      await user.click(button('Clear all'));

      await vi.waitFor(() => expect(router.url).toBe('/dashboard?q=aon'));
      await vi.waitFor(() => expect(button('Filter')).toHaveFocus());
      expect(activeFilters()).toEqual([]);
    });
  });
});
