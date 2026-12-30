import type { TestRequest } from '@angular/common/http/testing';
import { screen, within } from '@testing-library/angular';

import { atlas, maritime } from './testing/accounts';
import { block, broken, openAccount, reply } from './testing/open-account';
import { renewal } from './testing/messages';
import { cargo } from './testing/policies';
import { discount } from './testing/recommendations';

const detail = (label: string) => screen.getByText(label).nextElementSibling?.textContent?.trim();
const headings = () =>
  screen
    .getAllByRole('heading')
    .map(({ tagName, textContent }) => `${tagName} ${textContent?.trim()}`);

describe('AccountPage', () => {
  it('says who the account is', async () => {
    await openAccount(maritime);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Maritime Logistics Corp');
    expect(screen.getByRole('img', { name: 'Maritime Logistics Corp logo' })).toBeVisible();
    expect(screen.getByText(/425 Harbor Boulevard, Suite 300/)).toHaveTextContent(
      'Seattle, WA 98104',
    );
    expect(detail('Existing account')).toBe('54383');
    expect(detail('Broker')).toBe('Marsh McLennan');
    expect(detail('Underwriter')).toBe('Kate Johnson');
  });

  it('labels the number of an account that is not insured yet', async () => {
    await openAccount(atlas);

    expect(detail('New account')).toBe('54790');
    expect(screen.queryByText('Existing account')).not.toBeInTheDocument();
  });

  it.each([
    ['Atlas Freight Services', 'AF'],
    ['Real Estate Group, LLC', 'RE'],
    ['Lloyds', 'L'],
  ])('shows the initials of %s, which has no logo', async (name, initials) => {
    await openAccount({ ...atlas, name });

    expect(screen.getByText(initials)).toBeVisible();
    expect(screen.queryByRole('img', { name: /logo/ })).not.toBeInTheDocument();
  });

  it('leads back to the Dashboard and to My accounts', async () => {
    const { user, router } = await openAccount(maritime);
    const breadcrumb = within(screen.getByRole('navigation', { name: 'Breadcrumb' }));

    expect(breadcrumb.getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(breadcrumb.getByText('Maritime Logistics Corp')).toHaveAttribute('aria-current', 'page');

    await user.click(breadcrumb.getByRole('link', { name: 'Accounts' }));
    await vi.waitFor(() => expect(router.url).toBe('/dashboard#my-accounts'));
  });

  describe('Needs Attention', () => {
    it('lists each item with its date or its open claims', async () => {
      await openAccount(maritime);

      const [survey, claims] = block('Needs Attention').getAllByRole('listitem');

      expect(within(survey).getByText('Marine Survey Required')).toBeVisible();
      expect(within(survey).getByText('Scheduled for 06/12/2025')).toBeVisible();
      expect(within(claims).getByText('Claims Review Required')).toBeVisible();
      expect(within(claims).getByText('3 open claims // $245,000 total')).toBeVisible();
    });

    it('counts a single claim', async () => {
      await openAccount({
        ...maritime,
        attentionItems: [
          { title: 'Claims Review', openClaims: 1, claimsAmount: 900, action: 'View claims' },
        ],
      });

      expect(block('Needs Attention').getByText('1 open claim // $900 total')).toBeVisible();
    });

    it('warns that its links have no screen', async () => {
      const { user } = await openAccount(maritime);

      await user.click(block('Needs Attention').getByRole('button', { name: 'View claims' }));

      expect(await screen.findByText('Not available in this demo')).toBeVisible();
      expect(screen.getByText('View claims has no screen yet.')).toBeVisible();
    });

    it('is left out when there are no items', async () => {
      await openAccount(atlas);

      expect(screen.queryByText('Needs Attention')).not.toBeInTheDocument();
    });
  });

  it('has its blocks in the order of the design', async () => {
    await openAccount(maritime, {
      policies: reply([cargo]),
      recommendations: reply([discount]),
      messages: reply([renewal]),
    });

    expect(headings()).toEqual([
      'H1 Maritime Logistics Corp',
      'H2 Needs Attention',
      'H3 Marine Survey Required',
      'H3 Claims Review Required',
      'H2 Performance Metrics',
      'H3 Winnability',
      'H3 Loss Ratio',
      'H3 Premium Growth',
      'H3 Exposure Distribution',
      'H2 Policies',
      'H3 Marine Cargo',
      'H2 Account Status',
      'H2 Compliance & Documentation',
      'H2 Account Details',
      'H3 Winnability',
      'H4 Overall Score',
      'H4 Historical trend',
      'H4 Position',
      'H4 Increasing Winnability',
      'H4 Decreasing Winnability',
      'H4 AI-Powered Recommendations',
      'H2 Communication',
      'H3 Policy Renewal',
      'H2 Policies',
    ]);
  });

  describe('loading', () => {
    it('requests the policies, the recommendations and the messages once each', async () => {
      const { http, settle } = await openAccount(maritime);

      settle();

      http.verify();
    });

    it.each([
      ['policies', { policies: broken }],
      ['recommendations', { recommendations: broken }],
      ['messages', { messages: broken }],
    ])('says why the %s could not be loaded', async (_, answers) => {
      await openAccount(maritime, answers);

      expect(screen.getByRole('alert')).toHaveTextContent('The server has a problem');
      expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
    });

    it('drops the requests of the previous account when it moves to another one', async () => {
      const late: TestRequest[] = [];
      const leaveOpen = (request: TestRequest) => void late.push(request);
      const { http, goTo } = await openAccount(maritime, {
        policies: leaveOpen,
        recommendations: leaveOpen,
        messages: leaveOpen,
      });

      await goTo(atlas);

      expect(late.map(({ cancelled }) => cancelled)).toEqual([true, true, true]);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Atlas Freight Services');
      expect(screen.queryByText('Needs Attention')).not.toBeInTheDocument();
      expect(document.body).not.toHaveTextContent('Maritime');
      http.verify();
    });

    it('ignores an account that answers after the user has moved on', async () => {
      const { http, router, goTo } = await openAccount(maritime);
      const acme = { ...atlas, id: 101, name: 'Acme GmbH' };

      void router.navigateByUrl(`/accounts/${acme.id}`);
      const late = await vi.waitFor(() => http.expectOne('api/accounts/101'));
      await goTo(atlas);

      expect(late.cancelled).toBe(true);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Atlas Freight Services');
    });
  });
});
