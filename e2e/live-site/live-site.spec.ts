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

test('keeps an applied recommendation after a reload until the demo data is reset', async ({
  page,
}) => {
  const recommendations = page.getByRole('region', { name: 'AI-Powered Recommendations' });
  const apply = recommendations.getByRole('button', { name: /^Apply: Offer 5% premium discount/ });
  const applied = recommendations.getByText('Applied', { exact: true });

  await page.goto('accounts/104');
  await apply.click();
  await expect(applied).toBeVisible();

  await page.reload();
  await expect(applied).toBeVisible();
  await expect(apply).toHaveCount(0);

  await page.getByRole('button', { name: /Open account menu$/ }).click();
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await expect(apply).toBeVisible();
  await expect(applied).toHaveCount(0);
});

test('shows the new account premium on the Dashboard after a policy is added, also after a reload', async ({
  page,
}) => {
  const account = page
    .getByRole('region', { name: 'My accounts' })
    .getByRole('row', { name: /Maritime Logistics Corp/ });
  await page.goto('dashboard?q=maritime');
  await expect(account).toContainText('$1.2M');
  await expect(account).toContainText('$1.3M');

  // The policy form is not built yet, so the page sends the request itself.
  const status = await page.evaluate(async () => {
    const body = JSON.stringify({ accountId: 104, lob: 'Property', premium: 1000000 });
    return (await fetch('api/policies', { method: 'POST', body })).status;
  });
  expect(status).toBe(201);

  for (let reload = 1; reload <= 2; reload++) {
    await page.reload();
    await expect(account).toContainText('$2.2M');
    // The rated premium stays.
    await expect(account).toContainText('$1.3M');
  }
});

test('opens a copied Dashboard address, and the same view again after a reload', async ({
  page,
}) => {
  const address =
    'dashboard?queue=pending-review&queuePage=2&q=marsh&status=under-review&sort=premium&order=desc&group=status';
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  const queue = page.getByRole('region', { name: 'Work Queue' });

  async function expectView() {
    await expect(page).toHaveURL(address);
    await expect(queue.getByRole('tab', { selected: true })).toHaveText('Pending review (8)');
    await expect(queue.getByText('7–8 of 8')).toBeVisible();
    await expect(myAccounts.getByRole('searchbox')).toHaveValue('marsh');
    await expect(myAccounts.locator('th[scope="rowgroup"]')).toHaveText([
      /Under review\s+3 accounts/,
    ]);
    await expect(myAccounts.getByRole('rowheader').getByRole('link')).toHaveText([
      'NorthStar Financial Group',
      'Summit Construction Partners',
      'Atlas Freight Services',
    ]);
  }

  await page.goto(address);
  await expectView();
  await page.reload();
  await expectView();

  await myAccounts.getByRole('link', { name: 'Atlas Freight Services' }).click();
  await expect(page.getByRole('heading', { name: 'Atlas Freight Services' })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard-account\/accounts\/\d+$/);
});
