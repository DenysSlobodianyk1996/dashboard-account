import { expect, type Page, test } from '@playwright/test';

// The last content of each block that is wider than a narrow page.
const PAGES = [
  {
    path: 'dashboard',
    content: [
      { block: 'Work Queue', text: 'Sam Masters' },
      { block: 'My accounts', text: 'Willis Towers' },
    ],
  },
  {
    path: 'accounts/104',
    content: [
      { block: 'Exposure Distribution', text: 'Marine Cargo' },
      { block: 'Communication', text: 'Policy Renewal' },
      { block: 'Policies table', text: 'Total (5)' },
    ],
  },
];

const block = (page: Page, name: string) => page.getByRole('region', { name, exact: true });

for (const width of [768, 1024, 1280, 1920]) {
  test.describe(`in a window ${width} px wide`, () => {
    test.use({ viewport: { width, height: 1000 } });

    for (const { path, content } of PAGES) {
      test(`/${path} does not scroll sideways`, async ({ page }) => {
        await page.goto(path);
        for (const { block: name, text } of content) {
          await expect(block(page, name)).toContainText(text);
        }

        const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(pageWidth).toBe(width);
      });
    }
  });
}

test.describe('on a tablet on its side', () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test('a panel fits in the window when there is no room for it above or below its button', async ({
    page,
  }) => {
    await page.goto('accounts/104');
    await expect(block(page, 'Policies table')).toContainText('Total (5)');
    await expect(block(page, 'Communication')).toContainText('Policy Renewal');
    const filter = block(page, 'Policies table').getByRole('button', { name: 'Filter' });
    await filter.evaluate((button) => button.scrollIntoView({ block: 'center' }));

    await filter.click();

    await expect(page.getByRole('dialog', { name: 'Filter policies' })).toBeInViewport({
      ratio: 1,
    });
  });
});
