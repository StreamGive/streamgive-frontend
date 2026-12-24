import { expect, test } from '@playwright/test';

/**
 * The accessibility statement page is only reachable from the footer link.
 * This spec confirms the route exists, that the footer link navigates to it,
 * and that the page renders its h1 heading.
 */
test.describe('accessibility statement page', () => {
  test('opens from the footer Accessibility link and shows the heading', async ({ page }) => {
    await page.goto('/');

    await page
      .locator('footer')
      .getByRole('link', { name: 'Accessibility', exact: true })
      .click();

    await expect(page).toHaveURL(/\/accessibility$/);
    await expect(
      page.getByRole('heading', { name: 'Accessibility Statement', level: 1 }),
    ).toBeVisible();
  });
});
