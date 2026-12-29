import { Location } from '@angular/common';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { App } from './app';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { DemoApi, IN_BROWSER_API_LOADER } from './core/api/demo-api';
import { RoleStore } from './core/role/role-store';
import { RELOAD_PAGE } from './core/routing/reload-page';
import { atlas } from './features/account/testing/accounts';

type Answer = (request: TestRequest) => void;

const acme: Answer = (request) => request.flush({ ...atlas, id: 101, name: 'Acme GmbH' });
const missing: Answer = (request) => request.flush({}, { status: 404, statusText: 'Not Found' });
const broken: Answer = (request) =>
  request.flush({}, { status: 500, statusText: 'Internal Server Error' });

/** Opens the address and answers the request for its account, when it has one. */
async function openApp(url: string, answer?: Answer) {
  const { fixture } = await render(App, {
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  answerOpenTaskCount();
  await goTo(url, answer);
  return { settle: () => fixture.whenStable() };
}

/** Opens the Dashboard and leaves its blocks empty. Their own tests cover their data. */
async function openDashboardPage(url: string) {
  const { fixture } = await render(App, {
    providers: [...appConfig.providers, provideHttpClientTesting()],
  });
  answerOpenTaskCount();
  await TestBed.inject(Router).navigateByUrl(url);
  await vi.waitFor(() => screen.getByRole('heading', { level: 1, name: 'Dashboard' }));
  // The blocks that follow the address ask for their data in an effect.
  fixture.detectChanges();
  for (const request of TestBed.inject(HttpTestingController).match(() => true)) request.flush([]);
  await fixture.whenStable();
}

/** The header asks for the count on every page. */
function answerOpenTaskCount() {
  TestBed.inject(HttpTestingController)
    .expectOne(({ url }) => url.endsWith('/workQueue'))
    .flush([], { headers: { 'X-Total-Count': '12' } });
}

async function goTo(url: string, answer?: Answer) {
  const opened = TestBed.inject(Router).navigateByUrl(url);
  if (answer) await answerAccount(answer);
  await opened;
  answerAccountBlocks();
  await TestBed.inject(ApplicationRef).whenStable();
}

/** Leaves the blocks of the account page empty, when it is open. Their own tests cover their data. */
function answerAccountBlocks() {
  TestBed.inject(ApplicationRef).tick();
  TestBed.inject(HttpTestingController)
    .match(({ url, params }) => params.has('accountId') || url.endsWith('/linesOfBusiness'))
    .forEach((request) => request.flush([]));
}

async function answerAccount(answer: Answer) {
  const http = TestBed.inject(HttpTestingController);
  answer(await vi.waitFor(() => http.expectOne(({ url }) => url.includes('/accounts/'))));
}

function currentAddress(): string {
  return TestBed.inject(Location).path(true);
}

describe('routes', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('opens the Dashboard from the root address', async () => {
    await openDashboardPage('/');

    expect(currentAddress()).toBe('/dashboard');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
    expect(document.title).toBe('Dashboard | Underwriting Workbench');
  });

  it('has a My Accounts section on the Dashboard for links to lead to', async () => {
    await openDashboardPage('/dashboard#my-accounts');

    expect(currentAddress()).toBe('/dashboard#my-accounts');
    expect(screen.getByRole('region', { name: 'My accounts' })).toHaveAttribute(
      'id',
      'my-accounts',
    );
  });

  it.each(['/unknown', '/accounts', '/dashboard/unknown'])(
    'shows a not found page with a link to the Dashboard at %s',
    async (url) => {
      await openApp(url);

      expect(currentAddress()).toBe(url);
      expect(
        screen.getByRole('heading', { level: 1, name: 'This page does not exist' }),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveAttribute(
        'href',
        '/dashboard',
      );
      expect(document.title).toBe('Page not found | Underwriting Workbench');
    },
  );

  describe('account', () => {
    it('loads the account before it opens the page', async () => {
      await openApp('/accounts/101', acme);

      expect(screen.getByRole('heading', { level: 1, name: 'Acme GmbH' })).toBeVisible();
      expect(document.title).toBe('Acme GmbH | Underwriting Workbench');
    });

    it.each(['/accounts/999', '/accounts/999/policies/new', '/accounts/999/policies/5001/edit'])(
      'says that an unknown account does not exist at %s',
      async (url) => {
        await openApp(url, missing);

        expect(currentAddress()).toBe(url);
        expect(
          screen.getByRole('heading', { level: 1, name: 'This account does not exist' }),
        ).toBeVisible();
        expect(screen.getAllByRole('heading')).toHaveLength(1);
        expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toBeVisible();
        expect(screen.getByRole('alert')).toBeEmptyDOMElement();
        expect(document.title).toBe('Account not found | Underwriting Workbench');
      },
    );

    it('explains any other failure and can try again', async () => {
      const { settle } = await openApp('/accounts/101/policies/new', broken);
      expect(
        screen.getByRole('heading', { level: 1, name: 'This account could not be loaded' }),
      ).toBeVisible();
      expect(screen.getByText(/The server has a problem/)).toBeVisible();
      expect(document.title).toBe('Account not loaded | Underwriting Workbench');

      await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
      await answerAccount(acme);

      expect(await screen.findByRole('heading', { level: 1, name: 'Add policy' })).toBeVisible();
      answerAccountBlocks();
      await settle();
      expect(document.title).toBe('Add policy | Underwriting Workbench');
      expect(currentAddress()).toBe('/accounts/101/policies/new');
    });

    it('replaces the account when the address changes to another one', async () => {
      await openApp('/accounts/999', missing);

      await goTo('/accounts/101', acme);
      expect(screen.getByRole('heading', { level: 1, name: 'Acme GmbH' })).toBeVisible();

      await goTo('/accounts/998', missing);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('does not exist');
    });
  });

  describe('adding and editing policies', () => {
    const addresses = [
      ['/accounts/101/policies/new', 'Add policy'],
      ['/accounts/101/policies/5001/edit', 'Edit policy'],
    ];

    it.each(addresses)('opens %s for an Underwriter', async (url, heading) => {
      await openApp(url, acme);

      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      expect(document.title).toBe(`${heading} | Underwriting Workbench`);
    });

    it.each(addresses)('sends a Viewer from %s to the account with a warning', async (url) => {
      localStorage.setItem('dashboard-account.role', 'Viewer');

      await openApp(url, acme);

      expect(currentAddress()).toBe('/accounts/101');
      expect(screen.getByRole('heading', { level: 1, name: 'Acme GmbH' })).toBeVisible();
      expect(screen.getByText('You have read-only access')).toBeVisible();
    });

    it.each(addresses)('does the same when the role changes to Viewer on %s', async (url) => {
      const { settle } = await openApp(url, acme);

      TestBed.inject(RoleStore).setRole('Viewer');
      await settle();

      await vi.waitFor(() => expect(currentAddress()).toBe('/accounts/101'));
      expect(await screen.findByRole('heading', { level: 1, name: 'Acme GmbH' })).toBeVisible();
      answerAccountBlocks();
      expect(screen.getAllByText('You have read-only access')).toHaveLength(1);
    });

    it('leaves a Viewer on the account page without a warning', async () => {
      const { settle } = await openApp('/accounts/101', acme);

      TestBed.inject(RoleStore).setRole('Viewer');
      await settle();

      expect(currentAddress()).toBe('/accounts/101');
      expect(screen.queryByText('You have read-only access')).not.toBeInTheDocument();
    });

    it('shows the not found page at an incomplete policy address', async () => {
      await openApp('/accounts/101/policies');

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('page does not exist');
    });
  });

  describe('when the demo data cannot start', () => {
    async function openWithoutDemoData(url: string) {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      let startLate: () => void = () => undefined;
      const start = () => new Promise<void>((resolve) => (startLate = resolve));
      const reloadPage = vi.fn();
      const createInBrowserApi = () => ({ start, reset: vi.fn() });
      await render(App, {
        providers: [
          ...appConfig.providers,
          provideHttpClientTesting(),
          { provide: IN_BROWSER_API_LOADER, useValue: async () => ({ createInBrowserApi }) },
          { provide: RELOAD_PAGE, useValue: reloadPage },
        ],
        configureTestBed: (testBed) => {
          vi.useFakeTimers();
          void testBed.inject(DemoApi).start();
          vi.advanceTimersByTime(5_100);
          vi.useRealTimers();
        },
      });
      void TestBed.inject(Router).navigateByUrl(url);
      await screen.findByRole('heading', { level: 1 });
      return { reloadPage, startLate };
    }

    afterEach(() => vi.restoreAllMocks());

    it.each(['/accounts/101', '/dashboard'])(
      'says so once at %s, without asking the host for the data',
      async (url) => {
        await openWithoutDemoData(url);

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
          'The demo data could not start',
        );
        expect(screen.getByRole('alert')).toBeEmptyDOMElement();
        TestBed.inject(HttpTestingController).expectNone(() => true);
      },
    );

    it('can try again by reloading the page', async () => {
      const { reloadPage } = await openWithoutDemoData('/accounts/101');

      await userEvent.click(screen.getByRole('button', { name: 'Reload page' }));

      expect(reloadPage).toHaveBeenCalledOnce();
    });

    it('opens the page by itself when the demo data starts late', async () => {
      const { startLate } = await openWithoutDemoData('/accounts/101');

      startLate();
      await answerAccount(acme);
      answerOpenTaskCount();

      expect(await screen.findByRole('heading', { level: 1, name: 'Acme GmbH' })).toBeVisible();
      answerAccountBlocks();
      expect(screen.getByRole('banner')).toHaveTextContent('12 open tasks');
      expect(screen.queryByText('The demo data could not start')).not.toBeInTheDocument();
    });
  });

  describe('when the file of a page cannot be loaded', () => {
    async function openWithoutDashboardFile(url: string, answer?: Answer) {
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const reloadPage = vi.fn();
      const loadComponent = () =>
        Promise.reject(new TypeError('Failed to fetch dynamically imported module'));
      const brokenRoutes = routes.map((route) =>
        route.path === 'dashboard' ? { ...route, loadComponent } : route,
      );
      await render(App, {
        providers: [
          ...appConfig.providers,
          provideHttpClientTesting(),
          { provide: RELOAD_PAGE, useValue: reloadPage },
        ],
        configureTestBed: (testBed) => testBed.inject(Router).resetConfig(brokenRoutes),
      });
      answerOpenTaskCount();
      await goTo(url, answer);
      return { reloadPage };
    }

    async function openDashboard(query = '') {
      await expect(goTo(`/dashboard${query}`)).rejects.toThrow('Failed to fetch');
      await TestBed.inject(ApplicationRef).whenStable();
    }

    afterEach(() => vi.restoreAllMocks());

    it('keeps the current page and offers to load the wanted one', async () => {
      const { reloadPage } = await openWithoutDashboardFile('/accounts/101', acme);

      await openDashboard('?q=marine');

      expect(screen.getByRole('alert')).toHaveTextContent('The page could not be loaded');
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Acme GmbH');
      expect(currentAddress()).toBe('/accounts/101');

      await userEvent.click(screen.getByRole('button', { name: 'Reload' }));

      expect(currentAddress()).toBe('/dashboard?q=marine');
      expect(reloadPage).toHaveBeenCalledOnce();
    });

    it('shows one notification, for the page wanted last', async () => {
      await openWithoutDashboardFile('/accounts/101', acme);

      await openDashboard();
      await openDashboard('?q=marine');

      await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
      expect(currentAddress()).toBe('/dashboard?q=marine');
    });

    it('says so in place of the first page, at its address', async () => {
      const { reloadPage } = await openWithoutDashboardFile('/dashboard?q=marine');

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        'This page could not be loaded',
      );
      expect(screen.getByRole('alert')).toBeEmptyDOMElement();
      expect(currentAddress()).toBe('/dashboard?q=marine');
      expect(document.title).toBe('Page not loaded | Underwriting Workbench');

      await userEvent.click(screen.getByRole('button', { name: 'Reload page' }));
      expect(reloadPage).toHaveBeenCalledOnce();
    });

    it('still opens other pages after the first one failed', async () => {
      await openWithoutDashboardFile('/dashboard');

      await goTo('/accounts/101', acme);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Acme GmbH');
    });
  });
});
