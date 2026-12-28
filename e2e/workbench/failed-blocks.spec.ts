import { expect, test } from '@playwright/test';

const BLOCKS = [
  { path: '/workQueue', name: 'Work Queue', content: 'Sam Masters' },
  { path: '/portfolioGoals', name: 'Portfolio goals', content: '6.8 pts below target' },
  { path: '/news', name: 'Market intelligence', content: 'New capacity entering Marine market' },
  { path: '/accounts', name: 'My accounts', content: 'Willis Towers' },
];

for (const failing of BLOCKS) {
  test(`${failing.name} fails alone and is loaded again with the keyboard`, async ({ page }) => {
    let isBroken = true;
    await page.route(
      ({ port, pathname }) => port === '3101' && pathname === failing.path,
      (route) => (isBroken ? route.abort() : route.continue()),
    );
    const block = (name: string) => page.getByRole('region', { name });
    const tryAgain = page.getByRole('button', { name: 'Try again' });

    await page.goto('dashboard');
    await expect(block(failing.name)).toContainText('could not be loaded');
    for (const { name, content } of BLOCKS.filter((other) => other !== failing)) {
      await expect(block(name)).toContainText(content);
    }
    await expect(tryAgain).toHaveCount(1);
    await expect(page.getByRole('alert')).toBeEmpty();

    isBroken = false;
    await tryAgain.press('Enter');

    await expect(block(failing.name)).toContainText(failing.content);
    await expect(tryAgain).toHaveCount(0);
    await expect(page.locator('body')).not.toBeFocused();
  });
}

test('"Try again" in the Work Queue also brings the open task count back', async ({ page }) => {
  let isBroken = true;
  await page.route(
    ({ port, pathname }) => port === '3101' && pathname === '/workQueue',
    (route) => (isBroken ? route.abort() : route.continue()),
  );
  const header = page.getByRole('banner');

  await page.goto('dashboard');
  await expect(page.getByRole('region', { name: 'Work Queue' })).toContainText(
    'could not be loaded',
  );
  await expect(header).not.toContainText('open tasks');

  isBroken = false;
  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(header).toContainText('You have 12 open tasks.');
});
