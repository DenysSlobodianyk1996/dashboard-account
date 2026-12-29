import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/angular';

import { RoleStore } from '../../../../core/role/role-store';
import type { Account } from '../../account';
import { atlas, maritime } from '../../testing/accounts';
import {
  block,
  broken,
  checkNumberUrl,
  linesOfBusinessUrl,
  openAccount,
  pending,
  policiesUrl,
  reply,
} from '../../testing/open-account';
import { cargo, liability, property } from '../../testing/policies';

const lines = reply([
  { id: 1, name: 'Marine Cargo' },
  { id: 2, name: 'Property' },
]);

const dialog = () => screen.getByRole('dialog', { name: 'Add policy' });
const field = (label: string) => within(dialog()).getByLabelText(label);
const button = (name: string) => within(dialog()).getByRole('button', { name });
const addButton = () => screen.getByRole('button', { name: 'Add policy' });

type Options = NonNullable<Parameters<typeof openAccount>[1]>;

/** Opens the form with the button on the account page. */
async function openForm(account: Account = maritime, options: Options = {}) {
  const page = await openAccount(account, { policies: reply([cargo]), ...options });
  await page.user.click(addButton());
  await screen.findByRole('dialog');
  await page.answer(linesOfBusinessUrl, lines);
  return page;
}

/** Everything that a pending policy needs. */
async function fillIn({ user, answer }: Awaited<ReturnType<typeof openForm>>) {
  await user.type(field('Policy number'), 'PL-2026-0042');
  await user.selectOptions(field('Line of business'), 'Property');
  await user.type(field('Renewal premium, USD'), '64830');
  await answer(checkNumberUrl('PL-2026-0042'), reply({ unique: true }));
}

/** Uses every parameter of the policies table. */
const VIEW = '?policySearch=1&policyStatus=active&policyLine=marine-cargo&policyGroup=status';
const savePolicies = { method: 'POST', url: 'api/policies' };
const added = { ...property, id: 5017, policyNo: 'PL-2026-0042' };

describe('AddPolicy', () => {
  beforeEach(() => localStorage.clear());

  describe('the dialog', () => {
    it('opens over the account page at its own address, which keeps the query', async () => {
      const { router } = await openForm(maritime, { query: VIEW });

      expect(router.url).toBe('/accounts/104/policies/new' + VIEW);
      expect(within(dialog()).getByText('Maritime Logistics Corp')).toBeVisible();
      expect(screen.getByLabelText('Policies table')).toBeInTheDocument();
      await waitFor(() => expect(field('Policy number')).toHaveFocus());
    });

    it('shows the same when its address is opened directly', async () => {
      const { answer } = await openAccount(maritime, { path: '/policies/new' });
      await answer(linesOfBusinessUrl, lines);

      expect(dialog()).toBeVisible();
      expect(screen.getByLabelText('Policies table')).toBeInTheDocument();
      await waitFor(() => expect(field('Policy number')).toHaveFocus());
    });

    it.each(['Cancel', 'Close', 'Escape'])(
      'returns to the account page and "Add policy" with %s',
      async (how) => {
        const { user, router, http, settle } = await openForm(maritime, {
          query: VIEW,
        });
        await user.type(field('Policy number'), 'PL-1');

        await (how === 'Escape' ? user.keyboard('{Escape}') : user.click(button(how)));

        await waitFor(() => expect(router.url).toBe('/accounts/104' + VIEW));
        settle();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(addButton()).toHaveFocus();
        http.expectNone(savePolicies);
      },
    );

    it('leaves no step in the history that seems to do nothing', async () => {
      const { user, router } = await openForm();
      const location = TestBed.inject(Location);

      // The second press comes before the browser has gone back.
      await user.keyboard('{Escape}{Escape}');
      await waitFor(() => expect(router.url).toBe('/accounts/104'));

      location.forward();
      await waitFor(() => expect(router.url).toBe('/accounts/104/policies/new'));
    });

    it('does not go back when it was opened directly', async () => {
      const { user, router, answer } = await openAccount(maritime, { path: '/policies/new' });
      await answer(linesOfBusinessUrl, lines);
      const back = vi.spyOn(TestBed.inject(Location), 'back');

      await user.keyboard('{Escape}');

      await waitFor(() => expect(router.url).toBe('/accounts/104'));
      expect(back).not.toHaveBeenCalled();
    });

    it('keeps a search that was typed just before it opened', async () => {
      const { user, router } = await openAccount(maritime, { policies: reply([cargo, liability]) });
      const table = () => block('Policies table');
      await user.type(table().getByRole('searchbox'), 'general');

      await user.click(addButton());
      expect(await screen.findByRole('dialog')).toBeVisible();
      // Longer than the pause after which typing changes the address.
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(router.url).toBe('/accounts/104/policies/new?policySearch=general');
      expect(dialog()).toBeVisible();

      await user.keyboard('{Escape}');
      await waitFor(() => expect(router.url).toBe('/accounts/104?policySearch=general'));
      await waitFor(() => expect(table().getByRole('searchbox')).toHaveValue('general'));
      expect(table().getByRole('rowheader', { name: 'Total (1)' })).toBeVisible();
    });

    it('moves the focus to "Add policy" also when it was opened directly', async () => {
      const { user, answer } = await openAccount(maritime, { path: '/policies/new' });
      await answer(linesOfBusinessUrl, lines);

      await user.keyboard('{Escape}');

      await waitFor(() => expect(addButton()).toHaveFocus());
    });

    it('is offered for an account without policies, but not to a Viewer', async () => {
      const { settle } = await openAccount(maritime, { policies: reply([]) });
      expect(addButton()).toBeVisible();

      TestBed.inject(RoleStore).setRole('Viewer');
      settle();

      expect(screen.queryByRole('button', { name: 'Add policy' })).not.toBeInTheDocument();
    });

    it('closes when the role changes to Viewer, and keeps the query', async () => {
      const { router, settle } = await openForm(maritime, { query: VIEW });

      TestBed.inject(RoleStore).setRole('Viewer');
      settle();

      await waitFor(() => expect(router.url).toBe('/accounts/104' + VIEW));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText('You have read-only access')).toBeInTheDocument();
    });
  });

  describe('the fields', () => {
    it('start empty and Pending, without messages, and cannot be sent', async () => {
      await openForm();

      expect(field('Status')).toHaveValue('Pending');
      expect(field('Line of business')).toHaveDisplayValue(/Choose a line/);
      expect(field('Renewal premium, USD')).not.toHaveAccessibleDescription();
      expect(field('Renewal premium, USD')).not.toBeInvalid();
      expect(button('Add policy')).toBeDisabled();
    });

    it('show what is wrong once they are left, and read it with the field', async () => {
      const { user } = await openForm();
      await waitFor(() => expect(field('Policy number')).toHaveFocus());

      await user.tab();
      await user.tab();

      expect(field('Policy number')).not.toBeInvalid();
      expect(field('Line of business')).toBeInvalid();
      expect(field('Line of business')).toHaveAccessibleDescription('Choose a line of business.');
      expect(field('Renewal premium, USD')).not.toBeInvalid();

      await user.click(field('Renewal premium, USD'));
      await user.tab();
      expect(field('Renewal premium, USD')).toHaveAccessibleDescription(
        'Enter the renewal premium.',
      );
    });

    it('show what is wrong while they are changed', async () => {
      const { user } = await openForm();

      await user.type(field('Policy number'), 'PL_');
      expect(field('Policy number')).toHaveAccessibleDescription(
        'Use only letters, digits and hyphens.',
      );

      await user.type(field('Policy number'), '{Backspace}');
      expect(field('Policy number')).not.toBeInvalid();
      expect(field('Policy number')).not.toHaveAccessibleDescription(/Use only/);
    });

    it('show the premium with thousands separators once it is left', async () => {
      const { user } = await openForm();

      await user.type(field('Renewal premium, USD'), '1214830');
      await user.tab();

      expect(field('Renewal premium, USD')).toHaveValue('1,214,830');
    });

    it('need the number and the dates when the policy becomes active', async () => {
      const page = await openForm();
      await fillIn(page);
      expect(button('Add policy')).toBeEnabled();
      fireEvent.blur(field('Effective date'));

      await page.user.selectOptions(field('Status'), 'Active');

      expect(field('Effective date')).toBeRequired();
      expect(field('Effective date')).toHaveAccessibleDescription(
        'An active policy needs an effective date.',
      );
      expect(button('Add policy')).toBeDisabled();
    });

    it('refuse an expiration date that is not after the effective date', async () => {
      const { user } = await openForm();

      await user.type(field('Effective date'), '2026-09-01');
      await user.type(field('Expiration date'), '2026-08-31');

      expect(field('Expiration date')).toHaveAccessibleDescription(
        'Must be after the effective date.',
      );
    });

    it('refuse a date that is only partly filled in, although it is optional', async () => {
      const page = await openForm();
      await fillIn(page);
      const effective = field('Effective date') as HTMLInputElement;

      // The browser gives an empty value for such a date. jsdom has no partly filled in dates.
      vi.spyOn(effective, 'validity', 'get').mockReturnValue({
        badInput: true,
      } as ValidityState);
      fireEvent.blur(effective);
      page.settle();

      expect(effective).toHaveAccessibleDescription('Enter a valid date.');
      expect(button('Add policy')).toBeDisabled();
    });
  });

  describe('the policy number', () => {
    const CHECKING = 'Checking that this number is free…';
    /** What screen readers announce when it changes. */
    const announced = () =>
      within(dialog())
        .getByText((_, element) => element?.id === 'policy-number-message')
        .closest('[aria-live="polite"]');

    it('is checked while it is typed, and the policy cannot be sent meanwhile', async () => {
      const page = await openForm();
      await fillIn(page);
      expect(button('Add policy')).toBeEnabled();
      expect(field('Policy number')).not.toHaveAccessibleDescription();

      await page.user.type(field('Policy number'), '3');

      expect(field('Policy number')).toHaveAccessibleDescription(CHECKING);
      expect(field('Policy number')).not.toBeInvalid();
      expect(announced()).toHaveTextContent(CHECKING);
      expect(button('Add policy')).toBeDisabled();
      await page.user.keyboard('{Enter}');
      page.http.expectNone(savePolicies);

      await page.answer(checkNumberUrl('PL-2026-00423'), reply({ unique: true }));
      expect(field('Policy number')).not.toHaveAccessibleDescription();
      expect(announced()).toBeEmptyDOMElement();
      expect(button('Add policy')).toBeEnabled();
    });

    it('is refused when it is in use', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.clear(field('Policy number'));
      await page.user.type(field('Policy number'), '17030212');

      await page.answer(checkNumberUrl('17030212'), reply({ unique: false }));

      const message = 'This number is already in use. Enter another.';
      expect(field('Policy number')).toBeInvalid();
      expect(field('Policy number')).toHaveAccessibleDescription(message);
      expect(announced()).toHaveTextContent(message);
      expect(button('Add policy')).toBeDisabled();
    });

    it('can be checked again after a failure, without a notification', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.type(field('Policy number'), '3');
      await page.answer(checkNumberUrl('PL-2026-00423'), broken);

      expect(field('Policy number')).toHaveAccessibleDescription(
        /The number could not be checked\./,
      );
      expect(field('Policy number')).not.toBeInvalid();
      expect(announced()).toHaveTextContent('The number could not be checked.');
      expect(button('Add policy')).toBeDisabled();
      expect(screen.queryByText('The server has a problem')).not.toBeInTheDocument();

      await page.user.click(button('Try again'));
      expect(field('Policy number')).toHaveFocus();
      expect(field('Policy number')).toHaveAccessibleDescription(CHECKING);
      expect(within(dialog()).queryByRole('button', { name: 'Try again' })).toBeNull();

      await page.answer(checkNumberUrl('PL-2026-00423'), reply({ unique: true }));
      expect(field('Policy number')).not.toHaveAccessibleDescription();
      expect(button('Add policy')).toBeEnabled();
    });
  });

  describe('the lines of business', () => {
    it('are requested once, however often the form opens', async () => {
      const { user, router, http, settle } = await openForm();
      await user.keyboard('{Escape}');
      await waitFor(() => expect(router.url).toBe('/accounts/104'));
      settle();

      await user.click(addButton());
      await screen.findByRole('dialog');

      http.expectNone(linesOfBusinessUrl);
      expect(within(field('Line of business')).getByText('Marine Cargo')).toBeInTheDocument();
    });

    it('can be requested again after a failure, without a notification', async () => {
      const { user, answer } = await openAccount();
      await user.click(addButton());
      await screen.findByRole('dialog');
      expect(field('Line of business')).toHaveDisplayValue(/Loading…/);
      await answer(linesOfBusinessUrl, broken);

      expect(field('Line of business')).toHaveAccessibleDescription(
        /The lines of business could not be loaded/,
      );
      expect(screen.queryByText('The server has a problem')).not.toBeInTheDocument();

      await user.click(button('Try again'));
      expect(field('Line of business')).toHaveFocus();
      await answer(linesOfBusinessUrl, lines);

      expect(field('Line of business')).not.toHaveAccessibleDescription();
      await user.selectOptions(field('Line of business'), 'Property');
      expect(field('Line of business')).toHaveValue('Property');
    });
  });

  describe('saving', () => {
    it('sends the policy and blocks the form meanwhile', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.type(field('Effective date'), '2026-09-01');

      await page.user.click(button('Add policy'));

      const { request } = page.http.expectOne(savePolicies);
      expect(request.body).toEqual({
        accountId: 104,
        policyNo: 'PL-2026-0042',
        lob: 'Property',
        premium: 64_830,
        status: 'Pending',
        effective: '2026-09-01',
        expiration: null,
        expiringTechnicalPremium: null,
        expiringPremium: null,
        renewalToTechnicalPremium: null,
        renewalTechnicalPremium: null,
        lossRatio: null,
      });
      expect(field('Policy number')).toBeDisabled();
      expect(field('Status')).toBeDisabled();
      expect(button('Cancel')).toBeDisabled();
      expect(button('Close')).toBeDisabled();
      expect(button('Saving…')).toHaveFocus();
      expect(button('Saving…')).toHaveAttribute('aria-disabled', 'true');

      await page.user.click(button('Saving…'));
      await page.user.keyboard('{Enter}{Escape}');
      page.http.expectNone(savePolicies);
      expect(page.router.url).toBe('/accounts/104/policies/new');
      expect(dialog()).toBeVisible();
    });

    it('is done with Enter in a field', async () => {
      const page = await openForm();
      await fillIn(page);

      await page.user.keyboard('{Enter}');

      page.http.expectOne(savePolicies);
      expect(button('Saving…')).toHaveFocus();
    });

    it('closes the dialog and shows the policy everywhere on the page', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.click(button('Add policy'));

      page.http.expectOne(savePolicies).flush(added);

      await waitFor(() => expect(page.router.url).toBe('/accounts/104'));
      page.settle();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(addButton()).toHaveFocus();
      const table = block('Policies table');
      expect(table.getByRole('rowheader', { name: 'Property PL-2026-0042' })).toBeVisible();
      expect(table.getByRole('rowheader', { name: 'Total (2)' })).toBeVisible();
      expect(block('Policies').getByRole('heading', { name: 'Property' })).toBeVisible();
      expect(block('Exposure Distribution').getByText(/Property/)).toBeVisible();
      expect(screen.getByText('Policy added')).toBeVisible();
      expect(screen.getByText('PL-2026-0042 is now in the list.')).toBeVisible();
    });

    it('names a policy without a number by its line of business', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.clear(field('Policy number'));
      await page.user.click(button('Add policy'));

      page.http.expectOne(savePolicies).flush({ ...added, policyNo: null });

      expect(
        await screen.findByText('The Property policy is now in the list.'),
      ).toBeInTheDocument();
    });

    it('keeps everything entered after a failure, and can send it again', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.click(button('Add policy'));

      broken(page.http.expectOne(savePolicies));
      page.settle();

      expect(screen.getByText('Policy was not saved')).toBeInTheDocument();
      expect(
        screen.getByText('Your change was undone. Try again in a few minutes.'),
      ).toBeInTheDocument();
      expect(field('Policy number')).toHaveValue('PL-2026-0042');
      expect(field('Policy number')).toBeEnabled();
      expect(field('Line of business')).toHaveValue('Property');
      expect(field('Renewal premium, USD')).toHaveValue('64,830');
      expect(button('Add policy')).toHaveFocus();

      await page.user.click(button('Add policy'));
      page.http.expectOne(savePolicies).flush(added);

      expect(await screen.findByText('Policy added')).toBeInTheDocument();
      expect(screen.queryByText('Policy was not saved')).not.toBeInTheDocument();
    });

    it('requests the policies again when they were not loaded yet', async () => {
      const page = await openForm(maritime, { policies: pending });
      await fillIn(page);
      await page.user.click(button('Add policy'));

      page.http.expectOne(savePolicies).flush(added);
      await page.answer(policiesUrl(maritime), reply([liability, added]));

      await waitFor(() => expect(block('Policies').getAllByRole('listitem')).toHaveLength(2));
    });

    it('is announced after leaving, and does not change the page of another account', async () => {
      const page = await openForm();
      await fillIn(page);
      await page.user.click(button('Add policy'));
      const save = page.http.expectOne(savePolicies);

      await page.goTo(atlas, { policies: reply([]) });
      save.flush(added);
      page.settle();

      expect(page.router.url).toBe('/accounts/112');
      expect(screen.getByText('Policy added')).toBeVisible();
      expect(block('Policies table').getByRole('status')).toHaveTextContent('No policies yet');
    });
  });
});
