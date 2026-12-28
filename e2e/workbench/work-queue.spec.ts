import { expect, test } from '@playwright/test';

test('the Work Queue is paged, restored from its address and leads to an account', async ({
  page,
}) => {
  const queue = page.getByRole('region', { name: 'Work Queue' });
  const selectedTab = queue.getByRole('tab', { selected: true });
  const range = queue.getByRole('navigation', { name: 'Work Queue pages' });
  const rows = queue.getByRole('row');

  await page.goto('dashboard');
  await expect(queue.getByRole('tab')).toHaveText([
    'Assigned to me (12)',
    'Pending review (8)',
    'Referrals (3)',
  ]);
  await expect(range).toContainText('1–6 of 12');

  await queue.getByRole('tab', { name: 'Pending review' }).click();
  await queue.getByRole('button', { name: 'Next page' }).press('Enter');
  await expect(page).toHaveURL('/dashboard?queue=pending-review&queuePage=2');
  await expect(range).toContainText('7–8 of 8');
  await expect(rows).toHaveCount(3);
  await expect(queue.getByRole('button', { name: 'Next page' })).toBeFocused();

  await page.reload();
  await expect(selectedTab).toHaveText('Pending review (8)');
  await expect(range).toContainText('7–8 of 8');

  await page.goBack();
  await expect(range).toContainText('1–6 of 8');
  await page.goBack();
  await expect(selectedTab).toHaveText('Assigned to me (12)');
  await page.goForward();
  await expect(selectedTab).toHaveText('Pending review (8)');

  await queue.getByRole('button', { name: 'Actions for Acme GmbH' }).press('Enter');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/accounts/101');
});

test.describe('in a window too low for the whole Dashboard', () => {
  test.use({ viewport: { width: 834, height: 500 } });

  test('changing the page does not scroll, also at the address of My Accounts', async ({
    page,
  }) => {
    const queue = page.getByRole('region', { name: 'Work Queue' });
    await page.goto('dashboard?q=acme#my-accounts');
    await expect(queue.getByText('1–6 of 12')).toBeVisible();
    const next = queue.getByRole('button', { name: 'Next page' });
    await next.scrollIntoViewIfNeeded();
    const scrolled = () => page.evaluate(() => window.scrollY);
    const before = await scrolled();
    expect(before).toBeGreaterThan(0);

    await next.click();

    await expect(page).toHaveURL('/dashboard?q=acme&queuePage=2#my-accounts');
    await expect(queue.getByText('7–12 of 12')).toBeVisible();
    // The router scrolls a moment after the navigation, so that there is nothing to wait for.
    await page.waitForTimeout(200);
    expect(await scrolled()).toBe(before);
  });
});
