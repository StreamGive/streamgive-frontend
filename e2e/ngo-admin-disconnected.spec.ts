import { expect, test } from '@playwright/test';

/**
 * `/ngo-admin` is only reachable with an NGO's wallet connected, so the
 * disconnected state is what every first-time visitor (and every CI run,
 * which has no wallet extension) actually sees. Nothing else in the suite
 * visits this route, so a broken guard there would either render an empty
 * page or throw instead of asking for a wallet.
 *
 * No wallet is connected here on purpose: the prompt shown while
 * `address` is null is the whole assertion, and the page must not try to
 * look anything up without one.
 */
test.describe('NGO admin without a wallet', () => {
  test('asks for a wallet instead of rendering the admin streams', async ({ page }) => {
    await page.goto('/ngo-admin');

    await expect(page.getByRole('heading', { name: 'NGO admin', level: 1 })).toBeVisible();

    await expect(page.getByText(/connect your ngo.s wallet to manage your streams/i)).toBeVisible();

    // The prompt's only action: it opens a wallet, it does not submit anything
    // on the page.
    const connectButton = page
      .getByRole('main')
      .getByRole('button', { name: 'Connect Wallet', exact: true });
    await expect(connectButton).toBeVisible();
    await expect(connectButton).toBeEnabled();

    // Wallet-gated content must stay off the page until a wallet is connected.
    await expect(page.getByText(/total withdrawn/i)).toBeHidden();
    await expect(page.getByText(/remaining balance/i)).toBeHidden();
    await expect(page.getByText(/this wallet isn.t registered as an ngo yet/i)).toBeHidden();
  });

  test('links to the wallet troubleshooting guide', async ({ page }) => {
    await page.goto('/ngo-admin');

    const troubleshooting = page.getByRole('link', { name: /trouble connecting/i });
    await expect(troubleshooting).toBeVisible();
    await expect(troubleshooting).toHaveAttribute(
      'href',
      'https://github.com/StreamGive/streamgive-frontend/blob/main/docs/WALLET_TROUBLESHOOTING.md',
    );
  });
});
