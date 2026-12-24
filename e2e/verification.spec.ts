import { expect, test } from '@playwright/test';

/**
 * The /verification page is only linked from the footer, so a broken route
 * would otherwise go unnoticed until a visitor hit it.
 */
test.describe('verification page', () => {
  test('renders the main headings when navigated to directly', async ({ page }) => {
    await page.goto('/verification');

    await expect(
      page.getByRole('heading', { name: 'How NGOs are verified', level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What we check', level: 2 })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'What verification does not mean', level: 2 }),
    ).toBeVisible();
  });

  test('footer "Verification" link reaches the page', async ({ page }) => {
    await page.goto('/');
    await page.locator('footer').getByRole('link', { name: 'Verification', exact: true }).click();

    await expect(page).toHaveURL(/\/verification$/);
    await expect(
      page.getByRole('heading', { name: 'How NGOs are verified', level: 1 }),
    ).toBeVisible();
  });
});
