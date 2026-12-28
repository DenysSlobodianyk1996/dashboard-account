import type { TestRequest } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';

import { Role, RoleStore } from '../../../../core/role/role-store';
import { atlas, maritime } from '../../testing/accounts';
import {
  block,
  broken,
  openAccount,
  pending,
  recommendationsUrl,
  reply,
} from '../../testing/open-account';
import { discount, riskControl } from '../../testing/recommendations';

const recommendations = () => block('AI-Powered Recommendations');
const row = (title: string) =>
  within(recommendations().getByText(title).closest('li') as HTMLElement);

const switchTo = (role: Role) => TestBed.inject(RoleStore).setRole(role);
const saveUrl = (id: number) => `api/recommendations/${id}`;

const applyButton = (title: string) => row(title).getByRole('button', { name: `Apply: ${title}` });
const both = { recommendations: reply([discount, riskControl]) };
const applied = { ...discount, applied: true };

describe('Recommendations', () => {
  afterEach(() => localStorage.clear());

  it('shows what each one suggests', async () => {
    await openAccount(maritime, { recommendations: reply([discount, riskControl]) });

    expect(recommendations().getAllByRole('listitem')).toHaveLength(2);
    expect(row('Offer 5% premium discount').getByText('Would strengthen retention.')).toBeVisible();
    expect(
      row('Offer 5% premium discount').getByRole('button', {
        name: 'Apply: Offer 5% premium discount',
      }),
    ).toBeEnabled();
  });

  it('applies one for an Underwriter', async () => {
    const { user, http, settle } = await openAccount(maritime, {
      recommendations: reply([discount, riskControl]),
    });

    await user.click(recommendations().getByRole('button', { name: /Apply: Offer/ }));

    const saving = recommendations().getByRole('button', { name: /^Saving…/ });
    await user.click(saving);
    const save = http.expectOne(saveUrl(1));
    expect(save.request.method).toBe('PATCH');
    expect(save.request.body).toEqual({ applied: true });

    save.flush({ ...discount, applied: true });
    settle();

    expect(row(discount.title).getByText('Applied')).toBeVisible();
    expect(row(discount.title).queryByRole('button')).not.toBeInTheDocument();
    expect(row(riskControl.title).getByRole('button', { name: /^Apply/ })).toBeVisible();
    expect(screen.getByText('Recommendation applied')).toBeVisible();
  });

  it('shows one that is applied already, and no button, to a Viewer', async () => {
    const { settle } = await openAccount(maritime, {
      recommendations: reply([applied, riskControl]),
    });
    expect(applyButton(riskControl.title)).toBeVisible();

    switchTo('Viewer');
    settle();

    expect(recommendations().queryByRole('button')).not.toBeInTheDocument();
    expect(row(discount.title).getByText('Applied')).toBeVisible();
    expect(row(riskControl.title).getByText(riskControl.description)).toBeVisible();

    switchTo('Underwriter');
    settle();
    expect(applyButton(riskControl.title)).toBeVisible();
  });

  it('saves two at the same time, each on its own', async () => {
    const { user, answer } = await openAccount(maritime, both);

    await user.click(applyButton(discount.title));
    await user.click(applyButton(riskControl.title));
    await answer(saveUrl(2), broken);

    expect(applyButton(riskControl.title)).toBeVisible();
    expect(row(discount.title).getByRole('button', { name: /^Saving…/ })).toBeVisible();

    await answer(saveUrl(1), reply(applied));

    expect(row(discount.title).getByText('Applied')).toBeVisible();
    expect(applyButton(riskControl.title)).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent(riskControl.title);
  });

  it('keeps the keyboard focus when "Applied" replaces the button', async () => {
    const { user, answer } = await openAccount(maritime, both);
    applyButton(discount.title).focus();

    await user.keyboard('{Enter}');
    expect(row(discount.title).getByRole('button')).toHaveFocus();
    await answer(saveUrl(1), reply(applied));

    expect(document.activeElement).toHaveTextContent(/^Applied$/);
  });

  it('leaves the focus alone when the user has moved on', async () => {
    const { user, answer } = await openAccount(maritime, both);

    await user.click(applyButton(discount.title));
    applyButton(riskControl.title).focus();
    await answer(saveUrl(1), reply(applied));

    expect(applyButton(riskControl.title)).toHaveFocus();
  });

  describe('when saving fails', () => {
    async function failToApply() {
      const page = await openAccount(maritime, both);
      await page.user.click(applyButton(discount.title));
      await page.answer(saveUrl(1), broken);
      return page;
    }
    const alert = () => within(screen.getByRole('alert'));
    const tryAgain = () => alert().getByRole('button', { name: 'Try again' });

    it('changes nothing, and tells it once', async () => {
      await failToApply();

      expect(applyButton(discount.title)).toBeVisible();
      expect(alert().getAllByText('Recommendation was not applied')).toHaveLength(1);
      expect(alert().getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1);
      expect(screen.getByRole('alert')).toHaveTextContent('The server has a problem');
      expect(screen.getByRole('alert')).toHaveTextContent(discount.title);
    });

    it('can try again from the notification', async () => {
      const { user, answer } = await failToApply();

      await user.click(tryAgain());
      expect(row(discount.title).getByRole('button', { name: /^Saving…/ })).toBeVisible();
      expect(document.body).not.toHaveFocus();
      await answer(saveUrl(1), reply(applied));

      expect(row(discount.title).getByText('Applied')).toBeVisible();
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    });

    it('takes the notification away once "Apply" has worked', async () => {
      const { user, answer } = await failToApply();

      await user.click(applyButton(discount.title));
      await answer(saveUrl(1), reply(applied));

      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
    });

    it('does not try again for a Viewer', async () => {
      const { user, http, settle } = await failToApply();
      switchTo('Viewer');
      settle();

      await user.click(tryAgain());

      http.expectNone(saveUrl(1));
      expect(screen.getByText('You have read-only access')).toBeVisible();
    });

    it('can try again after leaving the account, and shows it on return', async () => {
      const { user, router, answer, goTo, settle } = await failToApply();
      await router.navigateByUrl('/dashboard');
      settle();

      await user.click(tryAgain());
      await goTo(maritime, both);
      expect(row(discount.title).getByRole('button', { name: /^Saving…/ })).toBeVisible();
      await answer(saveUrl(1), reply(applied));

      expect(row(discount.title).getByText('Applied')).toBeVisible();
      expect(screen.getByText('Recommendation applied')).toBeVisible();
    });
  });

  it('finishes a save after moving to another account, without changing that page', async () => {
    const other = { ...riskControl, id: 9, accountId: atlas.id };
    const { user, answer, goTo } = await openAccount(maritime, both);

    await user.click(applyButton(discount.title));
    await goTo(atlas, { recommendations: reply([other]) });
    const before = screen.getByRole('region', { name: 'Account Details' }).innerHTML;
    await answer(saveUrl(1), reply(applied));

    expect(screen.getByRole('region', { name: 'Account Details' }).innerHTML).toBe(before);
    expect(screen.getByText(`Maritime Logistics Corp: ${discount.title}`)).toBeVisible();
  });

  it('stays applied when an answer requested before the save ended arrives after it', async () => {
    const { user, answer, goTo, settle } = await openAccount(maritime, both);
    let request!: TestRequest;

    await user.click(applyButton(discount.title));
    await goTo(atlas);
    await goTo(maritime, { recommendations: (sent) => (request = sent) });
    await answer(saveUrl(1), reply(applied));
    both.recommendations(request);
    settle();

    expect(row(discount.title).getByText('Applied')).toBeVisible();
    expect(applyButton(riskControl.title)).toBeVisible();
  });

  it('believes an answer requested after the save ended, such as when the data was reset', async () => {
    const { user, answer, goTo } = await openAccount(maritime, both);
    await user.click(applyButton(discount.title));
    await answer(saveUrl(1), reply(applied));

    await goTo(atlas);
    await goTo(maritime, both);
    expect(applyButton(discount.title)).toBeVisible();

    await user.click(applyButton(discount.title));
    await answer(saveUrl(1), reply(applied));
    expect(row(discount.title).getByText('Applied')).toBeVisible();
  });

  it('says that they are loading', async () => {
    await openAccount(maritime, { recommendations: pending });

    expect(recommendations().getByRole('status')).toHaveTextContent('Loading recommendations');
  });

  it('says that the account has none', async () => {
    await openAccount(maritime, { recommendations: reply([]) });

    expect(
      recommendations().getByRole('heading', { level: 5, name: 'No recommendations' }),
    ).toBeVisible();
    expect(recommendations().queryByRole('list')).not.toBeInTheDocument();
  });

  it('says that they could not be loaded, and can try again', async () => {
    const { user, answer } = await openAccount(maritime, { recommendations: broken });
    expect(
      recommendations().getByRole('heading', {
        level: 5,
        name: 'Recommendations could not be loaded',
      }),
    ).toBeVisible();

    await user.click(recommendations().getByRole('button', { name: 'Try again' }));
    await answer(recommendationsUrl(maritime), both.recommendations);

    expect(recommendations().getAllByRole('listitem')).toHaveLength(2);
    expect(document.body).not.toHaveFocus();
  });
});
