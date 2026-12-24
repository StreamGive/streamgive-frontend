import { expect, test } from '@playwright/test';

test.describe('compare NGOs', () => {
  test('shows the empty state when opened without a selection', async ({ page }) => {
    await page.goto('/ngos/compare');

    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { name: 'Compare NGOs', level: 1 })).toBeVisible();
    await expect(main.getByText('Select at least two NGOs to compare.')).toBeVisible();
    await expect(main.getByRole('table')).toHaveCount(0);

    const backLink = main.getByRole('link', { name: 'Back to explorer' });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute('href', /\/ngos$/);
  });
});
