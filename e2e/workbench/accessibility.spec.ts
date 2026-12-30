import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, type Route, test } from '@playwright/test';

const PAGES = [
  {
    name: 'Dashboard',
    path: 'dashboard',
    /** Of the data in the blocks. */
    data: /^\/(workQueue|portfolioGoals|news|accounts)$/,
    loaded: ['Sam Masters', '6.8 pts below target', 'New capacity entering', 'Willis Towers'],
    blocks: 4,
    /** Portfolio goals has no text of its own for this. */
    empty: ['Nothing assigned to you', 'No news yet', 'No accounts yet'],
    menus: [/^Filter$/, /^Sort$/, /^Group$/, /^Actions for/],
  },
  {
    name: 'Account page',
    path: 'accounts/104',
    data: /^\/(policies|recommendations|messages)$/,
    loaded: ['Marine Cargo: 51.4%', 'Premium: $625,000', 'Offer 5% premium', 'Policy Renewal'],
    // Three of them show the policies.
    blocks: 5,
    empty: ['No exposure yet', 'No policies yet', 'No recommendations', 'No messages yet'],
    menus: [/^Filter$/, /^Group$/, /^3 attachments/],
  },
];

/** WCAG 2.2 A and AA, one `h1`, and no skipped heading levels. */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .options({
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'],
      rules: { 'heading-order': { enabled: true }, 'page-has-heading-one': { enabled: true } },
    })
    .analyze();
  const found = violations.map(({ id, nodes }) => ({
    id,
    nodes: nodes.map(({ html, failureSummary }) => `${html}\n${failureSummary}`),
  }));
  expect.soft(found).toEqual([]);
  // Those behind a dialog are hidden from screen readers, and not found here either.
  await expect.soft(page.getByRole('heading', { level: 1 })).toHaveCount(1);
}

const answerData = (page: Page, data: RegExp, answer: (route: Route) => unknown) =>
  page.route(({ port, pathname }) => port === '3101' && data.test(pathname), answer);

const main = (page: Page) => page.getByRole('main');

for (const role of ['Underwriter', 'Viewer']) {
  test.describe(`as ${role}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(
        (value) => localStorage.setItem('dashboard-account.role', value),
        role,
      );
    });

    for (const { name, path, data, loaded, blocks, empty, menus } of PAGES) {
      const openLoaded = async (page: Page) => {
        await page.goto(path);
        for (const text of loaded) await expect(main(page)).toContainText(text);
      };

      test(`${name} is accessible when loaded`, async ({ page }) => {
        await openLoaded(page);
        await expect(
          page.getByRole('button', { name: `${role.toLowerCase()}. Open account menu` }),
        ).toBeVisible();
        await expectAccessible(page);
      });

      test(`${name} is accessible while loading`, async ({ page }) => {
        await answerData(page, data, () => undefined);
        await page.goto(path);
        await expect(main(page).getByText(/^Loading/)).toHaveCount(blocks);
        await expectAccessible(page);
      });

      test(`${name} is accessible when empty`, async ({ page }) => {
        await answerData(page, data, (route) =>
          route.fulfill({
            json: [],
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Expose-Headers': 'X-Total-Count',
              'X-Total-Count': '0',
            },
          }),
        );
        await page.goto(path);
        for (const text of empty) await expect(main(page)).toContainText(text);
        await expectAccessible(page);
      });

      test(`${name} is accessible when failed`, async ({ page }) => {
        await answerData(page, data, (route) => route.abort());
        await page.goto(path);
        await expect(main(page).getByRole('button', { name: 'Try again' })).toHaveCount(blocks);
        await expectAccessible(page);
      });

      test(`${name} is accessible with each menu open`, async ({ page }) => {
        await openLoaded(page);
        const buttons = [
          page.getByRole('button', { name: /Open account menu$/ }),
          ...menus.map((menu) => page.getByRole('button', { name: menu }).first()),
        ];
        for (const button of buttons) {
          await button.click();
          await expect(button).toHaveAttribute('aria-expanded', 'true');
          await expectAccessible(page);
          await page.keyboard.press('Escape');
          await expect(button).toHaveAttribute('aria-expanded', 'false');
        }
      });

      test(`${name} is accessible with a notification`, async ({ page }) => {
        await openLoaded(page);
        await page
          .getByRole('navigation', { name: 'Main' })
          .getByRole('button', { name: 'Submissions' })
          .click();
        await expect(page.getByText('Not available in this demo')).toBeVisible();
        await expectAccessible(page);
      });
    }

    for (const path of ['unknown', 'accounts/999']) {
      test(`${path} is accessible when it is not found`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('link', { name: 'Go to Dashboard' })).toBeVisible();
        await expectAccessible(page);
      });
    }
  });
}

test('the policy form is accessible, with and without errors', async ({ page }) => {
  await page.goto('accounts/104/policies/new');
  const form = page.getByRole('dialog', { name: 'Add policy' });
  await expect(form.getByLabel('Policy number')).toBeFocused();
  await expectAccessible(page);

  await form.getByLabel('Renewal premium, USD').fill('-1');
  for (let index = 0; index < 12; index++) await page.keyboard.press('Tab');
  await form.getByLabel('Policy number').focus();
  await form.getByLabel('Line of business').focus();
  await expect(form.locator('[aria-invalid="true"]')).not.toHaveCount(0);
  await expectAccessible(page);
});

test('the reply form is accessible', async ({ page }) => {
  await page.goto('accounts/104');
  await page
    .getByRole('button', { name: /^Reply/ })
    .first()
    .click();
  await expect(page.getByLabel('Your reply')).toBeFocused();
  await expectAccessible(page);
});
