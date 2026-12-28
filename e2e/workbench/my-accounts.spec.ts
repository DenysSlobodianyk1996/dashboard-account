import { expect, test } from '@playwright/test';

test('My Accounts is paged beside the Work Queue, restored from its address and leads to an account', async ({
  page,
}) => {
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  const queue = page.getByRole('region', { name: 'Work Queue' });
  const names = myAccounts.getByRole('rowheader').getByRole('link');

  await page.goto('dashboard');
  await expect(names).toHaveText([
    'NAMEX Tech Solutions',
    'Alliance Healthcare Systems',
    'Maritime Logistics Corp',
    'GreenField Energy Ltd',
  ]);
  await expect(myAccounts.getByText('1–4 of 12')).toBeVisible();

  await queue.getByRole('button', { name: 'Next page' }).click();
  await expect(queue.getByText('7–12 of 12')).toBeVisible();
  await myAccounts.getByRole('button', { name: 'Next page' }).press('Enter');
  await expect(page).toHaveURL('/dashboard?queuePage=2&page=2');
  await expect(names.first()).toHaveText('Acme GmbH');

  await page.reload();
  await expect(myAccounts.getByText('5–8 of 12')).toBeVisible();
  await expect(queue.getByText('7–12 of 12')).toBeVisible();

  await page.goBack();
  await expect(myAccounts.getByText('1–4 of 12')).toBeVisible();
  await expect(queue.getByText('7–12 of 12')).toBeVisible();
  await page.goForward();
  await expect(names.first()).toHaveText('Acme GmbH');

  await names.first().click();
  await expect(page).toHaveURL('/accounts/101');
});

test('pages that are too high in both tables are corrected together', async ({ page }) => {
  await page.goto('dashboard?queuePage=99&page=99');

  await expect(page).toHaveURL('/dashboard?queuePage=2&page=3');
  await expect(page.getByText('7–12 of 12')).toBeVisible();
  await expect(page.getByText('9–12 of 12')).toBeVisible();
});

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 834, height: 1112 } });

  test('the table scrolls inside its block, not the page', async ({ page }) => {
    await page.goto('dashboard');
    const lastMenu = page
      .getByRole('region', { name: 'My accounts' })
      .getByRole('button', { name: 'Actions for GreenField Energy Ltd' });
    await expect(lastMenu).toBeAttached();
    // The blocks above still move this one while they load.
    await expect(page.getByText(/^Loading/)).toHaveCount(0);
    await expect(lastMenu).not.toBeInViewport();

    await lastMenu.focus();

    await expect(lastMenu).toBeInViewport({ ratio: 1 });
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await pageWidth()).toBe(834);
  });
});
