import type { TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';

import { RoleStore } from '../../../../core/role/role-store';
import { atlas, maritime } from '../../testing/accounts';
import {
  broken,
  checkNumberUrl,
  linesOfBusinessUrl,
  openAccount,
  policiesUrl,
  reply,
} from '../../testing/open-account';
import { cargo, liability, property } from '../../testing/policies';
import type { Policy } from '../with-policies';

type Page = Awaited<ReturnType<typeof openAccount>>;

const lines = reply([
  { id: 1, name: 'Marine Cargo' },
  { id: 2, name: 'Property' },
]);

/** Also finds the block while the dialog hides it from screen readers. */
const block = (name: string) => within(screen.getByRole('region', { name, hidden: true }));
const table = () => block('Policies table');
const dialog = () => screen.getByRole('dialog');
const field = (label: string) => within(dialog()).getByLabelText(label);
const button = (name: string) => within(dialog()).getByRole('button', { name });
const rowNames = () =>
  table()
    .getAllByRole('rowheader', { hidden: true })
    .map((header) => header.textContent.trim().replace(/\s+/g, ' '));
const premiums = () =>
  block('Policies')
    .getAllByText(/^Premium:/)
    .map(({ textContent }) => textContent);

/** What was requested from the page of an account, but not answered yet. */
function openAccountPage(page: Page, account = maritime) {
  const policies: { request?: TestRequest } = {};
  return page
    .goTo(account, { policies: (request) => (policies.request = request) })
    .then(() => policies.request!);
}

const adding = {
  how: 'an added policy',
  title: 'Add policy',
  submit: 'Add policy',
  request: { method: 'POST', url: 'api/policies' },
  saved: { ...property, id: 5017, policyNo: 'PL-2026-0042' } as Policy,
  savedTitle: 'Policy added',
  before: ['Marine Cargo 17030212', 'General Liability 4631092', 'Total (2)'],
  after: [
    'Marine Cargo 17030212',
    'General Liability 4631092',
    'Property PL-2026-0042',
    'Total (3)',
  ],
  premiumsAfter: ['Premium: $625,000', 'Premium: $175,000', 'Premium: $64,830'],
  totalAfter: '$864,830',
  exposureAfter: '7.5%',
  premium: '64,830',
  retried: 'Maritime Logistics Corp, PL-2026-0042.',
  async fill(page: Page) {
    await page.user.click(screen.getByRole('button', { name: 'Add policy' }));
    await screen.findByRole('dialog');
    await page.answer(linesOfBusinessUrl, lines);
    await page.user.type(field('Policy number'), 'PL-2026-0042');
    await page.user.selectOptions(field('Line of business'), 'Property');
    await page.user.type(field('Renewal premium, USD'), '64830');
    await page.answer(checkNumberUrl('PL-2026-0042'), reply({ unique: true }));
  },
  /** Answers the check of the number before the change is sent without its form. */
  async checkAgain(page: Page) {
    await page.answer(checkNumberUrl('PL-2026-0042'), reply({ unique: true }));
  },
};

const editing: typeof adding = {
  how: 'an edited policy',
  title: 'Edit policy',
  submit: 'Save changes',
  request: { method: 'PATCH', url: 'api/policies/5002' },
  saved: { ...cargo, premium: 665_500 },
  savedTitle: 'Policy saved',
  before: ['Marine Cargo 17030212', 'General Liability 4631092', 'Total (2)'],
  after: ['Marine Cargo 17030212', 'General Liability 4631092', 'Total (2)'],
  premiumsAfter: ['Premium: $665,500', 'Premium: $175,000'],
  totalAfter: '$840,500',
  exposureAfter: '79.2%',
  premium: '665,500',
  retried: 'Maritime Logistics Corp, 17030212.',
  async fill(page: Page) {
    await page.user.click(
      table().getByRole('button', { name: 'Actions for Marine Cargo policy 17030212' }),
    );
    await page.user.click(screen.getByRole('menuitem', { name: 'Edit policy' }));
    await screen.findByRole('dialog');
    await page.answer(linesOfBusinessUrl, lines);
    await page.user.clear(field('Renewal premium, USD'));
    await page.user.type(field('Renewal premium, USD'), '665500');
  },
  // It keeps its own number.
  checkAgain: () => Promise.resolve(),
};

const PREMIUMS_BEFORE = ['Premium: $625,000', 'Premium: $175,000'];

describe.each([adding, editing])('Saving $how', (change) => {
  beforeEach(() => localStorage.clear());

  async function send(query = '') {
    const page = await openAccount(maritime, { policies: reply([cargo, liability]), query });
    await change.fill(page);
    await page.user.click(button(change.submit));
    return page;
  }
  /** What the API returns once it has the change. */
  const known = () =>
    change === adding ? [cargo, liability, change.saved] : [change.saved, liability];
  const saveOf = ({ http }: Page) => http.expectOne(change.request);
  const totalRow = () => within(table().getByRole('row', { name: /Total/, hidden: true }));
  const isShown = () => {
    expect(rowNames()).toEqual(change.after);
    expect(premiums()).toEqual(change.premiumsAfter);
  };
  const isUndone = () => {
    expect(rowNames()).toEqual(change.before);
    expect(premiums()).toEqual(PREMIUMS_BEFORE);
  };
  const tryAgain = () => screen.getByRole('button', { name: 'Try again' });

  /** Leaves the form in the way of the Back button of the browser. */
  async function goBack(page: Page) {
    await page.router.navigateByUrl('/accounts/104');
    page.settle();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  }

  it('shows it everywhere on the page while the form still says "Saving…"', async () => {
    await send();

    expect(button('Saving…')).toHaveAttribute('aria-busy', 'true');
    isShown();
    expect(totalRow().getByText(change.totalAfter)).toBeInTheDocument();
    expect(block('Exposure Distribution').getByText(change.exposureAfter)).toBeInTheDocument();
  });

  it('undoes it everywhere after a failure, and keeps the form as it was', async () => {
    const page = await send();

    broken(saveOf(page));
    page.settle();

    isUndone();
    expect(totalRow().getByText('$800,000')).toBeInTheDocument();
    expect(
      block('Exposure Distribution').queryByText(change.exposureAfter),
    ).not.toBeInTheDocument();
    expect(field('Renewal premium, USD')).toHaveValue(change.premium);
    expect(field('Renewal premium, USD')).toBeEnabled();
    expect(button(change.submit)).toBeEnabled();
    expect(button(change.submit)).toHaveFocus();
  });

  it('says that it was undone, and what to do without a connection', async () => {
    const page = await send();

    saveOf(page).error(new ProgressEvent('error'));
    page.settle();

    expect(screen.getByText('Policy was not saved')).toBeVisible();
    expect(
      screen.getByText('Your change was undone. Check your connection and try again.'),
    ).toBeVisible();
  });

  it('is announced inside the dialog, where "Try again" follows the form', async () => {
    const page = await send();
    const alert = within(dialog()).getByRole('alert');
    expect(alert).toBeEmptyDOMElement();

    broken(saveOf(page));
    page.settle();

    expect(alert).toHaveTextContent('Policy was not saved');
    expect(button(change.submit)).toHaveFocus();
    await page.user.tab();
    expect(tryAgain()).toHaveFocus();
    await page.user.keyboard('{Enter}');

    expect(button('Saving…')).toHaveFocus();
    isShown();
    expect(screen.queryByText('Policy was not saved')).not.toBeInTheDocument();
    saveOf(page).flush(change.saved);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    page.settle();
    isShown();
    expect(screen.getByText(change.savedTitle).closest('[role="status"]')).toBeVisible();
  });

  it('sends what the form holds now when "Try again" follows another change', async () => {
    const page = await send();
    broken(saveOf(page));
    page.settle();
    await page.user.clear(field('Renewal premium, USD'));
    await page.user.type(field('Renewal premium, USD'), '700000');

    await page.user.click(tryAgain());

    expect(saveOf(page).request.body).toMatchObject({ premium: 700_000 });
    expect(premiums()).toContain('Premium: $700,000');
  });

  it('goes to the first field to correct when "Try again" finds one', async () => {
    const page = await send();
    broken(saveOf(page));
    page.settle();
    await page.user.clear(field('Renewal premium, USD'));

    await page.user.click(tryAgain());

    page.http.expectNone(change.request);
    expect(field('Renewal premium, USD')).toHaveFocus();
    expect(field('Renewal premium, USD')).toHaveAccessibleDescription('Enter the renewal premium.');
  });

  it('can be tried again after the form was closed', async () => {
    const page = await send();
    broken(saveOf(page));
    page.settle();
    await page.user.click(button('Cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    page.settle();

    const sendAgain = async () => {
      await page.user.click(tryAgain());
      await change.checkAgain(page);
      page.settle();
    };
    await sendAgain();
    isShown();
    broken(saveOf(page));
    page.settle();

    // Without the form, the notification has to say what it is about.
    isUndone();
    expect(screen.getByText(new RegExp(`^${change.retried} Your change was undone`))).toBeVisible();
    await sendAgain();
    saveOf(page).flush(change.saved);
    page.settle();
    isShown();
    expect(screen.getByText(change.savedTitle)).toBeVisible();
    expect(page.router.url).toBe('/accounts/104');
  });

  it('is not tried again for a Viewer', async () => {
    const page = await send();
    broken(saveOf(page));
    page.settle();
    TestBed.inject(RoleStore).setRole('Viewer');
    page.settle();
    await waitFor(() => expect(page.router.url).toBe('/accounts/104'));
    page.settle();
    await page.user.click(screen.getAllByRole('button', { name: 'Dismiss' })[0]);

    await page.user.click(tryAgain());

    page.http.expectNone(change.request);
    expect(screen.getByText('You have read-only access')).toBeVisible();
    isUndone();
  });

  it('goes on after leaving with Back, and is undone when it fails', async () => {
    const page = await send();
    await goBack(page);
    isShown();

    broken(saveOf(page));
    page.settle();

    isUndone();
    expect(screen.getByText('Policy was not saved')).toBeVisible();
  });

  it('is shown when the account opens again meanwhile, and stays when saved', async () => {
    const page = await send();
    const save = saveOf(page);
    await page.goTo(atlas, { policies: reply([]) });

    const early = await openAccountPage(page);
    early.flush([cargo, liability]);
    page.settle();
    isShown();

    save.flush(change.saved);
    page.settle();
    isShown();
  });

  it('is not shown twice when the API already returns it', async () => {
    const page = await send();
    await page.goTo(atlas, { policies: reply([]) });

    await page.goTo(maritime, { policies: reply(known()) });

    isShown();
  });

  it('is shown when it is saved while the policies are still loading', async () => {
    const page = await send();
    await page.goTo(atlas, { policies: reply([]) });
    const early = await openAccountPage(page);
    saveOf(page).flush(change.saved);
    page.settle();

    // Asked again, because that answer may not know of the change.
    expect(early.cancelled).toBe(true);
    await page.answer(policiesUrl(maritime), reply(known()));
    isShown();
  });

  it('gives way to a later answer', async () => {
    const page = await send();
    saveOf(page).flush(change.saved);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await page.goTo(atlas, { policies: reply([]) });

    await page.goTo(maritime, { policies: reply([{ ...cargo, premium: 1_000 }]) });

    expect(premiums()).toEqual(['Premium: $1,000']);
  });

  it('is undone without another change that was saved meanwhile', async () => {
    const page = await send();
    const save = saveOf(page);
    await goBack(page);
    await page.user.click(
      table().getByRole('button', { name: 'Actions for General Liability policy 4631092' }),
    );
    await page.user.click(screen.getByRole('menuitem', { name: 'Edit policy' }));
    await screen.findByRole('dialog');
    await page.user.clear(field('Renewal premium, USD'));
    await page.user.type(field('Renewal premium, USD'), '200000');
    await page.user.click(button('Save changes'));
    page.http
      .expectOne({ method: 'PATCH', url: 'api/policies/5003' })
      .flush({ ...liability, premium: 200_000 });
    page.settle();

    broken(save);
    page.settle();

    expect(rowNames()).toEqual(change.before);
    expect(premiums()).toEqual(['Premium: $625,000', 'Premium: $200,000']);
    expect(screen.getByText('Policy saved')).toBeVisible();
    expect(screen.getByText('Policy was not saved')).toBeVisible();
  });

  it.each(['saved', 'not saved'])(
    'does not change the page of another account when it is %s',
    async (result) => {
      const page = await send();
      const save = saveOf(page);
      await page.goTo(atlas, { policies: reply([{ ...liability, accountId: 112 }]) });
      expect(rowNames()).toEqual(['General Liability 4631092', 'Total (1)']);

      if (result === 'saved') save.flush(change.saved);
      else broken(save);
      page.settle();

      expect(page.router.url).toBe('/accounts/112');
      expect(rowNames()).toEqual(['General Liability 4631092', 'Total (1)']);
      expect(
        screen.getByText(result === 'saved' ? change.savedTitle : 'Policy was not saved'),
      ).toBeVisible();
    },
  );
});

describe('A policy that is still being added', () => {
  beforeEach(() => localStorage.clear());

  async function addAndGoBack(policies: Policy[]) {
    const page = await openAccount(maritime, { policies: reply(policies) });
    await adding.fill(page);
    await page.user.click(button('Add policy'));
    await page.router.navigateByUrl('/accounts/104');
    page.settle();
    return page;
  }

  it('gets its menu when it is saved', async () => {
    const page = await addAndGoBack([cargo]);
    const menus = () =>
      table()
        .getAllByRole('button', { name: /^Actions for/ })
        .map((menu) => menu.getAttribute('aria-label'));
    expect(rowNames()).toContain('Property PL-2026-0042');
    expect(menus()).toEqual(['Actions for Marine Cargo policy 17030212']);

    page.http.expectOne(adding.request).flush(adding.saved);
    page.settle();

    expect(menus()).toHaveLength(2);
  });

  it('has no address of its own', async () => {
    const page = await addAndGoBack([cargo]);

    await page.router.navigateByUrl('/accounts/104/policies/-1/edit');
    page.settle();

    expect(within(dialog()).getByText('This policy does not exist')).toBeVisible();
  });

  it('does not stop the next one, which has a notification of its own', async () => {
    const page = await addAndGoBack([]);
    const first = page.http.expectOne(adding.request);
    await page.user.click(screen.getByRole('button', { name: 'Add policy' }));
    await screen.findByRole('dialog');
    expect(field('Policy number')).toBeEnabled();
    expect(field('Policy number')).toHaveValue('');

    broken(first);
    page.settle();
    expect(field('Policy number')).toBeEnabled();
    await page.user.selectOptions(field('Line of business'), 'Property');
    await page.user.type(field('Renewal premium, USD'), '5');
    await page.user.click(button('Add policy'));
    page.http.expectOne(adding.request).flush({ ...adding.saved, policyNo: null });
    page.settle();

    expect(screen.getByText('Policy added')).toBeInTheDocument();
    expect(screen.getByText('Policy was not saved')).toBeInTheDocument();
  });
});

describe('A policy that is still being edited', () => {
  beforeEach(() => localStorage.clear());

  async function saveAndReopen() {
    const page = await openAccount(maritime, { policies: reply([cargo, liability]) });
    await editing.fill(page);
    await page.user.clear(field('Policy number'));
    await page.user.type(field('Policy number'), 'PL-7');
    await page.answer(checkNumberUrl('PL-7'), reply({ unique: true }));
    await page.user.click(button('Save changes'));
    const save = page.http.expectOne(editing.request);
    await page.router.navigateByUrl('/accounts/104');
    await page.router.navigateByUrl('/accounts/104/policies/5002/edit');
    page.settle();
    return { ...page, save };
  }

  it('cannot be sent twice from a form that is opened again, which closes when it is saved', async () => {
    const { router, save } = await saveAndReopen();
    expect(field('Renewal premium, USD')).toHaveValue('665,500');
    expect(field('Renewal premium, USD')).toBeDisabled();
    expect(button('Saving…')).toHaveAttribute('aria-disabled', 'true');

    save.flush({ ...editing.saved, policyNo: 'PL-7' });

    await waitFor(() => expect(router.url).toBe('/accounts/104'));
  });

  it('accepts its own number again after it is undone', async () => {
    const { user, http, settle, save } = await saveAndReopen();
    broken(save);
    settle();
    expect(field('Policy number')).toHaveValue('PL-7');

    await user.clear(field('Policy number'));
    await user.type(field('Policy number'), '17030212');
    await new Promise((resolve) => setTimeout(resolve, 500));

    http.verify();
    expect(button('Save changes')).toBeEnabled();
  });

  describe('that undoing moves to another group', () => {
    const menu = () =>
      table().getByRole('button', {
        name: 'Actions for Marine Cargo policy 17030212',
        hidden: true,
      });

    async function saveInAnotherGroup() {
      const page = await openAccount(maritime, {
        policies: reply([cargo, liability]),
        query: '?policyGroup=status',
      });
      await editing.fill(page);
      await page.user.selectOptions(field('Status'), 'Pending');
      await page.user.click(button('Save changes'));
      await page.router.navigateByUrl('/accounts/104?policyGroup=status');
      page.settle();
      await waitFor(() => expect(menu()).toHaveFocus());
      return page;
    }

    it('keeps the focus on its menu', async () => {
      const page = await saveInAnotherGroup();

      broken(page.http.expectOne(editing.request));
      page.settle();

      await waitFor(() => expect(menu()).toHaveFocus());
    });

    it('gives the focus back to its menu when that was open', async () => {
      const page = await saveInAnotherGroup();
      const moved = menu();
      await page.user.click(moved);
      expect(screen.getByRole('menuitem', { name: 'Edit policy' })).toHaveFocus();

      broken(page.http.expectOne(editing.request));
      page.settle();

      expect(menu()).not.toBe(moved);
      await waitFor(() => expect(menu()).toHaveFocus());
    });

    it('does not take the focus out of a dialog that its menu opened', async () => {
      const page = await saveInAnotherGroup();
      const moved = menu();
      await page.user.click(moved);
      await page.user.click(screen.getByRole('menuitem', { name: 'Edit policy' }));
      await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
      // As after a click on the background of the dialog.
      (document.activeElement as HTMLElement).blur();

      broken(page.http.expectOne(editing.request));
      page.settle();

      expect(menu()).not.toBe(moved);
      expect(document.body).toHaveFocus();
    });
  });
});

describe('"Try again" after the form was closed', () => {
  beforeEach(() => localStorage.clear());

  const NUMBER = 'PL-2026-0042';
  const tryAgain = () => screen.getByRole('button', { name: 'Try again' });

  /** The save fails, and then the form is closed. */
  async function failAndClose(change: typeof adding, number?: string) {
    const page = await openAccount(maritime, { policies: reply([cargo, liability]) });
    await change.fill(page);
    if (number) {
      await page.user.clear(field('Policy number'));
      await page.user.type(field('Policy number'), number);
      await page.answer(checkNumberUrl(number), reply({ unique: true }));
    }
    await page.user.click(button(change.submit));
    broken(page.http.expectOne(change.request));
    page.settle();
    await page.user.click(button('Cancel'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    page.settle();
    return page;
  }

  async function openEditForm(page: Page) {
    await page.router.navigateByUrl('/accounts/104/policies/5002/edit');
    page.settle();
    await screen.findByRole('dialog');
  }

  it.each([
    ['an added policy', adding, undefined, NUMBER],
    ['an edited policy', editing, 'PL-7', 'PL-7'],
  ])('does not send %s whose number is now in use', async (_, change, number, sent) => {
    const page = await failAndClose(change, number);

    await page.user.click(tryAgain());
    await page.answer(checkNumberUrl(sent), reply({ unique: false }));

    page.http.expectNone(change.request);
    expect(rowNames()).toEqual(change.before);
    expect(screen.getByText('Policy was not saved')).toBeVisible();
    expect(
      screen.getByText(
        `Maritime Logistics Corp, ${sent}. This number is now in use by another policy.`,
      ),
    ).toBeVisible();
    // It would only be refused again.
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('does not check the own number of the policy', async () => {
    const page = await failAndClose(editing);

    await page.user.click(tryAgain());

    page.http.expectNone(checkNumberUrl('17030212'));
    page.http.expectOne(editing.request);
  });

  it('can be used again when the number could not be checked', async () => {
    const page = await failAndClose(adding);

    await page.user.click(tryAgain());
    await page.answer(checkNumberUrl(NUMBER), broken);

    page.http.expectNone(adding.request);
    expect(screen.getByText('Policy was not saved')).toBeVisible();
    await page.user.click(tryAgain());
    await page.answer(checkNumberUrl(NUMBER), reply({ unique: true }));
    page.http.expectOne(adding.request).flush(adding.saved);
    page.settle();
    expect(screen.getByText('Policy added')).toBeVisible();
  });

  it('is no longer offered once the policy is edited again', async () => {
    const page = await failAndClose(editing);
    expect(tryAgain()).toBeVisible();

    await openEditForm(page);

    expect(screen.queryByText('Policy was not saved')).not.toBeInTheDocument();
  });

  it('is still offered while another policy is edited', async () => {
    const page = await failAndClose(editing);

    await page.router.navigateByUrl('/accounts/104/policies/5003/edit');
    page.settle();
    await screen.findByRole('dialog');

    expect(screen.getByText('Policy was not saved')).toBeInTheDocument();
  });

  it('gives way to the form when that opens during the check', async () => {
    const page = await failAndClose(editing, 'PL-7');
    await page.user.click(tryAgain());
    const check = page.http.expectOne(checkNumberUrl('PL-7'));

    await openEditForm(page);

    expect(check.cancelled).toBe(true);
    expect(field('Policy number')).toHaveValue('17030212');
    expect(field('Policy number')).toBeEnabled();
  });

  it('sends what the form holds when it was opened again before the save failed', async () => {
    const page = await openAccount(maritime, { policies: reply([cargo, liability]) });
    await editing.fill(page);
    await page.user.click(button('Save changes'));
    const save = page.http.expectOne(editing.request);
    await page.router.navigateByUrl('/accounts/104');
    page.settle();
    await openEditForm(page);
    broken(save);
    page.settle();
    await page.user.clear(field('Renewal premium, USD'));
    await page.user.type(field('Renewal premium, USD'), '700000');

    await page.user.click(tryAgain());

    expect(page.http.expectOne(editing.request).request.body).toMatchObject({ premium: 700_000 });
  });
});
