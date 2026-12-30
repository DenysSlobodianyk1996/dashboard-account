import { expect, type Page, test } from '@playwright/test';

const main = (page: Page) => page.getByRole('main');
const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const loaded = (page: Page) =>
  expect(
    block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }),
  ).toBeVisible();

for (const path of ['dashboard?queue=referrals', 'accounts/104', 'unknown', 'accounts/999']) {
  test(`"Skip to content" is the first control of ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const skip = page.getByRole('link', { name: 'Skip to content' });

    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');

    await expect(main(page)).toBeFocused();
    await expect(page).toHaveURL(`/${path}`);
    // The next control is inside.
    await page.keyboard.press('Tab');
    await expect(main(page).locator(':focus')).toHaveCount(1);
  });
}

test('opening an account from a table and going back moves the focus to each page', async ({
  page,
}) => {
  await page.goto('dashboard');
  await loaded(page);
  await expect(page.locator('body')).toBeFocused();

  await block(page, 'My accounts')
    .getByRole('link', { name: 'Maritime Logistics Corp' })
    .press('Enter');
  await expect(page).toHaveURL('/accounts/104');
  await expect(main(page)).toBeFocused();
  await expect(main(page)).toHaveAccessibleName('Maritime Logistics Corp');

  await page.goBack();
  await expect(page).toHaveURL('/dashboard');
  await expect(main(page)).toBeFocused();
  await expect(main(page)).toHaveAccessibleName('Dashboard');

  await block(page, 'Work Queue')
    .getByRole('button', { name: /^Actions for/ })
    .first()
    .press('Enter');
  await page.getByRole('menuitem', { name: 'Open account' }).press('Enter');
  await expect(page).toHaveURL(/accounts/);
  await expect(main(page)).toBeFocused();
});

test('going through the history to an open policy form moves the focus into the form', async ({
  page,
}) => {
  const form = page.getByRole('dialog', { name: 'Add policy' });
  await page.goto('accounts/104/policies/new');
  await expect(form.getByLabel('Policy number')).toBeFocused();
  await page.goto('dashboard');
  await loaded(page);
  await block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }).click();
  await expect(main(page)).toHaveAccessibleName('Maritime Logistics Corp');

  await page.getByRole('button', { name: 'Add policy' }).press('Enter');
  await expect(form.getByLabel('Policy number')).toBeFocused();
  // Over the page of the account.
  await page.evaluate(() => history.go(-2));
  await expect(page).toHaveURL('/dashboard');
  await expect(main(page)).toBeFocused();

  await page.evaluate(() => history.go(2));
  await expect(page).toHaveURL('/accounts/104/policies/new');
  await expect(form.getByLabel('Policy number')).toBeFocused();
});

test('an account that loads at last takes the focus from "Try again"', async ({ page }) => {
  let isBroken = true;
  await page.route(
    ({ port, pathname }) => port === '3101' && pathname === '/accounts/104',
    (route) => (isBroken ? route.abort() : route.continue()),
  );
  await page.goto('accounts/104');
  const tryAgain = page.getByRole('button', { name: 'Try again' });
  await tryAgain.press('Enter');
  await expect(tryAgain).toBeFocused();

  isBroken = false;
  await tryAgain.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maritime Logistics Corp');
  await expect(main(page)).toBeFocused();
});

test('tabs, paging and filters do not move the focus', async ({ page }) => {
  await page.goto('dashboard');
  await loaded(page);
  const queue = block(page, 'Work Queue');
  const referrals = queue.getByRole('tab', { name: /^Referrals/ });
  await referrals.press('Enter');
  await expect(page).toHaveURL('/dashboard?queue=referrals');
  await expect(referrals).toBeFocused();

  const next = block(page, 'My accounts').getByRole('button', { name: 'Next page' });
  await next.press('Enter');
  await expect(page).toHaveURL('/dashboard?queue=referrals&page=2');
  await expect(next).toBeFocused();

  const filter = block(page, 'My accounts').getByRole('button', { name: /^Filter/ });
  await filter.press('Enter');
  await expect(page.getByRole('checkbox').first()).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(/page=2/);
  await expect(filter).toBeFocused();
});
