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

  test('an open panel scrolls away with its button, and fits again in a smaller window', async ({
    page,
  }) => {
    await page.goto('accounts/104');
    await expect(block(page, 'Policies table')).toContainText('Total (5)');
    await expect(block(page, 'Communication')).toContainText('Policy Renewal');
    const filter = block(page, 'Policies table').getByRole('button', { name: 'Filter' });
    await filter.evaluate((button) => button.scrollIntoView({ block: 'center' }));
    await filter.click();
    const panel = page.getByRole('dialog', { name: 'Filter policies' });
    await expect(panel).toBeInViewport({ ratio: 1 });
    const distance = async () =>
      Math.round((await panel.boundingBox())!.y - (await filter.boundingBox())!.y);
    const before = await distance();

    await page.evaluate(() => scrollBy(0, 200));
    await expect(panel).not.toBeInViewport({ ratio: 1 });
    expect(await distance()).toBe(before);

    await page.evaluate(() => scrollBy(0, -200));
    await page.setViewportSize({ width: 900, height: 700 });
    await expect(panel).toBeInViewport({ ratio: 1 });
  });
});

test.describe('in a low window', () => {
  test.use({ viewport: { width: 1024, height: 450 } });

  test('the header of a table stays in view while its rows scroll', async ({ page }) => {
    await page.goto('dashboard');
    const queue = block(page, 'Work Queue');
    await expect(queue).toContainText('Sam Masters');
    const header = queue.getByRole('columnheader', { name: 'Originator' });
    const top = async () => Math.round((await header.boundingBox())!.y);

    await queue.getByRole('row').last().scrollIntoViewIfNeeded();
    const scroller = queue.locator('.table-scroll');
    await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));

    expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await top()).toBe(Math.round((await scroller.boundingBox())!.y));
  });
});
