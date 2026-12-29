import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from '../testing/accounts';
import { messages, quote, submission } from '../testing/messages';
import { block, openAccount, reply } from '../testing/open-account';
import { cargo, property } from '../testing/policies';

const all = reply(messages);
const ALL_SUBJECTS = ['Policy Renewal', 'New Quote Request', 'Fwd: New Submission', 'New Business'];

const openAt = (query: string, shown = all) =>
  openAccount(maritime, { messages: shown, policies: reply([cargo, property]), query });

const communication = () => block('Communication');
const table = () => block('Policies table');
const button = (name: string) => communication().getByRole('button', { name });
const field = () => communication().getByRole('searchbox', { name: 'Search messages' });
const card = (name: string) => communication().getByRole('article', { name });
const subjects = () =>
  communication()
    .queryAllByRole('article')
    .map((article) => within(article).getByRole('heading').textContent);
const announced = () => screen.getByTestId('matching-messages').textContent?.trim();
const activeFilters = () =>
  communication()
    .queryAllByRole('button', { name: /^Remove filter/ })
    .map((chip) => chip.textContent?.trim());
const popup = () => within(screen.getByRole('dialog', { name: 'Filter messages' }));
const checkbox = (name: string) => popup().getByRole('checkbox', { name });

const ACCOUNT = '/accounts/104';

describe('Search of the messages', () => {
  it('finds messages once the typing pauses, and leaves the policies table alone', async () => {
    const { user, router } = await openAt('?policySearch=cargo');
    expect(announced()).toBe('4 messages');

    await user.type(field(), 'chen');
    expect(subjects()).toEqual(ALL_SUBJECTS);
    await vi.waitFor(() => expect(subjects()).toEqual(['New Quote Request']));

    expect(router.url).toBe(`${ACCOUNT}?policySearch=cargo&messageSearch=chen`);
    expect(announced()).toBe('1 message matches');
    expect(field()).toHaveFocus();
    expect(table().getByRole('searchbox')).toHaveValue('cargo');
    expect(table().getByText('Total (1)')).toBeVisible();
  });

  it('says that nothing matches, and clears the search and filters without losing the focus', async () => {
    const { user, router } = await openAt(
      '?messageSearch=chen&messageStatus=read&messageAttachments=at-least-one&messageGroup=sender&policyStatus=active',
    );
    expect(communication().getByRole('status')).toHaveTextContent('No messages match');
    expect(subjects()).toEqual([]);
    expect(announced()).toBe('');

    button('Clear filters').focus();
    await user.keyboard('{Enter}');

    await vi.waitFor(() => expect(subjects()).toHaveLength(4));
    expect(router.url).toBe(`${ACCOUNT}?messageGroup=sender&policyStatus=active`);
    expect(field()).toHaveValue('');
    expect(screen.getByRole('region', { name: 'Communication' })).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it('says that the account has no messages, whatever is searched', async () => {
    await openAt('?messageSearch=chen', reply([]));

    expect(communication().getByRole('status')).toHaveTextContent('No messages yet');
    expect(announced()).toBe('');
  });

  it('returns with Back and Forward', async () => {
    const { user, router } = await openAt('');
    await user.type(field(), 'chen{Enter}');
    await vi.waitFor(() => expect(subjects()).toEqual(['New Quote Request']));

    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(subjects()).toEqual(ALL_SUBJECTS));
    expect(field()).toHaveValue('');
    expect(router.url).toBe(ACCOUNT);

    TestBed.inject(Location).forward();
    await vi.waitFor(() => expect(subjects()).toEqual(['New Quote Request']));
    expect(field()).toHaveValue('chen');
  });

  it('does not search the next account for what was typed for this one', async () => {
    const { user, router, goTo } = await openAt('');

    await user.type(field(), 'chen');
    await goTo(atlas, { messages: all });
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(router.url).toBe('/accounts/112');
    expect(field()).toHaveValue('');
    expect(subjects()).toEqual(ALL_SUBJECTS);
  });

  it('keeps which message is the newest of the account', async () => {
    await openAt('?messageSearch=submission');

    // The first one shown is still cut, and so offers its reply.
    expect(
      within(card('Fwd: New Submission')).getByRole('button', { name: /^Show more/ }),
    ).toBeVisible();
  });
});

describe('Filter of the messages', () => {
  it('narrows the messages by both groups after Apply, and keeps the search', async () => {
    const { user, router } = await openAt('?messageSearch=new');

    await user.click(button('Filter'));
    expect(
      popup()
        .getAllByRole('checkbox')
        .map((box) => (box as HTMLInputElement).labels?.[0].textContent?.trim()),
    ).toEqual(['New', 'Responded', 'Read', 'At least one']);
    await user.click(checkbox('Responded'));
    await user.click(checkbox('Read'));
    await user.click(checkbox('At least one'));
    await user.click(popup().getByRole('button', { name: 'Apply' }));

    await vi.waitFor(() => expect(subjects()).toEqual(['New Business']));
    expect(router.url).toBe(
      `${ACCOUNT}?messageSearch=new&messageStatus=responded&messageStatus=read&messageAttachments=at-least-one`,
    );
    expect(activeFilters()).toEqual([
      'Status: Responded',
      'Status: Read',
      'Attachments: At least one',
    ]);
    expect(announced()).toBe('1 message matches');
    expect(button('Filter (3)')).toHaveFocus();
  });

  it('is removed one by one or all together, and the focus moves on', async () => {
    const { user, router } = await openAt(
      '?messageStatus=new&messageStatus=read&messageAttachments=at-least-one&policyStatus=pending',
    );
    expect(announced()).toBe('3 messages match');

    button('Remove filter Status: New').focus();
    await user.keyboard('{Enter}');
    await vi.waitFor(() => expect(subjects()).toEqual(['New Business']));
    await vi.waitFor(() => expect(button('Remove filter Status: Read')).toHaveFocus());

    await user.click(button('Clear all'));
    await vi.waitFor(() => expect(router.url).toBe(`${ACCOUNT}?policyStatus=pending`));
    await vi.waitFor(() => expect(button('Filter')).toHaveFocus());
    expect(subjects()).toEqual(ALL_SUBJECTS);
  });

  it('ignores unknown values in the address', async () => {
    await openAt('?messageStatus=active&messageAttachments=none&messageGroup=subject');

    expect(subjects()).toEqual(ALL_SUBJECTS);
    expect(activeFilters()).toEqual([]);
    expect(announced()).toBe('4 messages');
  });

  it('moves the focus to the block when it hides the message that had it', async () => {
    const { user } = await openAt('?messageStatus=responded');
    await user.click(button('Clear all'));
    await vi.waitFor(() => expect(subjects()).toHaveLength(4));
    card(quote.subject).focus();

    TestBed.inject(Location).back();

    await vi.waitFor(() => expect(subjects()).toEqual(['Fwd: New Submission']));
    expect(screen.getByRole('region', { name: 'Communication' })).toHaveFocus();
  });

  it('keeps the focus in the block when it hides every message', async () => {
    const { user } = await openAt('?messageStatus=read', reply([quote]));
    await user.click(button('Clear all'));
    await vi.waitFor(() => expect(subjects()).toHaveLength(1));
    card(quote.subject).focus();

    TestBed.inject(Location).back();

    await vi.waitFor(() => expect(subjects()).toEqual([]));
    expect(screen.getByRole('region', { name: 'Communication' })).toContainElement(
      document.activeElement as HTMLElement,
    );
  });
});

describe('Group of the messages', () => {
  const groups = () =>
    communication()
      .getAllByRole('heading', { level: 3 })
      .map(({ textContent }) => textContent?.replace(/\s+/g, ' ').trim());

  it('has a heading with the number of messages for each status', async () => {
    const { user, router } = await openAt('?messageAttachments=at-least-one');

    await user.click(button('Group'));
    expect(
      screen.getAllByRole('menuitemradio').map(({ textContent }) => textContent?.trim()),
    ).toEqual(['No grouping', 'Status', 'Sender']);
    await user.click(screen.getByRole('menuitemradio', { name: 'Status' }));

    await vi.waitFor(() => expect(groups()).toEqual(['New 2 messages', 'Read 1 message']));
    expect(router.url).toBe(`${ACCOUNT}?messageAttachments=at-least-one&messageGroup=status`);
    expect(button('Group')).toHaveFocus();
    expect(announced()).toBe('3 messages match');
    expect(communication().getAllByRole('heading', { level: 4 })).toHaveLength(3);
  });

  it('is restored from the address, with the senders by name', async () => {
    await openAt('?messageGroup=sender&messageStatus=new&messageStatus=read');

    expect(groups()).toEqual([
      'Isabel Kreller 1 message',
      'Michael Roberts 1 message',
      'Sarah Chen 1 message',
    ]);
    expect(subjects()).toEqual(['New Business', 'Policy Renewal', 'New Quote Request']);
  });

  it('keeps an open message open, and the focus on its button, when the message moves', async () => {
    const { user } = await openAt('?messageGroup=status');
    await user.click(button('Group'));
    await user.click(screen.getByRole('menuitemradio', { name: 'No grouping' }));
    await vi.waitFor(() =>
      expect(communication().queryAllByRole('heading', { level: 4 })).toEqual([]),
    );
    const moved = card(submission.subject);
    await user.click(within(moved).getByRole('button', { name: /^Show more/ }));

    TestBed.inject(Location).back();

    await vi.waitFor(() => expect(groups()).toHaveLength(3));
    expect(card(submission.subject)).not.toBe(moved);
    const toggle = within(card(submission.subject)).getByRole('button', { name: /^Show less/ });
    expect(toggle).toHaveFocus();
  });
});

describe('The views of the messages and of the policies table', () => {
  const BOTH =
    '?messageSearch=quote&messageStatus=new&messageGroup=status&policySearch=marine&policyStatus=active&policyGroup=status';

  it('are both restored, and changing the policies keeps the messages', async () => {
    const { user, router } = await openAt(BOTH);
    expect(subjects()).toEqual(['New Quote Request']);
    expect(table().getByText('Total (1)')).toBeVisible();

    await user.click(table().getByRole('button', { name: 'Clear all' }));

    await vi.waitFor(() =>
      expect(router.url).toBe(
        `${ACCOUNT}?messageSearch=quote&messageStatus=new&messageGroup=status&policySearch=marine&policyGroup=status`,
      ),
    );
    expect(subjects()).toEqual(['New Quote Request']);
  });

  it('both stay while the policy form opens and closes', async () => {
    const { user, router, answer } = await openAt(BOTH);

    await user.click(table().getByRole('button', { name: 'Add policy' }));
    await answer('api/linesOfBusiness', reply([]));
    expect(router.url).toBe(`${ACCOUNT}/policies/new${BOTH}`);

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await vi.waitFor(() => expect(router.url).toBe(`${ACCOUNT}${BOTH}`));
    expect(subjects()).toEqual(['New Quote Request']);
    expect(activeFilters()).toEqual(['Status: New']);
  });
});
