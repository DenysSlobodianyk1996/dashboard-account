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

test('an account is found by searching, filtering and sorting, with a shareable address', async ({
  page,
  browser,
}) => {
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  const names = myAccounts.getByRole('rowheader').getByRole('link');
  const ownSearch = myAccounts.getByRole('searchbox');
  const headerSearch = page.getByRole('banner').getByRole('searchbox');

  await page.goto('dashboard');
  await myAccounts.getByRole('button', { name: 'Filter' }).press('Enter');
  await expect(page.getByRole('checkbox', { name: 'Active' })).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(myAccounts.getByText('1–4 of 7')).toBeVisible();
  await expect(myAccounts.getByRole('button', { name: 'Filter (1)' })).toBeFocused();

  await myAccounts.getByRole('button', { name: 'Sort' }).click();
  await page.getByRole('radio', { name: 'Premium' }).check();
  await page.getByRole('radio', { name: 'Descending' }).check();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(names).toHaveText([
    'NAMEX Tech Solutions',
    'Maritime Logistics Corp',
    'QuantumTech Industries',
    'BlueRiver Foods',
  ]);
  await myAccounts.getByRole('button', { name: 'Next page' }).click();
  await expect(names.first()).toHaveText('Harborview Hospitality');

  await page.reload();
  await expect(myAccounts.getByText('5–7 of 7')).toBeVisible();
  await expect(names.first()).toHaveText('Harborview Hospitality');

  await names.first().click();
  await expect(page.getByRole('heading', { name: 'Harborview Hospitality' })).toBeVisible();
  await page.goBack();
  await expect(myAccounts.getByText('5–7 of 7')).toBeVisible();

  await ownSearch.pressSequentially('willis');
  await expect(headerSearch).toHaveValue('willis');
  await expect(names).toHaveText([
    'NAMEX Tech Solutions',
    'QuantumTech Industries',
    'Harborview Hospitality',
  ]);
  await expect(page).toHaveURL('/dashboard?status=active&sort=premium&order=desc&q=willis');

  const other = await browser.newPage();
  await other.goto(page.url());
  await expect(other.getByRole('rowheader').getByRole('link')).toHaveText([
    'NAMEX Tech Solutions',
    'QuantumTech Industries',
    'Harborview Hospitality',
  ]);
  await other.close();

  await page.goBack();
  await expect(ownSearch).toHaveValue('');
  await expect(myAccounts.getByText('5–7 of 7')).toBeVisible();

  await myAccounts.getByRole('button', { name: 'Remove filter Status: Active' }).press('Enter');
  await expect(myAccounts.getByRole('button', { name: 'Filter', exact: true })).toBeFocused();
  await expect(myAccounts.getByText('1–4 of 12')).toBeVisible();
});

test('accounts are grouped with the keyboard, and a group continues on the next page', async ({
  page,
}) => {
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  const names = myAccounts.getByRole('rowheader').getByRole('link');
  const headings = myAccounts.locator('th[scope="rowgroup"]');
  const groupButton = myAccounts.getByRole('button', { name: 'Group' });

  await page.goto('dashboard');
  await groupButton.press('Enter');
  await expect(page.getByRole('menuitemradio', { name: 'No grouping' })).toBeFocused();
  await expect(page.getByRole('menuitemradio', { name: 'No grouping' })).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/dashboard?group=status');
  await expect(groupButton).toBeFocused();
  await expect(headings).toHaveText([/Active\s+7 accounts/]);
  // In the order of the design.
  await expect(names).toHaveText([
    'NAMEX Tech Solutions',
    'Maritime Logistics Corp',
    'Acme GmbH',
    'QuantumTech Industries',
  ]);

  await myAccounts.getByRole('button', { name: 'Next page' }).click();
  await expect(headings).toHaveText([/Active\s+7 accounts/, /Under review\s+5 accounts/]);
  await expect(names).toHaveText([
    'Real Estate Group, LLC',
    'Harborview Hospitality',
    'BlueRiver Foods',
    'Alliance Healthcare Systems',
  ]);

  await page.reload();
  await expect(headings).toHaveText([/Active\s+7 accounts/, /Under review\s+5 accounts/]);

  // Grouped by status, filtered by one status, searched and sorted.
  await page.goto('dashboard?group=status&status=under-review&q=marsh&sort=premium&order=desc');
  await expect(headings).toHaveText([/Under review\s+3 accounts/]);
  await expect(names).toHaveText([
    'NorthStar Financial Group',
    'Summit Construction Partners',
    'Atlas Freight Services',
  ]);
});

test('a search for something invisible in the table finds nothing, and is cleared', async ({
  page,
}) => {
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  await page.goto('dashboard');

  // The street of Acme GmbH, which only its account page shows.
  await myAccounts.getByRole('searchbox').fill('Lindenstrasse');
  await expect(myAccounts.getByRole('heading', { name: 'No accounts match' })).toBeVisible();
  await myAccounts.getByRole('button', { name: 'Clear filters' }).press('Enter');

  await expect(myAccounts.getByText('1–4 of 12')).toBeVisible();
  await expect(myAccounts.getByRole('searchbox')).toHaveValue('');
  await expect(page.locator('body')).not.toBeFocused();
});

test.describe('in a window too low for the whole Dashboard', () => {
  test.use({ viewport: { width: 1280, height: 560 } });

  test('Enter in the header moves to My Accounts, also from an account page', async ({ page }) => {
    const myAccounts = page.getByRole('region', { name: 'My accounts' });
    const headerSearch = page.getByRole('banner').getByRole('searchbox');

    await page.goto('accounts/101');
    await headerSearch.fill('marine');
    await headerSearch.press('Enter');
    await expect(page).toHaveURL('/dashboard?q=marine#my-accounts');
    await expect(myAccounts.getByText('1–2 of 2')).toBeInViewport();
    await expect(myAccounts).toBeFocused();

    // The same search again, after scrolling away.
    await headerSearch.press('Enter');
    await expect(myAccounts).toBeFocused();
    await expect(myAccounts.getByText('1–2 of 2')).toBeInViewport();
  });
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

test('Filter and Sort stay open for clicks beside their controls, and close when the keyboard leaves', async ({
  page,
}) => {
  const myAccounts = page.getByRole('region', { name: 'My accounts' });
  const filterButton = myAccounts.getByRole('button', { name: 'Filter' });
  const filter = page.getByRole('dialog', { name: 'Filter accounts' });
  const sort = page.getByRole('dialog', { name: 'Sort accounts' });

  await page.goto('dashboard');
  await filterButton.click();
  await expect(filter.getByRole('checkbox', { name: 'Active' })).toBeFocused();
  await filter.getByText('Status').click();
  await filter.getByText('Under review').click();
  // The empty space inside the edge of the panel.
  await filter.click({ position: { x: 4, y: 4 } });
  await filter.getByText('Medium').click();
  await expect(filter.getByRole('checkbox', { name: 'Under review' })).toBeChecked();
  await expect(filter.getByRole('checkbox', { name: 'Medium' })).toBeChecked();

  await filter.getByText('Status').click();
  await page.keyboard.press('Escape');
  await expect(filter).toBeHidden();
  await expect(filterButton).toBeFocused();

  await myAccounts.getByRole('button', { name: 'Sort' }).click();
  await sort.getByText('Premium').click();
  await sort.getByText('Descending').click();
  await sort.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/dashboard?sort=premium&order=desc');

  await filterButton.click();
  await filter.getByRole('button', { name: 'Apply' }).focus();
  await page.keyboard.press('Tab');
  await expect(filter).toBeHidden();
  await expect(myAccounts.getByRole('button', { name: 'Sort' })).toBeFocused();
});

test('a click on a link counts while a page that is too high is about to be corrected', async ({
  page,
}) => {
  const hold = async (url: Parameters<typeof page.route>[0]) => {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route(url, async (route) => {
      await released;
      await route.continue();
    });
    return release;
  };
  const answerAccounts = await hold(
    ({ port, pathname }) => port === '3101' && pathname === '/accounts',
  );
  await page.goto('dashboard?queue=pending-review&page=99');
  const menu = page.getByRole('region', { name: 'Work Queue' }).getByRole('button', {
    name: 'Actions for Acme GmbH',
  });
  await menu.press('Enter');
  // The file of the account page.
  const openAccount = await hold(
    ({ port, pathname }) => port === '4300' && pathname.endsWith('.js'),
  );
  const fileRequested = page.waitForRequest((request) => request.url().includes(':4300/'));
  await page.keyboard.press('Enter');
  await fileRequested;

  answerAccounts();
  await expect(page.getByText('9–12 of 12')).toBeVisible();
  openAccount();

  await expect(page).toHaveURL('/accounts/101');
});
