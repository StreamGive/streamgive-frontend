import { expect, test } from '@playwright/test';

/**
 * /platform-admin is a wallet-gated page: without a connected wallet the
 * application queue, verified NGO list and review/revoke actions must not
 * render, and only the connect prompt should be shown.
 */
test.describe('platform admin without a wallet', () => {
  test('shows the connect prompt and no private admin content', async ({ page }) => {
    await page.goto('/platform-admin');

    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: 'Platform admin' })).toBeVisible();

    await expect(main.getByText('Connect the platform admin wallet.')).toBeVisible();
    await expect(main.getByRole('button', { name: 'Connect Wallet' })).toBeVisible();

    await expect(main.getByRole('tablist', { name: 'Application status' })).toHaveCount(0);
    await expect(main.getByText(/No (pending|approved|rejected) applications\./)).toHaveCount(0);
    await expect(main.getByRole('heading', { name: 'Verified NGOs' })).toHaveCount(0);
    await expect(main.getByText('No verified NGOs.')).toHaveCount(0);
    await expect(
      main.getByRole('button', { name: /^(Approve|Reject|Revoke|Confirm Revoke)$/ }),
    ).toHaveCount(0);
    await expect(main.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  });
});
