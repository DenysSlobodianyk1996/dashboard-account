import { expect, type Page, test } from '@playwright/test';

const API = 'http://localhost:3101';
const DISCOUNT = 'Offer 5% premium discount in exchange for 3-year commitment';

const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

test('"See all factors" takes the keyboard to Winnability', async ({ page }) => {
  await page.goto('accounts/104');
  await page.getByRole('link', { name: 'See all factors' }).focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/accounts/104#winnability');
  const winnability = page.getByRole('region', { name: 'Winnability' });
  await expect(winnability).toBeFocused();
  await expect(winnability).toBeInViewport();
});

test.describe('applying a recommendation', () => {
  // All tests share one mock API, which keeps the change until it stops.
  test.afterEach(async ({ request }) => {
    const response = await request.get(`${API}/recommendations?accountId=104`);
    for (const { id } of (await response.json()) as { id: number }[]) {
      await request.patch(`${API}/recommendations/${id}`, { data: { applied: false } });
    }
  });

  test('is done with the keyboard, survives a reload and is not offered to a Viewer', async ({
    page,
  }) => {
    const recommendations = block(page, 'AI-Powered Recommendations');
    const discount = recommendations.getByRole('listitem').filter({ hasText: DISCOUNT });
    const apply = recommendations.getByRole('button', { name: /^Apply/ });

    await page.goto('dashboard');
    await block(page, 'My accounts')
      .getByRole('link', { name: 'Maritime Logistics Corp' })
      .press('Enter');
    await expect(page).toHaveURL('/accounts/104');
    await expect(apply).toHaveCount(2);

    await discount.getByRole('button', { name: `Apply: ${DISCOUNT}` }).press('Enter');
    await expect(discount.getByText('Applied', { exact: true })).toBeVisible();
    await expect(page.getByText('Recommendation applied')).toBeVisible();
    await expect(page.locator('body')).not.toBeFocused();

    await page.reload();
    await expect(discount.getByText('Applied', { exact: true })).toBeVisible();
    await expect(apply).toHaveCount(1);

    await page.getByRole('button', { name: /Open account menu$/ }).click();
    await page.getByRole('radio', { name: 'Viewer: read only' }).check();
    await expect(apply).toHaveCount(0);
    await expect(discount.getByText('Applied', { exact: true })).toBeVisible();
  });
});

test('the policy form leaves the page as it was, and refuses an incomplete date', async ({
  page,
}) => {
  const view = 'policyStatus=active&policyGroup=status';
  const scrollTop = () => page.evaluate(() => Math.round(window.scrollY));
  const add = page.getByRole('button', { name: 'Add policy' });
  const form = page.getByRole('dialog', { name: 'Add policy' });
  await page.goto(`accounts/104?${view}`);
  await expect(block(page, 'Policies table')).toContainText('Total (3)');
  // Above the table, which moves down when they arrive.
  await expect(block(page, 'Communication')).toContainText('Policy Renewal');
  await add.focus();
  await expect(add).toBeInViewport();
  const before = await scrollTop();
  expect(before).toBeGreaterThan(0);

  await add.press('Enter');
  await expect(page).toHaveURL(`/accounts/104/policies/new?${view}`);
  await expect(form.getByLabel('Policy number')).toBeFocused();

  await form.getByLabel('Line of business').selectOption('Property');
  await form.getByLabel('Renewal premium, USD').fill('64830');
  await expect(form.getByRole('button', { name: 'Add policy' })).toBeEnabled();
  await form.getByLabel('Effective date').focus();
  await page.keyboard.type('02');
  await form.getByLabel('Status').focus();
  await expect(form.getByLabel('Effective date')).toHaveAccessibleDescription(
    'Enter a valid date.',
  );
  await expect(form.getByRole('button', { name: 'Add policy' })).toBeDisabled();

  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(page).toHaveURL(`/accounts/104?${view}`);
  await expect(add).toBeFocused();
  expect(await scrollTop()).toBe(before);
});

test.describe('adding a policy', () => {
  // All tests share one mock API. No other test looks at the policies of this account.

  test.afterEach(async ({ request }) => {
    const response = await request.get(`${API}/policies?accountId=101`);
    for (const { id, lob } of (await response.json()) as { id: number; lob: string }[]) {
      if (lob !== 'Property') await request.delete(`${API}/policies/${id}`);
    }
    await request.patch(`${API}/accounts/101`, { data: { premium: 12500 } });
  });

  test('is done with the keyboard, after a number that is in use, and lasts, as does a later edit', async ({
    page,
  }) => {
    const table = block(page, 'Policies table');
    const cards = block(page, 'Policies');
    const total = table.getByRole('row', { name: /^Total/ });
    const added = table.getByRole('row', { name: /Cyber Liability PL-2026-0101/ });
    const actions = added.getByRole('button', {
      name: 'Actions for Cyber Liability policy PL-2026-0101',
    });
    const addForm = page.getByRole('dialog', { name: 'Add policy' });
    const editForm = page.getByRole('dialog', { name: 'Edit policy' });
    const number = addForm.getByLabel('Policy number');
    const submit = addForm.getByRole('button', { name: 'Add policy' });

    await page.goto('accounts/101');
    await expect(total).toContainText('Total (1)');
    await table.getByRole('button', { name: 'Add policy' }).press('Enter');
    await expect(number).toBeFocused();
    // The number of the other policy, in small letters.
    await page.keyboard.type('pl-2025-0001');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Cyber');
    await expect(addForm.getByLabel('Line of business')).toHaveValue('Cyber Liability');
    // Not typed, because the order of day and month follows the system.
    await addForm.getByLabel('Effective date').fill('2026-09-01');
    await addForm.getByLabel('Expiration date').fill('2027-08-31');
    await addForm.getByLabel('Renewal premium, USD').focus();
    await page.keyboard.type('7500');
    await page.keyboard.press('Tab');
    await page.keyboard.type('Active');
    await expect(addForm.getByLabel('Status')).toHaveValue('Active');
    await expect(number).toHaveAccessibleDescription(
      'This number is already in use. Enter another.',
    );
    await expect(submit).toBeDisabled();

    await number.focus();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.type('PL-2026-0101');
    await expect(submit).toBeEnabled();
    await page.keyboard.press('Enter');

    await expect(page.getByText('PL-2026-0101 is now in the list.')).toBeVisible();
    await expect(page).toHaveURL('/accounts/101');
    await expect(table.getByRole('button', { name: 'Add policy' })).toBeFocused();
    async function expectAdded(premium: string, sum: string) {
      await expect(added).toContainText('09/01/202608/31/2027');
      await expect(added).toContainText(premium);
      await expect(total).toContainText('Total (2)');
      await expect(total).toContainText(sum);
      // Only the other policy has an expiring premium to compare with.
      await expect(total).toContainText('4.2%');
      await expect(cards).toContainText(`Premium: ${premium}`);
    }
    await expectAdded('$7,500', '$20,000');
    await page.reload();
    await expectAdded('$7,500', '$20,000');

    await actions.press('Enter');
    await page.keyboard.press('Enter');
    await editForm.getByLabel('Renewal premium, USD').press('ControlOrMeta+A');
    await page.keyboard.type('8,000');
    // Not until the last digit is the comma a thousands separator.
    await expect(editForm.getByRole('button', { name: 'Save changes' })).toBeEnabled();
    await page.keyboard.press('Enter');
    await expect(page.getByText('PL-2026-0101 now has your changes.')).toBeVisible();
    await expect(actions).toBeFocused();
    await expectAdded('$8,000', '$20,500');
    await page.reload();
    await expectAdded('$8,000', '$20,500');
  });
});

test('a policy is edited with the keyboard, which goes back to its row or to the table', async ({
  page,
}) => {
  // All tests share one mock API, so the change does not reach it.
  await page.route(`${API}/policies/5002`, async (route) => {
    const [cargo] = await (await page.request.get(`${API}/policies?id=5002`)).json();
    await route.fulfill({ json: { ...cargo, ...route.request().postDataJSON() } });
  });
  const table = block(page, 'Policies table');
  const actions = table.getByRole('button', { name: 'Actions for Marine Cargo policy 17030212' });
  const form = page.getByRole('dialog', { name: 'Edit policy' });
  await page.goto('accounts/104?policyStatus=active');

  await actions.press('Enter');
  await page.getByRole('menuitem', { name: 'Edit policy' }).press('Enter');
  await expect(page).toHaveURL('/accounts/104/policies/5002/edit?policyStatus=active');
  await expect(form.getByLabel('Policy number')).toBeFocused();
  await expect(form.getByLabel('Line of business')).toHaveValue('Marine Cargo');
  await page.keyboard.press('Escape');
  await expect(form).toHaveCount(0);
  await expect(actions).toBeFocused();

  await actions.press('Enter');
  await page.keyboard.press('Enter');
  await form.getByLabel('Status').selectOption('Pending');
  await form.getByRole('button', { name: 'Save changes' }).press('Enter');
  await expect(page.getByText('17030212 now has your changes.')).toBeVisible();
  await expect(form).toHaveCount(0);
  await expect(table).toContainText('Total (2)');
  await expect(table).toBeFocused();
});

test('a change that is not saved is undone, and is tried again with the keyboard', async ({
  page,
}) => {
  // All tests share one mock API, so the change does not reach it.
  let isBroken = true;
  const waiting: (() => void)[] = [];
  const answer = async () => {
    await expect.poll(() => waiting.length).toBe(1);
    waiting.pop()?.();
  };
  await page.route(`${API}/policies/5002`, async (route) => {
    await new Promise<void>((resolve) => waiting.push(resolve));
    if (isBroken) return route.abort();
    const [cargo] = await (await page.request.get(`${API}/policies?id=5002`)).json();
    return route.fulfill({ json: { ...cargo, ...route.request().postDataJSON() } });
  });
  // Behind the dialog, which hides it from `getByRole`.
  const total = page.locator('#policies-table tfoot');
  const form = page.getByRole('dialog', { name: 'Edit policy' });
  await page.goto('dashboard');
  await block(page, 'My accounts').getByRole('link', { name: 'Maritime Logistics Corp' }).click();
  await page
    .getByRole('button', { name: 'Actions for Marine Cargo policy 17030212' })
    .press('Enter');
  await page.keyboard.press('Enter');
  await form.getByLabel('Renewal premium, USD').fill('665500');
  await form.getByRole('button', { name: 'Save changes' }).press('Enter');
  await expect(form.getByRole('button', { name: 'Saving…' })).toBeFocused();
  await expect(total).toContainText('$1,255,330');

  await answer();
  await expect(form.getByRole('alert')).toContainText('Your change was undone.');
  await expect(total).toContainText('$1,214,830');
  await expect(form.getByLabel('Renewal premium, USD')).toHaveValue('665,500');
  await expect(form.getByRole('button', { name: 'Save changes' })).toBeFocused();

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Try again' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(form.getByRole('button', { name: 'Close' })).toBeFocused();
  isBroken = false;
  await page.getByRole('button', { name: 'Try again' }).press('Enter');
  await expect(form.getByRole('button', { name: 'Saving…' })).toBeFocused();
  await expect(total).toContainText('$1,255,330');
  await answer();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Policy saved' })).toBeVisible();
  await expect(total).toContainText('$1,255,330');

  await page.goBack();
  await expect(page).toHaveURL('/dashboard');
});

const BLOCKS = [
  { path: '/policies', name: 'Exposure Distribution', content: 'Marine Cargo: 51.4%' },
  { path: '/policies', name: 'Policies', content: 'Premium: $625,000' },
  { path: '/policies', name: 'Policies table', content: '$1,214,830' },
  { path: '/recommendations', name: 'AI-Powered Recommendations', content: DISCOUNT },
  { path: '/messages', name: 'Communication', content: 'Policy Renewal' },
];

for (const failing of BLOCKS) {
  test(`${failing.name} fails without the other data and is loaded again with the keyboard`, async ({
    page,
  }) => {
    let isBroken = true;
    await page.route(
      ({ port, pathname }) => port === '3101' && pathname === failing.path,
      (route) => (isBroken ? route.abort() : route.continue()),
    );
    const affected = BLOCKS.filter(({ path }) => path === failing.path);
    const others = BLOCKS.filter(({ path }) => path !== failing.path);
    const tryAgain = page.getByRole('button', { name: 'Try again' });

    await page.goto('accounts/104');
    for (const { name } of affected) {
      await expect(block(page, name)).toContainText('could not be loaded');
    }
    for (const { name, content } of others) {
      await expect(block(page, name)).toContainText(content);
    }
    await expect(block(page, 'Account Status')).toContainText('Submitted');
    await expect(tryAgain).toHaveCount(affected.length);
    await expect(page.getByRole('alert')).toContainText('No connection to the server');

    isBroken = false;
    await block(page, failing.name).getByRole('button', { name: 'Try again' }).press('Enter');

    for (const { name, content } of affected) {
      await expect(block(page, name)).toContainText(content);
    }
    await expect(tryAgain).toHaveCount(0);
    await expect(page.getByRole('alert')).toBeEmpty();
    await expect(page.locator('body')).not.toBeFocused();
  });
}

test('a long message is cut after one or two lines, and opened with the keyboard', async ({
  page,
}) => {
  const card = (name: RegExp) => block(page, 'Communication').getByRole('article', { name });
  const lines = (name: RegExp, text: RegExp) =>
    card(name)
      .getByText(text)
      .evaluate((element) =>
        Math.round(element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)),
      );
  const newest = () => lines(/^Policy Renewal/, /Hello Arthur/);
  const quote = () => lines(/^New Quote Request/, /Hi Arthur/);
  const toggle = card(/^New Quote Request/).getByRole('button', { name: /^Show/ });

  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('accounts/104');
  await expect(toggle).toHaveText('Show more');
  expect(await newest()).toBe(4);
  await expect(card(/^Policy Renewal/).getByRole('button', { name: /^Show/ })).toHaveCount(0);
  expect(await quote()).toBe(2);
  expect(await lines(/^Fwd: New Submission/, /Arthur, attached/)).toBe(1);
  expect(await lines(/^New Business/, /Hello Arthur/)).toBe(1);

  await toggle.press('Enter');
  await expect(toggle).toHaveText('Show less');
  await expect(toggle).toBeFocused();
  expect(await quote()).toBeGreaterThan(2);
  await toggle.press('Enter');
  await expect(toggle).toHaveText('Show more');
  expect(await quote()).toBe(2);
});

test('attachments are listed and chosen with the keyboard', async ({ page }) => {
  const button = block(page, 'Communication').getByRole('button', {
    name: '3 attachments: Policy Renewal - Auto Insurance 5/15/25',
  });
  const file = (name: string) => page.getByRole('menuitem', { name, exact: true });

  await page.goto('accounts/104');
  await button.press('Enter');
  await expect(file('Current policy.pdf 842 KB')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toBeFocused();

  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await expect(file('Premium breakdown.xlsx 96 KB')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Not available in this demo')).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(button).toBeFocused();
});

test.describe('answering a message', () => {
  // All tests share one mock API. No other test looks at the message of this account.
  test.afterEach(async ({ request }) => {
    await request.patch(`${API}/messages/5`, { data: { status: 'New', replies: [] } });
  });

  test('is done with the keyboard, marks it "Responded" and survives a reload', async ({
    page,
  }) => {
    const card = block(page, 'Communication').getByRole('article');
    const reply = card.getByRole('button', { name: /^Reply/ });
    const field = card.getByLabel('Your reply');

    await page.goto('accounts/101');
    await expect(card).toContainText('New');
    await reply.press('Enter');
    await expect(field).toBeFocused();
    await page.keyboard.type('Thank you, I will look at it today.');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(card.getByRole('button', { name: 'Send' })).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page.getByText('Reply sent')).toBeVisible();
    await expect(card).toBeFocused();
    async function expectAnswered() {
      await expect(card.getByText('Responded', { exact: true })).toBeVisible();
      await expect(card.getByRole('listitem')).toHaveText(
        /^\s*Arthur \/\/.*Thank you, I will look at it today\.$/,
      );
      await expect(card.getByText('Sending…')).toHaveCount(0);
      await expect(reply).toHaveCount(0);
    }
    await expectAnswered();
    await page.reload();
    await expectAnswered();
  });
});

test('a reply that is not sent is undone, and is tried again with the keyboard', async ({
  page,
}) => {
  // All tests share one mock API, so the reply does not reach it.
  let isBroken = true;
  const waiting: (() => void)[] = [];
  const answer = async () => {
    await expect.poll(() => waiting.length).toBe(1);
    waiting.pop()?.();
  };
  await page.route(`${API}/messages/2`, async (route) => {
    // Before a reply, the app asks whether the message already has one.
    if (route.request().method() === 'GET') return route.fallback();
    await new Promise<void>((resolve) => waiting.push(resolve));
    if (isBroken) return route.abort();
    const [quote] = await (await page.request.get(`${API}/messages?id=2`)).json();
    return route.fulfill({ json: { ...quote, ...route.request().postDataJSON() } });
  });
  const card = block(page, 'Communication').getByRole('article', { name: /^New Quote Request/ });
  const field = card.getByLabel('Your reply');
  const text = 'Please send the payroll figures.';

  await page.goto('accounts/104');
  await card.getByRole('button', { name: /^Reply/ }).press('Enter');
  await expect(field).toBeFocused();
  await page.keyboard.type(text);
  await card.getByRole('button', { name: 'Send' }).press('Enter');
  await expect(card.getByRole('listitem')).toContainText('Sending…');
  await expect(card.getByText('Responded', { exact: true })).toBeVisible();
  await expect(field).toHaveCount(0);
  await expect(card).toBeFocused();

  await answer();
  await expect(page.getByText('Your reply to Sarah Chen was undone.')).toBeVisible();
  await expect(card.getByRole('listitem')).toHaveCount(0);
  await expect(card.getByText('New', { exact: true })).toBeVisible();
  await expect(field).toHaveValue(text);
  await expect(field).toBeFocused();

  // The message is out of view when the page is somewhere else.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(card).not.toBeInViewport();
  isBroken = false;
  await page.getByRole('button', { name: 'Try again' }).press('Enter');
  await expect(card.getByRole('listitem')).toContainText('Sending…');
  await expect(card).toBeFocused();
  await expect(card).toBeInViewport();
  await answer();
  await expect(page.getByText('Your reply to Sarah Chen was sent.')).toBeVisible();
  await expect(card.getByRole('listitem')).toContainText(text);
  await expect(card.getByText('Responded', { exact: true })).toBeVisible();
});

test.describe('on a tablet', () => {
  test.use({ viewport: { width: 834, height: 1112 } });

  test('all accounts open without errors and without scrolling sideways', async ({
    page,
    request,
  }) => {
    const accounts = (await (await request.get(`${API}/accounts`)).json()) as {
      id: number;
      name: string;
    }[];
    expect(accounts).toHaveLength(12);
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });

    for (const { id, name } of accounts) {
      await page.goto(`accounts/${id}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
      await expect(block(page, 'Exposure Distribution')).toContainText('%');
      await expect(block(page, 'Policies').getByText('Premium:').first()).toBeVisible();
      await expect(block(page, 'AI-Powered Recommendations')).toContainText(
        id === 101 || id === 104 ? /Offer/ : 'No recommendations',
      );
      await expect(page.locator('main')).not.toContainText(/undefined|null|NaN|Invalid/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(834);
    }
    expect(problems).toEqual([]);
  });

  test('the policies table scrolls inside its block, and its form fits', async ({ page }) => {
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    await page.goto('accounts/104');
    const lastMenu = page.getByRole('button', { name: 'Actions for Umbrella policy 5274936' });
    await expect(lastMenu).toBeAttached();
    await expect(lastMenu).not.toBeInViewport();
    await lastMenu.focus();
    await expect(lastMenu).toBeInViewport({ ratio: 1 });
    expect(await pageWidth()).toBe(834);

    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Edit policy' })).toBeInViewport({ ratio: 1 });
    expect(await pageWidth()).toBe(834);
  });

  test('messages fit with filters, a group, a long reply and open attachments', async ({
    page,
  }) => {
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    const communication = block(page, 'Communication');
    await page.goto(
      'accounts/104?messageStatus=new&messageStatus=responded&messageStatus=read&messageAttachments=at-least-one&messageGroup=sender',
    );
    await expect(communication.getByRole('article')).toHaveCount(3);
    await expect(communication.getByRole('button', { name: /^Remove filter/ })).toHaveCount(4);
    expect(await pageWidth()).toBe(834);

    const card = communication.getByRole('article', { name: /^Policy Renewal/ });
    await card.getByRole('button', { name: /^Reply/ }).click();
    await expect(card.getByLabel('Your reply')).toBeFocused();
    await page.keyboard.type('x'.repeat(950));
    await expect(card.getByText('50 characters left')).toBeVisible();
    expect(await pageWidth()).toBe(834);

    await card.getByRole('button', { name: /^3 attachments/ }).click();
    await expect(page.getByRole('menu')).toBeInViewport({ ratio: 1 });
    expect(await pageWidth()).toBe(834);
  });
});

test('policies are searched, filtered and grouped with the keyboard, and the address restores it', async ({
  page,
}) => {
  const table = block(page, 'Policies table');
  const names = table.locator('tbody th[scope="row"] .line');
  const headings = table.locator('th[scope="rowgroup"]');
  const search = table.getByRole('searchbox');
  const headerSearch = page.getByRole('banner').getByRole('searchbox');
  const total = (count: number) => table.getByRole('rowheader', { name: `Total (${count})` });

  await page.goto('accounts/104');
  await expect(total(5)).toBeVisible();
  await search.pressSequentially('pending');
  await expect(names).toHaveText(['Workers Comp', 'Property']);
  await expect(total(2)).toBeVisible();
  await expect(headerSearch).toHaveValue('');
  await expect(block(page, 'Policies').getByText('Premium:')).toHaveCount(5);

  await table.getByRole('button', { name: 'Filter' }).press('Enter');
  await expect(page.getByRole('checkbox', { name: 'Active' })).toBeFocused();
  await page.getByRole('checkbox', { name: 'Property' }).press('Space');
  await page.keyboard.press('Enter');
  await expect(names).toHaveText(['Property']);
  await expect(table.getByRole('button', { name: 'Filter (1)' })).toBeFocused();

  await table.getByRole('button', { name: 'Group' }).press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(headings).toHaveText([/Pending\s+1 policy/]);
  const address = '/accounts/104?policySearch=pending&policyLine=property&policyGroup=status';
  await expect(page).toHaveURL(address);

  await page.reload();
  await expect(headings).toHaveText([/Pending\s+1 policy/]);
  await expect(search).toHaveValue('pending');
  await page.goBack();
  await expect(total(1)).toBeVisible();
  await expect(headings).toHaveCount(0);
  await page.goForward();
  await expect(page).toHaveURL(address);
  await expect(headings).toHaveCount(1);

  await search.fill('nothing like this');
  await expect(table.getByRole('heading', { name: 'No policies match' })).toBeVisible();
  await table.getByRole('button', { name: 'Clear filters' }).press('Enter');
  await expect(total(5)).toBeVisible();
  await expect(search).toHaveValue('');
  await expect(page.locator('body')).not.toBeFocused();
});
