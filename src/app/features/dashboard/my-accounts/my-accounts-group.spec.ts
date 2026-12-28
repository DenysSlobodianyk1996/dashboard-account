import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, within } from '@testing-library/angular';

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

const account = (name: string, fields: Partial<typeof namex>) => ({
  ...namex,
  ...fields,
  id: name.charCodeAt(0),
  name,
});

/** The request for the count of one group needs no more than one account. */
const countUrl = (query: string, search = '') => accountsUrl({ size: 1, query, search });

/** The heading of each group on the page, with the names of its accounts. */
const groups = () =>
  block()
    .getAllByRole('rowgroup')
    .slice(1) // The column headers.
    .map((group) => ({
      heading: group
        .querySelector('th[scope="rowgroup"]')
        ?.textContent?.replace(/\s+/g, ' ')
        .trim(),
      accounts: [...group.querySelectorAll('a')].map((link) => link.textContent?.trim()),
    }));

const menu = () => screen.queryByRole('menu', { name: 'Group accounts' });
const choices = () =>
  within(screen.getByRole('menu', { name: 'Group accounts' }))
    .getAllByRole('menuitemradio')
    .map((choice) => [choice.textContent?.trim(), choice.getAttribute('aria-checked') === 'true']);
const choice = (name: string) => screen.getByRole('menuitemradio', { name });

describe('Group of My Accounts', () => {
  it('has a heading for each group, with the number of its accounts on all pages', async () => {
    const { answer } = await openAt('/dashboard?group=broker');

    await answer(
      accountsUrl({ query: '_sort=broker&_order=asc' }),
      reply([
        account('Alliance', { broker: 'Aon Risk' }),
        account('GreenField', { broker: 'Aon Risk' }),
        account('Maritime', { broker: 'Marsh McLennan' }),
      ]),
    );
    await answer(countUrl('broker=Aon%20Risk'), reply([], 4));
    await answer(countUrl('broker=Marsh%20McLennan'), reply([], 1));

    expect(groups()).toEqual([
      { heading: 'Aon Risk 4 accounts', accounts: ['Alliance', 'GreenField'] },
      { heading: 'Marsh McLennan 1 account', accounts: ['Maritime'] },
    ]);
  });

  it('applies the search and filters to the groups and their counts, and sorts inside a group', async () => {
    const { answer } = await openAt(
      '/dashboard?q=aon&status=active&status=under-review&appetite=high&sort=premium&order=desc&group=status',
    );

    await answer(
      accountsUrl({
        search: 'aon',
        query:
          'status=Active&status=Under%20Review&appetite=High&_sort=status,premium&_order=asc,desc',
      }),
      reply([account('BlueRiver', {}), account('GreenField', { status: 'Under Review' })], 5),
    );
    await answer(countUrl('status=Active&appetite=High', 'aon'), reply([], 3));
    await answer(countUrl('status=Under%20Review&appetite=High', 'aon'), reply([], 2));

    expect(groups()).toEqual([
      { heading: 'Active 3 accounts', accounts: ['BlueRiver'] },
      { heading: 'Under review 2 accounts', accounts: ['GreenField'] },
    ]);
  });

  it('repeats the heading of a group that continues on the next page', async () => {
    const { user, answer } = await openAt('/dashboard?group=line-of-business');
    const query = '_sort=lob&_order=asc';
    const cargo = { lob: 'Marine Cargo' };
    await answer(accountsUrl({ query }), reply([account('Atlas', cargo)], 5));
    await answer(countUrl('lob=Marine%20Cargo'), reply([], 5));
    expect(groups()).toEqual([{ heading: 'Marine Cargo 5 accounts', accounts: ['Atlas'] }]);

    await user.click(button('Next page'));
    await answer(accountsUrl({ page: 2, query }), reply([account('Maritime', cargo)], 5));
    await answer(countUrl('lob=Marine%20Cargo'), reply([], 5));

    expect(groups()).toEqual([{ heading: 'Marine Cargo 5 accounts', accounts: ['Maritime'] }]);
  });

  it('has no headings when nothing matches', async () => {
    const { answer, http } = await openAt('/dashboard?q=nobody&group=broker');

    await answer(accountsUrl({ search: 'nobody', query: '_sort=broker&_order=asc' }), reply([], 0));

    http.verify();
    expect(block().getByText('No accounts match')).toBeVisible();
  });

  it('keeps the old rows with their counts until the new rows and all their counts are there', async () => {
    const { router, answer, settle } = await openAt('/dashboard?group=broker');
    const query = '_sort=broker&_order=asc';
    const before = [{ heading: 'Aon Risk 4 accounts', accounts: ['Alliance'] }];
    await answer(accountsUrl({ query }), reply([account('Alliance', { broker: 'Aon Risk' })]));
    await answer(countUrl('broker=Aon%20Risk'), reply([], 4));
    expect(groups()).toEqual(before);

    await router.navigateByUrl('/dashboard?group=broker&status=active');
    await settle();
    expect(groups()).toEqual(before);
    await answer(
      accountsUrl({ query: `status=Active&${query}` }),
      reply([
        account('BlueRiver', { broker: 'Aon Risk' }),
        account('Maritime', { broker: 'Marsh McLennan' }),
      ]),
    );
    await answer(countUrl('status=Active&broker=Aon%20Risk'), reply([], 2));
    expect(groups()).toEqual(before);
    await answer(countUrl('status=Active&broker=Marsh%20McLennan'), reply([], 1));

    expect(groups()).toEqual([
      { heading: 'Aon Risk 2 accounts', accounts: ['BlueRiver'] },
      { heading: 'Marsh McLennan 1 account', accounts: ['Maritime'] },
    ]);
  });

  it('forgets the counts of a view that has been left', async () => {
    const { router, http, answer } = await openAt('/dashboard?group=broker');
    await answer(accountsUrl({ query: '_sort=broker&_order=asc' }), reply(named('Old')));
    const oldCount = await vi.waitFor(() => http.expectOne(countUrl('broker=Willis%20Towers')));

    await router.navigateByUrl('/dashboard');
    await answer(accountsUrl(), reply(named('New')));

    expect(oldCount.cancelled).toBe(true);
    expect(groups()).toEqual([{ heading: undefined, accounts: ['New'] }]);
  });

  it('says that the accounts could not be loaded when a count is missing, and tries again', async () => {
    const { user, answer } = await openAt('/dashboard?group=broker');
    const rows = accountsUrl({ query: '_sort=broker&_order=asc' });
    await answer(rows, reply(named('Any account')));
    await answer(countUrl('broker=Willis%20Towers'), broken);
    expect(block().getByRole('status')).toHaveTextContent('Accounts could not be loaded');
    expect(block().queryByRole('table')).not.toBeInTheDocument();

    await user.click(button('Try again'));
    await answer(rows, reply(named('Any account')));
    await answer(countUrl('broker=Willis%20Towers'), reply([], 3));

    expect(groups()).toEqual([{ heading: 'Willis Towers 3 accounts', accounts: ['Any account'] }]);
  });

  describe('menu', () => {
    it('applies a choice at once, from the first page, and keeps the rest of the view', async () => {
      const { user, router, answer } = await openAt(
        '/dashboard?queue=referrals&status=active&sort=premium&page=2',
      );
      await answer(
        accountsUrl({ page: 2, query: 'status=Active&_sort=premium&_order=asc' }),
        reply(named('Any account')),
      );

      await user.click(button('Group'));
      expect(choices()).toEqual([
        ['No grouping', true],
        ['Status', false],
        ['Broker', false],
        ['Line', false],
      ]);
      await user.click(choice('Line'));
      await answer(
        accountsUrl({ query: 'status=Active&_sort=lob,premium&_order=asc,asc' }),
        reply([account('Maritime', { lob: 'Marine Cargo' })]),
      );
      await answer(countUrl('status=Active&lob=Marine%20Cargo'), reply([], 1));

      expect(groups()).toEqual([{ heading: 'Marine Cargo 1 account', accounts: ['Maritime'] }]);
      expect(router.url).toBe(
        '/dashboard?queue=referrals&status=active&sort=premium&group=line-of-business',
      );
      expect(menu()).not.toBeInTheDocument();
      expect(button('Group')).toHaveFocus();
    });

    it('is used with only the keyboard', async () => {
      const { user, router } = await openAt('/dashboard?group=status');

      button('Group').focus();
      await user.keyboard('{Enter}');
      await vi.waitFor(() => expect(choice('No grouping')).toHaveFocus());
      expect(choice('Status')).toBeChecked();
      // The CDK reads the old `keyCode`, which user-event leaves out for arrow keys.
      const arrowDown = { key: 'ArrowDown', keyCode: 40 };
      fireEvent.keyDown(choice('No grouping'), arrowDown);
      fireEvent.keyDown(choice('Status'), arrowDown);
      expect(choice('Broker')).toHaveFocus();
      await user.keyboard('{Enter}');

      await vi.waitFor(() => expect(router.url).toBe('/dashboard?group=broker'));
      expect(button('Group')).toHaveFocus();
    });

    it('stays on the page when the current grouping is chosen again', async () => {
      const { user, router, settle } = await openAt('/dashboard?group=broker&page=2');

      await user.click(button('Group'));
      await user.click(choice('Broker'));
      await settle();

      expect(menu()).not.toBeInTheDocument();
      expect(router.url).toBe('/dashboard?group=broker&page=2');
    });

    it('removes the grouping, which returns with Back', async () => {
      const { user, router, answer } = await openAt('/dashboard?group=broker');
      const rows = accountsUrl({ query: '_sort=broker&_order=asc' });
      await answer(rows, reply([], 0));

      await user.click(button('Group'));
      await user.click(choice('No grouping'));
      await answer(accountsUrl(), reply(named('First')));
      expect(router.url).toBe('/dashboard');
      expect(accounts()).toEqual(['First']);

      TestBed.inject(Location).back();
      await answer(rows, reply(named('First')));
      await answer(countUrl('broker=Willis%20Towers'), reply([], 3));
      expect(groups()).toEqual([{ heading: 'Willis Towers 3 accounts', accounts: ['First'] }]);
      await user.click(button('Group'));
      expect(choice('Broker')).toBeChecked();
    });
  });
});
