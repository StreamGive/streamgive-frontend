import { expect, test } from '@playwright/test';

test.describe('Offline page', () => {
  test('shows the offline message and retry button on /offline', async ({ page }) => {
    await page.goto('/offline');

    await expect(page.getByRole('heading', { level: 1, name: /offline/i })).toBeVisible();
    await expect(page.getByText(/internet connection/i)).toBeVisible();

    const retry = page.getByRole('button', { name: /try again/i });
    await expect(retry).toBeVisible();
    await expect(retry).toBeEnabled();
  });
});
