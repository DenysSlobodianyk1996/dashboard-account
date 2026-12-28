import { expect, test } from '@playwright/test';

test('"See all factors" takes the keyboard to Winnability', async ({ page }) => {
  await page.goto('accounts/104');
  await page.getByRole('link', { name: 'See all factors' }).focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/accounts/104#winnability');
  const winnability = page.getByRole('region', { name: 'Winnability' });
  await expect(winnability).toBeFocused();
  await expect(winnability).toBeInViewport();
});
