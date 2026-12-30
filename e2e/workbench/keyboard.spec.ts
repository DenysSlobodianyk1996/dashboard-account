import { expect, type Page, test } from '@playwright/test';

const main = (page: Page) => page.getByRole('main');
const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const loaded = (page: Page) =>
  expect(
    block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }),
  ).toBeVisible();

/** Two frames, in which a notification that has just changed its size would move the page. */
const settled = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** Clicks inside `main`, but between its blocks. */
async function clickEmptySpace(page: Page) {
  const point = await page.evaluate(() => {
    for (let y = 0; y < innerHeight; y += 4) {
      for (let x = 0; x < innerWidth; x += 4) {
        const hit = document.elementFromPoint(x, y);
        if (hit?.closest('main') && !hit.closest('main section')) return { x, y };
      }
    }
    throw new Error('No empty space in the window');
  });
  await page.mouse.click(point.x, point.y);
}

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

test('a page has its own name when it takes the focus', async ({ page }) => {
  await page.goto('dashboard');
  await loaded(page);
  await main(page).evaluate((element) => {
    element.addEventListener('focus', () => {
      element.dataset['heard'] = `${element.ariaLabel}, ${document.title}`;
    });
  });

  await block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }).click();

  await expect(main(page)).toBeFocused();
  await expect(main(page)).toHaveAttribute(
    'data-heard',
    'Maritime Logistics Corp, Maritime Logistics Corp | Underwriting Workbench',
  );
});

test('a page that opens late leaves the focus where the user has moved it', async ({ page }) => {
  await page.goto('dashboard');
  await loaded(page);
  let open!: () => void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  await page.route(
    ({ port, pathname }) => port === '3101' && pathname === '/accounts/104',
    async (route) => {
      await opened;
      await route.continue();
    },
  );
  await block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }).click();
  const search = page.getByRole('searchbox', { name: 'Search the workbench' });
  await search.click();

  open();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Maritime Logistics Corp');
  await expect(main(page)).toHaveAccessibleName('Maritime Logistics Corp');
  await settled(page);
  await expect(search).toBeFocused();
});

test.describe('a click on empty space', () => {
  test('leaves the focus nowhere, also after the page had it', async ({ page }) => {
    await page.goto('dashboard');
    await loaded(page);
    await clickEmptySpace(page);
    await expect(page.locator('body')).toBeFocused();

    await page.getByRole('link', { name: 'Skip to content' }).press('Enter');
    await expect(main(page)).toBeFocused();
    await block(page, 'Work Queue')
      .getByRole('tab', { name: /^Referrals/ })
      .click();
    await clickEmptySpace(page);
    await expect(page.locator('body')).toBeFocused();
  });

  test('closes a panel and gives the focus back to its button', async ({ page }) => {
    await page.goto('dashboard');
    await loaded(page);
    const filter = block(page, 'My accounts').getByRole('button', { name: 'Filter' });
    await filter.click();
    await expect(page.getByRole('checkbox').first()).toBeFocused();

    await clickEmptySpace(page);

    await expect(page.getByRole('dialog', { name: 'Filter accounts' })).toBeHidden();
    await expect(filter).toBeFocused();
  });

  test('lets a reply that fails take the focus back to its text', async ({ page }) => {
    let fail!: () => void;
    const failed = new Promise<void>((resolve) => (fail = resolve));
    await page.route(
      ({ port, pathname }) => port === '3101' && pathname.startsWith('/messages/'),
      async (route) => {
        await failed;
        await route.abort();
      },
    );
    await page.goto('accounts/104');
    const message = page.getByRole('article', { name: /^New Quote Request/ });
    await message.getByRole('button', { name: /^Reply/ }).click();
    await message.getByLabel('Your reply').fill('Thank you.');
    await message.getByRole('button', { name: 'Send' }).click();
    await expect(message.getByLabel('Your reply')).toBeHidden();
    await clickEmptySpace(page);

    fail();

    await expect(message.getByLabel('Your reply')).toBeFocused();
  });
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

test.describe('in a low window', () => {
  test.use({ viewport: { width: 834, height: 560 } });

  /** Whether the focused control can be seen above the notifications, with its outline. */
  const isUncovered = (page: Page) =>
    page.evaluate(() => {
      const control = document.activeElement!.getBoundingClientRect();
      const notifications = [...document.querySelectorAll('app-notification-outlet')].find(
        ({ clientHeight }) => clientHeight > 0,
      );
      return control.top >= 4 && control.bottom + 4 <= notifications!.getBoundingClientRect().top;
    });

  test('a notification covers no control that has the focus', async ({ page }) => {
    await page.goto('dashboard');
    await loaded(page);
    // It covers the button that shows it.
    const upload = page.getByRole('button', { name: 'Documents Upload' });
    await upload.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await upload.evaluate((button) => button.scrollIntoView({ block: 'end' }));
    await page.keyboard.press('Enter');
    await expect(page.getByText('Not available in this demo')).toBeVisible();
    await expect(upload).toBeFocused();
    await expect.poll(() => isUncovered(page)).toBe(true);

    // The last controls of the page.
    const myAccounts = block(page, 'My accounts');
    for (const name of [/^Search/, 'Filter', 'Next page']) {
      await myAccounts.getByLabel(name).or(myAccounts.getByText(name)).first().focus();
      // Safari scrolls to it a moment later.
      await expect.poll(() => isUncovered(page)).toBe(true);
    }
  });

  test('a notification leaves the page where the user has scrolled it', async ({ page }) => {
    await page.clock.install();
    await page.goto('dashboard');
    await loaded(page);
    const upload = page.getByRole('button', { name: 'Documents Upload' });
    // Also puts the focus there with the keyboard.
    await upload.press('Enter');
    const notification = page.getByText('Not available in this demo');
    await expect(notification).toBeVisible();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(upload).not.toBeInViewport();
    const before = await page.evaluate(() => scrollY);

    await page
      .getByRole('button', { name: 'Dismiss' })
      .evaluate((button: HTMLElement) => button.click());
    await expect(notification).toBeHidden();
    await settled(page);
    await expect(upload).not.toBeInViewport();

    await page.evaluate((top) => scrollTo(0, top), before - 200);
    const chosen = await page.evaluate(() => scrollY);
    await upload.evaluate((button: HTMLElement) => button.click());
    await expect(notification).toBeVisible();
    await settled(page);
    expect(await page.evaluate(() => scrollY)).toBe(chosen);
    await expect(upload).toBeFocused();
  });

  test('every choice of a panel can be seen, also where it is higher than the window', async ({
    page,
  }) => {
    for (const height of [560, 320]) {
      await page.setViewportSize({ width: 834, height });
      await page.goto('dashboard');
      await loaded(page);
      const button = block(page, 'My accounts').getByRole('button', { name: 'Filter' });
      await button.press('Enter');
      const panel = page.getByRole('dialog', { name: 'Filter accounts' });
      await expect(panel.getByRole('checkbox').first()).toBeFocused();

      const count = await panel.locator('input, button').count();
      for (let index = 0; index < count; index++) {
        await expect(panel.locator(':focus')).toBeInViewport({ ratio: 1 });
        await page.keyboard.press('Tab');
      }
    }
  });

  // 256 px are left of a window of 1024 px at 400%.
  for (const height of [560, 256]) {
    test(`errors leave room for the policy form in a window ${height} px high`, async ({
      page,
    }) => {
      await page.route(
        ({ port, pathname }) => port === '3101' && /^\/(messages|policies)\/\d+$/.test(pathname),
        (route) => route.abort(),
      );
      await page.goto('accounts/104');
      const message = page.getByRole('article', { name: /^New Quote Request/ });
      await message.getByRole('button', { name: /^Reply/ }).click();
      await message.getByLabel('Your reply').fill('Thank you.');
      await message.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByText('Reply was not sent')).toBeVisible();
      await page.setViewportSize({ width: 834, height });
      await page.getByRole('button', { name: /^Actions for Marine Cargo/ }).press('Enter');
      await page.getByRole('menuitem', { name: 'Edit' }).press('Enter');
      const form = page.getByRole('dialog', { name: 'Edit policy' });
      const premium = form.getByLabel('Renewal premium, USD');
      await premium.fill('5000');
      await form.getByRole('button', { name: 'Save changes' }).press('Enter');
      // The newest of the two.
      await expect(form.getByText('Policy was not saved')).toBeInViewport({ ratio: 1 });

      const save = form.getByRole('button', { name: 'Save changes' });
      await expect(save).toBeFocused();
      for (const control of [save, premium, form.getByRole('button', { name: 'Close' })]) {
        await control.focus();
        await expect(control).toBeInViewport({ ratio: 1 });
        await expect.poll(() => isUncovered(page)).toBe(true);
      }
    });
  }

  test('an error covers no control of the policy form', async ({ page }) => {
    await page.route(
      ({ port, pathname }) => port === '3101' && pathname === '/policies/5002',
      (route) => route.abort(),
    );
    await page.goto('accounts/104/policies/5002/edit');
    const form = page.getByRole('dialog', { name: 'Edit policy' });
    await form.getByLabel('Renewal premium, USD').fill('5000');
    await form.getByRole('button', { name: 'Save changes' }).press('Enter');
    await expect(form.getByRole('alert')).toContainText('Your change was undone.');

    for (const name of ['Close', 'Cancel', 'Save changes']) {
      await form.getByRole('button', { name }).focus();
      await expect.poll(() => isUncovered(page)).toBe(true);
    }
  });
});

test('a notification beside the control that has the focus does not move the page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 560 });
  await page.goto('dashboard');
  await loaded(page);
  const link = block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' });
  await link.focus();
  await link.press('Shift');
  await link.evaluate((element) => element.scrollIntoView({ block: 'end' }));
  const before = await page.evaluate(() => scrollY);

  await page
    .getByRole('button', { name: 'Documents Upload' })
    .evaluate((button: HTMLElement) => button.click());

  await expect(page.getByText('Not available in this demo')).toBeVisible();
  await settled(page);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});
