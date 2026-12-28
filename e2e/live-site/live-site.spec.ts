import { expect, test } from '@playwright/test';

test('opens the same account again after a reload', async ({ page }) => {
  await page.goto('accounts/101');
  await expect(page.getByRole('heading', { name: 'Acme GmbH' })).toBeVisible();

  const response = await page.reload();

  // The status shows that the page came from `404.html`.
  expect(response?.status()).toBe(404);
  await expect(page).toHaveURL(/\/dashboard-account\/accounts\/101$/);
  await expect(page.getByRole('heading', { name: 'Acme GmbH' })).toBeVisible();
});

test('keeps an edit after a reload until the demo data is reset', async ({ page }) => {
  const accountName = page.getByRole('heading', { level: 1 });
  await page.goto('accounts/101');
  await expect(accountName).toHaveText('Acme GmbH');

  // No screen edits an account, so the page sends the request itself.
  const status = await page.evaluate(async () => {
    const body = JSON.stringify({ name: 'Edited account' });
    return (await fetch('api/accounts/101', { method: 'PATCH', body })).status;
  });
  expect(status).toBe(200);
  await page.reload();
  await expect(accountName).toHaveText('Edited account');

  await page.getByRole('button', { name: /Open account menu$/ }).click();
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await expect(accountName).toHaveText('Acme GmbH');

  await page.reload();
  await expect(accountName).toHaveText('Acme GmbH');
});
