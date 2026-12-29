import { expect, type Page, test } from '@playwright/test';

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

test('keeps an added and then edited policy after a reload, and its premium on the Dashboard', async ({
  page,
}) => {
  const account = page
    .getByRole('region', { name: 'My accounts' })
    .getByRole('row', { name: /Maritime Logistics Corp/ });
  await page.goto('dashboard?q=maritime');
  await expect(account).toContainText('$1.2M');
  await expect(account).toContainText('$1.3M');

  await account.getByRole('link').click();
  await page.getByRole('button', { name: 'Add policy' }).click();
  const form = page.getByRole('dialog', { name: 'Add policy' });
  await form.getByLabel('Policy number').fill('PL-2026-0042');
  await form.getByLabel('Line of business').selectOption('Cyber Liability');
  await form.getByLabel('Renewal premium, USD').fill('1000000');
  await form.getByRole('button', { name: 'Add policy' }).click();
  await expect(page.getByText('PL-2026-0042 is now in the list.')).toBeVisible();
  await expect(page).toHaveURL(/\/accounts\/104$/);

  const table = page.getByRole('region', { name: 'Policies table' });
  await expect(table).toContainText('$2,214,830');
  await page.reload();
  await expect(table).toContainText('$2,214,830');
  await expect(table.getByRole('row', { name: /Cyber Liability PL-2026-0042/ })).toBeVisible();

  await table
    .getByRole('button', { name: 'Actions for Cyber Liability policy PL-2026-0042' })
    .click();
  await page.getByRole('menuitem', { name: 'Edit policy' }).click();
  const editForm = page.getByRole('dialog', { name: 'Edit policy' });
  await editForm.getByLabel('Renewal premium, USD').fill('2000000');
  await editForm.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('PL-2026-0042 now has your changes.')).toBeVisible();
  await expect(table).toContainText('$3,214,830');
  await page.reload();
  await expect(table).toContainText('$3,214,830');

  await page.goto('dashboard?q=maritime');
  await expect(account).toContainText('$3.2M');
  // The rated premium stays.
  await expect(account).toContainText('$1.3M');
});

test('keeps a reply after a reload until the demo data is reset', async ({ page }) => {
  const card = page
    .getByRole('region', { name: 'Communication' })
    .getByRole('article', { name: /^Policy Renewal/ });
  const reply = card.getByRole('button', { name: /^Reply/ });
  const text = 'Yes, please send the options.';

  await page.goto('accounts/104');
  await reply.click();
  await expect(card.getByLabel('Your reply')).toBeFocused();
  await page.keyboard.type(text);
  await card.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Your reply to Michael Roberts was sent.')).toBeVisible();

  await page.reload();
  await expect(card.getByRole('listitem')).toContainText(text);
  await expect(card.getByText('Responded', { exact: true })).toBeVisible();
  await expect(reply).toHaveCount(0);

  await page.getByRole('button', { name: /Open account menu$/ }).click();
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await expect(reply).toBeVisible();
  await expect(card.getByRole('listitem')).toHaveCount(0);
});

test('does not replace a reply that was sent in another tab, and keeps the text', async ({
  page,
}) => {
  const other = await page.context().newPage();
  const cardIn = (tab: Page) =>
    tab
      .getByRole('region', { name: 'Communication' })
      .getByRole('article', { name: /^Policy Renewal/ });
  const writeIn = async (tab: Page, text: string) => {
    await cardIn(tab)
      .getByRole('button', { name: /^Reply/ })
      .click();
    await expect(cardIn(tab).getByLabel('Your reply')).toBeFocused();
    await tab.keyboard.type(text);
  };
  await page.goto('accounts/104');
  await other.goto('accounts/104');
  await writeIn(page, 'From the second tab.');
  await writeIn(other, 'From the first tab.');

  await cardIn(other).getByRole('button', { name: 'Send' }).click();
  await expect(other.getByText('Your reply to Michael Roberts was sent.')).toBeVisible();
  await cardIn(page).getByRole('button', { name: 'Send' }).click();

  await expect(page.getByText('This message already has a reply', { exact: true })).toBeVisible();
  await expect(cardIn(page).getByRole('listitem')).toContainText('From the first tab.');
  await expect(cardIn(page).getByLabel('Your reply')).toHaveValue('From the second tab.');
  await expect(cardIn(page).getByRole('button', { name: 'Send' })).toBeDisabled();
  await page.reload();
  await expect(cardIn(page).getByRole('listitem')).toContainText('From the first tab.');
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
