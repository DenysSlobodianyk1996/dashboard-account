import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../../testing/accounts';
import { block, broken, openAccount, policiesUrl, reply } from '../../testing/open-account';
import { cargo, liability, property, umbrella, workersComp } from '../../testing/policies';

const all = reply([cargo, liability, workersComp, property, umbrella]);
const ALL_LINES = ['Marine Cargo', 'General Liability', 'Workers Comp', 'Property', 'Umbrella'];

const openAt = (query: string, policies = all) => openAccount(maritime, { policies, query });

const table = () => block('Policies table');
const button = (name: string) => table().getByRole('button', { name });
const field = () => table().getByRole('searchbox', { name: 'Search policies' });
const lines = () =>
  [...document.querySelectorAll('app-policies-table .line')].map((line) =>
    line.textContent?.trim(),
  );
const total = () =>
  [...table().getByRole<HTMLTableRowElement>('row', { name: /Total/ }).cells].map(
    ({ textContent }) => textContent.trim(),
  );
const announced = () => screen.getByTestId('matching-policies').textContent?.trim();
const activeFilters = () =>
  table()
    .queryAllByRole('button', { name: /^Remove filter/ })
    .map((chip) => chip.textContent?.trim());
const popup = () => within(screen.getByRole('dialog', { name: 'Filter policies' }));
const checkbox = (name: string) => popup().getByRole('checkbox', { name });
const headings = () =>
  table()
    .queryAllByRole('rowheader')
    .filter((header) => header.getAttribute('scope') === 'rowgroup')
    .map((header) => header.textContent?.replace(/\s+/g, ' ').trim());

const ACCOUNT = '/accounts/104';

describe('Search of the policies table', () => {
  it('finds policies once the typing pauses, with their total, and leaves the other blocks alone', async () => {
    const { user, router } = await openAt('');
    expect(announced()).toBe('5 policies');

    await user.type(field(), 'pending');
    expect(lines()).toEqual(ALL_LINES);
    await vi.waitFor(() => expect(lines()).toEqual(['Workers Comp', 'Property']));

    expect(router.url).toBe(`${ACCOUNT}?policySearch=pending`);
    expect(total()).toEqual([
      '',
      'Total (2)',
      '$0',
      '$0',
      '$73,500',
      '$75,000',
      '$139,830',
      'N/A',
      'N/A',
      '',
    ]);
    expect(announced()).toBe('2 policies match');
    expect(field()).toHaveFocus();
    expect(block('Policies').getAllByRole('listitem')).toHaveLength(5);
    expect(block('Exposure Distribution').getAllByRole('listitem')).toHaveLength(5);
  });

  it('says that nothing matches, and clears the search and filters without losing the focus', async () => {
    const { user, router } = await openAt(
      '?policySearch=marine&policyStatus=pending&policyLine=marine-cargo&policyGroup=status',
    );
    expect(table().getByRole('status')).toHaveTextContent('No policies match');
    expect(table().queryByRole('table')).not.toBeInTheDocument();
    expect(announced()).toBe('');

    button('Clear filters').focus();
    await user.keyboard('{Enter}');

    await vi.waitFor(() => expect(router.url).toBe(`${ACCOUNT}?policyGroup=status`));
    await vi.waitFor(() => expect(lines()).toHaveLength(5));
    expect(field()).toHaveValue('');
    expect(screen.getByRole('region', { name: 'Policies table' })).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it('says that the account has no policies, whatever is searched', async () => {
    await openAt('?policySearch=marine', reply([]));

    expect(table().getByRole('status')).toHaveTextContent('No policies yet');
  });

  it('returns with Back and Forward', async () => {
    const { user, router } = await openAt('');
    await user.type(field(), 'cargo{Enter}');
    await vi.waitFor(() => expect(lines()).toEqual(['Marine Cargo']));

    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(lines()).toEqual(ALL_LINES));
    expect(field()).toHaveValue('');
    expect(router.url).toBe(ACCOUNT);

    TestBed.inject(Location).forward();
    await vi.waitFor(() => expect(lines()).toEqual(['Marine Cargo']));
    expect(field()).toHaveValue('cargo');
  });

  it('does not search the next account for what was typed for this one', async () => {
    const { user, router, goTo } = await openAt('');

    await user.type(field(), 'cargo');
    await goTo(atlas, { policies: reply([liability]) });
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(router.url).toBe('/accounts/112');
    expect(field()).toHaveValue('');
    expect(lines()).toEqual(['General Liability']);
  });
});

describe('Filter of the policies table', () => {
  it('offers each status, and only the lines that the account has', async () => {
    const { user } = await openAt('', reply([umbrella, cargo, { ...cargo, id: 1 }]));

    await user.click(button('Filter'));

    expect(
      popup()
        .getAllByRole('checkbox')
        .map((box) => (box as HTMLInputElement).labels?.[0].textContent?.trim()),
    ).toEqual(['Active', 'Pending', 'Marine Cargo', 'Umbrella']);
  });

  it('narrows the table by both groups after Apply, and keeps the search', async () => {
    const { user, router } = await openAt('?policySearch=r');

    await user.click(button('Filter'));
    await user.click(checkbox('Active'));
    await user.click(checkbox('Marine Cargo'));
    await user.click(checkbox('Workers Comp'));
    await user.click(popup().getByRole('button', { name: 'Apply' }));

    await vi.waitFor(() => expect(lines()).toEqual(['Marine Cargo']));
    expect(total()[1]).toBe('Total (1)');
    expect(router.url).toBe(
      `${ACCOUNT}?policySearch=r&policyStatus=active&policyLine=marine-cargo&policyLine=workers-comp`,
    );
    expect(activeFilters()).toEqual(['Status: Active', 'Line: Marine Cargo', 'Line: Workers Comp']);
    expect(announced()).toBe('1 policy matches');
    expect(button('Filter (3)')).toHaveFocus();
  });

  it('is removed one by one or all together, and the focus moves on', async () => {
    const { user, router } = await openAt(
      '?policyStatus=active&policyLine=umbrella&policyLine=marine-cargo',
    );
    expect(lines()).toEqual(['Marine Cargo', 'Umbrella']);

    button('Remove filter Line: Marine Cargo').focus();
    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(lines()).toEqual(['Umbrella']));
    await vi.waitFor(() => expect(button('Remove filter Line: Umbrella')).toHaveFocus());

    await user.click(button('Clear all'));
    await vi.waitFor(() => expect(router.url).toBe(ACCOUNT));
    await vi.waitFor(() => expect(button('Filter')).toHaveFocus());
    expect(lines()).toEqual(ALL_LINES);
  });

  it('ignores a line that the account does not have', async () => {
    await openAt('?policyLine=cyber-liability&policyStatus=expired');

    expect(lines()).toEqual(ALL_LINES);
    expect(activeFilters()).toEqual([]);
    expect(announced()).toBe('5 policies');
  });

  it('keeps the lines in the address while it does not know those of the account', async () => {
    const { user, router, answer } = await openAt('?policyLine=umbrella', broken);

    await user.click(button('Filter'));
    await user.click(checkbox('Active'));
    await user.click(popup().getByRole('button', { name: 'Apply' }));
    await vi.waitFor(() =>
      expect(router.url).toBe(`${ACCOUNT}?policyLine=umbrella&policyStatus=active`),
    );
    await user.click(button('Try again'));
    await answer(policiesUrl(maritime), all);

    expect(lines()).toEqual(['Umbrella']);
  });
});

describe('Group of the policies table', () => {
  it('has a heading with the number of policies for each group, and one total', async () => {
    const { user, router } = await openAt('?policySearch=l');
    expect(headings()).toEqual([]);

    await user.click(button('Group'));
    expect(
      screen.getAllByRole('menuitemradio').map(({ textContent }) => textContent?.trim()),
    ).toEqual(['No grouping', 'Status', 'Line']);
    await user.click(screen.getByRole('menuitemradio', { name: 'Status' }));

    await vi.waitFor(() => expect(router.url).toBe(`${ACCOUNT}?policySearch=l&policyGroup=status`));
    await vi.waitFor(() => expect(headings()).toEqual(['Active 2 policies']));
    expect(total()[1]).toBe('Total (2)');
    expect(button('Group')).toHaveFocus();
  });

  it('is restored from the address', async () => {
    await openAt('?policyGroup=line-of-business&policyStatus=pending');

    expect(headings()).toEqual(['Property 1 policy', 'Workers Comp 1 policy']);
    expect(lines()).toEqual(['Property', 'Workers Comp']);
  });
});
