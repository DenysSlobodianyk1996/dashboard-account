import { expect, Page, test } from '@playwright/test';

const demoDataProblem = 'The demo data could not start';

test.describe('when the browser refuses the service worker', () => {
  const refuse = (page: Page) =>
    page.addInitScript(() => {
      // What Chrome does when the visitor blocks site data.
      if (sessionStorage.getItem('allow-worker')) return;
      navigator.serviceWorker.getRegistrations = () =>
        Promise.reject(new DOMException('Access denied', 'SecurityError'));
    });

  test('says so once instead of reporting the account as missing, and can retry', async ({
    page,
  }) => {
    await refuse(page);
    await page.goto('accounts/101');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(demoDataProblem);
    await expect(page.getByRole('alert')).toBeEmpty();

    await page.evaluate(() => sessionStorage.setItem('allow-worker', 'yes'));
    await page.getByRole('button', { name: 'Reload page' }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme GmbH');
  });
});

test('opens with the same message when the service worker never activates', async ({
  context,
  page,
}) => {
  await context.route('**/mockServiceWorker.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `addEventListener('install', (event) => event.waitUntil(Promise.reject(new Error('Failed'))));`,
    }),
  );
  await page.goto('accounts/101');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(demoDataProblem, {
    timeout: 10_000,
  });
  await expect(page.getByRole('banner')).toBeVisible();
});

test.describe('when the file of a page is gone', () => {
  /** Finds the hashed files that only the Dashboard needs, then makes them fail as after a deploy. */
  async function removeDashboardFiles(page: Page) {
    const scripts = new Set<string>();
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.add(request.url());
    });
    await page.goto('accounts/101');
    await expect(page.getByRole('heading', { name: 'Acme GmbH' })).toBeVisible();
    const accountScripts = new Set(scripts);
    await page.goto('dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

    const files = [...scripts].filter((url) => !accountScripts.has(url));
    expect(files).not.toHaveLength(0);
    // On the context, because requests of a page with a service worker come from that worker.
    const isRemoved = (url: URL) => files.includes(url.href);
    await page.context().route(isRemoved, (route) => route.fulfill({ status: 404 }));
    return () => page.context().unroute(isRemoved);
  }

  test('keeps the current page and offers to open the wanted one', async ({ page }) => {
    const restoreFiles = await removeDashboardFiles(page);
    await page.goto('accounts/101');
    // The router keeps a page only once it has opened.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme GmbH');
    const navigation = page.getByRole('navigation', { name: 'Main' });
    await navigation.getByRole('link', { name: 'Dashboard' }).click();

    await expect(page.getByRole('alert')).toContainText('The page could not be loaded');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme GmbH');

    await restoreFiles();
    await page.getByRole('button', { name: 'Reload' }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('says so in place of the first page and keeps its address', async ({ page }) => {
    const restoreFiles = await removeDashboardFiles(page);
    await page.goto('dashboard?q=marine');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'This page could not be loaded',
    );
    await expect(page).toHaveURL(/\/dashboard\?q=marine$/);

    await restoreFiles();
    await page.getByRole('button', { name: 'Reload page' }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dashboard');
    await expect(page).toHaveURL(/\/dashboard\?q=marine$/);
  });
});
