import type { TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';

import { RoleStore } from '../../../../core/role/role-store';
import { atlas, maritime } from '../../testing/accounts';
import {
  block,
  broken,
  checkNumberUrl,
  linesOfBusinessUrl,
  openAccount,
  policiesUrl,
  reply,
  type Respond,
} from '../../testing/open-account';
import { cargo, liability, property } from '../../testing/policies';
import type { Policy } from '../with-policies';

const lines = reply([
  { id: 1, name: 'Marine Cargo' },
  { id: 2, name: 'Property' },
]);

const dialog = () => screen.getByRole('dialog', { name: 'Edit policy' });
const field = (label: string) => within(dialog()).getByLabelText(label);
const button = (name: string) => within(dialog()).getByRole('button', { name });
/** The first one, because the notifications of the dialog come after its content. */
const loadState = () => within(dialog()).getAllByRole('status')[0];
const table = () => block('Policies table');
const menuButton = (name: string) =>
  table().getByRole('button', { name: `Actions for ${name}`, hidden: true });

const CARGO = 'Marine Cargo policy 17030212';

type Options = NonNullable<Parameters<typeof openAccount>[1]>;

/** Opens the form of the first policy with the menu of its row. */
async function openForm(options: Options = {}, name = CARGO) {
  const page = await openAccount(maritime, { policies: reply([cargo, property]), ...options });
  await page.user.click(menuButton(name));
  await page.user.click(screen.getByRole('menuitem', { name: 'Edit policy' }));
  await screen.findByRole('dialog');
  await page.answer(linesOfBusinessUrl, lines);
  return page;
}

/** Opens the form of a policy at its address. */
async function openDirectly(id: number, policies: Respond = reply([cargo, property])) {
  const page = await openAccount(maritime, { path: `/policies/${id}/edit`, policies });
  await screen.findByRole('dialog');
  return page;
}

async function replace({ user }: { user: Awaited<ReturnType<typeof openAccount>>['user'] }) {
  await user.clear(field('Renewal premium, USD'));
  await user.type(field('Renewal premium, USD'), '665500');
}

const VIEW = '?policySearch=1&policyStatus=active&policyLine=marine-cargo&policyGroup=status';
const saveCargo = { method: 'PATCH', url: 'api/policies/5002' };
const changed: Policy = { ...cargo, premium: 665_500 };

describe('EditPolicy', () => {
  beforeEach(() => localStorage.clear());

  describe('the dialog', () => {
    it('opens from the menu of the row, filled in, at its own address', async () => {
      const { router } = await openForm({ query: VIEW });

      expect(router.url).toBe('/accounts/104/policies/5002/edit' + VIEW);
      expect(within(dialog()).getByText('Maritime Logistics Corp')).toBeVisible();
      expect(field('Policy number')).toHaveValue('17030212');
      expect(field('Line of business')).toHaveValue('Marine Cargo');
      expect(field('Effective date')).toHaveValue('2026-06-30');
      expect(field('Expiration date')).toHaveValue('2027-06-30');
      expect(field('Renewal premium, USD')).toHaveValue('625,000');
      expect(field('Status')).toHaveValue('Active');
      expect(button('Save changes')).toBeEnabled();
      await waitFor(() => expect(field('Policy number')).toHaveFocus());
    });

    it('shows the line of business of the policy also when the lines are not there', async () => {
      const { answer } = await openDirectly(5002);
      expect(field('Line of business')).toHaveDisplayValue('Marine Cargo');

      await answer(linesOfBusinessUrl, broken);
      expect(field('Line of business')).toHaveDisplayValue('Marine Cargo');
    });

    it.each(['Cancel', 'Close', 'Escape'])(
      'returns to the account page and the button of the row with %s',
      async (how) => {
        const { user, router, http, settle } = await openForm({ query: VIEW });
        await user.type(field('Policy number'), '1');

        await (how === 'Escape' ? user.keyboard('{Escape}') : user.click(button(how)));

        await waitFor(() => expect(router.url).toBe('/accounts/104' + VIEW));
        settle();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        await waitFor(() => expect(menuButton(CARGO)).toHaveFocus());
        http.expectNone(saveCargo);
      },
    );

    it('is not offered to a Viewer', async () => {
      const { settle } = await openAccount(maritime, { policies: reply([cargo]) });
      expect(table().getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();

      TestBed.inject(RoleStore).setRole('Viewer');
      settle();

      expect(table().queryByRole('button', { name: /^Actions for/ })).not.toBeInTheDocument();
      expect(table().queryByRole('columnheader', { name: 'Actions' })).not.toBeInTheDocument();
    });

    it('closes when the role changes to Viewer, and does not lose the focus', async () => {
      const { router, settle } = await openForm({ query: VIEW });

      TestBed.inject(RoleStore).setRole('Viewer');
      settle();

      await waitFor(() => expect(router.url).toBe('/accounts/104' + VIEW));
      settle();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText('You have read-only access')).toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Policies table' })).toHaveFocus(),
      );
    });
  });

  describe('opened directly', () => {
    it('says that the policy is loading, and then starts at the first field', async () => {
      let policies: TestRequest | undefined;
      const { settle } = await openDirectly(5002, (request) => (policies = request));
      expect(loadState()).toHaveTextContent('Loading the policy');
      expect(within(dialog()).queryByRole('textbox')).not.toBeInTheDocument();

      policies?.flush([cargo]);
      settle();

      expect(field('Policy number')).toHaveValue('17030212');
      await waitFor(() => expect(field('Policy number')).toHaveFocus());
    });

    it('says that the policy could not be loaded, and loads it with "Try again"', async () => {
      const { user, answer } = await openDirectly(5002, broken);
      expect(loadState()).toHaveTextContent('The policy could not be loaded');

      await user.click(button('Try again'));
      await answer(policiesUrl(maritime), reply([cargo]));

      expect(field('Policy number')).toHaveValue('17030212');
      await waitFor(() => expect(field('Policy number')).toHaveFocus());
    });

    it('says that an unknown policy, or one of another account, does not exist', async () => {
      const { user, router, settle } = await openDirectly(9999);

      expect(
        within(dialog()).getByRole('heading', { name: 'This policy does not exist' }),
      ).toBeVisible();
      expect(within(dialog()).queryByRole('textbox')).not.toBeInTheDocument();

      await user.click(button('Go to the account'));
      await waitFor(() => expect(router.url).toBe('/accounts/104'));
      settle();
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Policies table' })).toHaveFocus(),
      );
    });

    it('fills in the next policy when the address changes to it', async () => {
      const { router, settle } = await openDirectly(5002);
      expect(field('Policy number')).toHaveValue('17030212');

      await router.navigateByUrl('/accounts/104/policies/5005/edit');
      settle();

      expect(field('Policy number')).toHaveValue('');
      expect(field('Line of business')).toHaveValue('Property');
    });
  });

  describe('a policy without a number or dates', () => {
    it('can be saved, and needs them to become active', async () => {
      const { user, http, answer } = await openForm({}, 'Property policy');
      expect(field('Policy number')).toHaveValue('');
      expect(field('Effective date')).toHaveValue('');
      expect(button('Save changes')).toBeEnabled();

      await user.selectOptions(field('Status'), 'Active');
      expect(button('Save changes')).toBeDisabled();

      await user.type(field('Policy number'), 'PL-7');
      await answer(checkNumberUrl('PL-7'), reply({ unique: true }));
      await user.type(field('Effective date'), '2026-09-01');
      expect(button('Save changes')).toBeDisabled();
      await user.type(field('Expiration date'), '2027-09-01');
      await user.click(button('Save changes'));

      expect(http.expectOne({ method: 'PATCH', url: 'api/policies/5005' }).request.body).toEqual({
        policyNo: 'PL-7',
        lob: 'Property',
        effective: '2026-09-01',
        expiration: '2027-09-01',
        premium: 64_830,
        status: 'Active',
      });
    });

    it('sends the missing values as missing', async () => {
      const { user, http } = await openForm({}, 'Property policy');

      await user.click(button('Save changes'));

      const { request } = http.expectOne({ method: 'PATCH', url: 'api/policies/5005' });
      expect(request.body).toMatchObject({ policyNo: null, effective: null, expiration: null });
    });
  });

  describe('the policy number', () => {
    /** Longer than the pause before a check. */
    const pause = () => new Promise((resolve) => setTimeout(resolve, 500));

    it('is not checked while it is untouched', async () => {
      const { http } = await openForm();
      expect(button('Save changes')).toBeEnabled();

      await pause();

      http.verify();
      expect(field('Policy number')).not.toHaveAccessibleDescription();
    });

    it('is accepted without a check when it is its own, also written differently', async () => {
      const own = { ...cargo, policyNo: 'PL-2026-0042' };
      const { user, http } = await openForm(
        { policies: reply([own]) },
        'Marine Cargo policy PL-2026-0042',
      );
      await user.clear(field('Policy number'));
      await user.type(field('Policy number'), ' pl-2026-0042 ');

      await pause();

      http.verify();
      expect(field('Policy number')).not.toHaveAccessibleDescription();
      expect(button('Save changes')).toBeEnabled();
    });

    it('is refused when another policy has it', async () => {
      const { user, answer } = await openForm();
      await user.clear(field('Policy number'));
      await user.type(field('Policy number'), '4631092');
      expect(button('Save changes')).toBeDisabled();

      await answer(checkNumberUrl('4631092'), reply({ unique: false }));

      expect(field('Policy number')).toHaveAccessibleDescription(
        'This number is already in use. Enter another.',
      );
      expect(button('Save changes')).toBeDisabled();
    });
  });

  describe('saving', () => {
    it('blocks the form, and then shows the change everywhere on the page', async () => {
      const page = await openForm();
      await replace(page);
      await page.user.click(button('Save changes'));

      const save = page.http.expectOne(saveCargo);
      expect(field('Policy number')).toBeDisabled();
      expect(button('Close')).toBeDisabled();
      expect(button('Saving…')).toHaveFocus();
      save.flush(changed);

      await waitFor(() => expect(page.router.url).toBe('/accounts/104'));
      page.settle();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(menuButton(CARGO)).toHaveFocus());
      const row = table().getByRole('row', { name: /Marine Cargo/ });
      expect(within(row).getByText('$665,500')).toBeVisible();
      // From $605,000.
      expect(within(row).getByText('10.0%')).toBeVisible();
      expect(
        within(table().getByRole('row', { name: /Total/ })).getByText('$730,330'),
      ).toBeVisible();
      expect(block('Policies').getByText(/\$665,500/)).toBeVisible();
      expect(block('Exposure Distribution').getByText(/91\.1%/)).toBeVisible();
      expect(screen.getByText('Policy saved')).toBeVisible();
      expect(screen.getByText('17030212 now has your changes.')).toBeVisible();
    });

    it('moves the focus to the button of the row also when the policy changes its group', async () => {
      const page = await openForm({ query: '?policyGroup=status' });
      await page.user.selectOptions(field('Status'), 'Pending');
      await page.user.click(button('Save changes'));

      page.http.expectOne(saveCargo).flush({ ...cargo, status: 'Pending' });

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      page.settle();
      await waitFor(() => expect(menuButton(CARGO)).toHaveFocus());
    });

    it('moves the focus to the table when a filter now hides the policy', async () => {
      const page = await openForm({
        policies: reply([cargo, liability]),
        query: '?policyStatus=active',
      });
      await page.user.selectOptions(field('Status'), 'Pending');
      await page.user.click(button('Save changes'));

      page.http.expectOne(saveCargo).flush({ ...cargo, status: 'Pending' });

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      page.settle();
      expect(table().queryByRole('rowheader', { name: /Marine Cargo/ })).not.toBeInTheDocument();
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Policies table' })).toHaveFocus(),
      );
    });

    it('keeps everything entered after a failure, and can send it again', async () => {
      const page = await openForm();
      await replace(page);
      await page.user.click(button('Save changes'));

      broken(page.http.expectOne(saveCargo));
      page.settle();

      expect(screen.getByText('Policy was not saved')).toBeInTheDocument();
      expect(field('Renewal premium, USD')).toHaveValue('665,500');
      expect(field('Renewal premium, USD')).toBeEnabled();

      await page.user.click(button('Save changes'));
      page.http.expectOne(saveCargo).flush(changed);

      expect(await screen.findByText('Policy saved')).toBeInTheDocument();
      expect(screen.queryByText('Policy was not saved')).not.toBeInTheDocument();
    });

    it('is announced after leaving, and does not change the page of another account', async () => {
      const page = await openForm();
      await replace(page);
      await page.user.click(button('Save changes'));
      const save = page.http.expectOne(saveCargo);

      await page.goTo(atlas, { policies: reply([]) });
      save.flush(changed);
      page.settle();

      expect(page.router.url).toBe('/accounts/112');
      expect(screen.getByText('Policy saved')).toBeVisible();
      expect(table().getByRole('status')).toHaveTextContent('No policies yet');
    });
  });
});
