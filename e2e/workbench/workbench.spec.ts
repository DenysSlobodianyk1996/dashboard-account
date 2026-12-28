import { expect, test } from '@playwright/test';

test('a Viewer who opens an add policy address lands on the account page', async ({ page }) => {
  await page.goto('');
  await expect(page).toHaveURL('/dashboard');
  await expect(page.getByRole('banner')).toContainText('12 open tasks');

  await page.goto('accounts/101');
  await expect(page.getByRole('heading', { name: 'Acme GmbH' })).toBeVisible();

  await page.getByRole('button', { name: /Open account menu$/ }).click();
  await page.getByRole('radio', { name: 'Viewer: read only' }).check();
  await page.goto('accounts/101/policies/new');

  await expect(page).toHaveURL('/accounts/101');
  await expect(page.getByRole('heading', { name: 'Acme GmbH' })).toBeVisible();
  await expect(page.getByText('You have read-only access')).toBeVisible();
});

test.describe('in a window too low for the whole Dashboard', () => {
  test.use({ viewport: { width: 1280, height: 560 } });

  test('"Accounts" scrolls to My Accounts', async ({ page }) => {
    const myAccounts = page.getByRole('region', { name: 'My accounts' });
    await page.goto('dashboard');
    await expect(myAccounts).toBeVisible();
    await expect(myAccounts).not.toBeInViewport();

    await page.goto('accounts/101');
    const navigation = page.getByRole('navigation', { name: 'Main' });
    await navigation.getByRole('link', { name: 'Accounts' }).click();

    await expect(page).toHaveURL('/dashboard#my-accounts');
    await expect(myAccounts).toBeInViewport({ ratio: 1 });
    await expect(myAccounts).toBeFocused();
  });
});
