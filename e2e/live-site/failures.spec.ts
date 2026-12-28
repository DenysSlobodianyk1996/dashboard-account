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
