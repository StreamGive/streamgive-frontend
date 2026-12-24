import { expect, test } from '@playwright/test';

test.describe('FAQ page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/faq');
  });

  test('renders the page heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { level: 1, name: 'Frequently asked questions' }),
    ).toBeVisible();
  });

  test('all questions start collapsed', async ({ page }) => {
    const buttons = page.getByRole('button', { name: /\?$/ });
    // Confirm at least one question button is on the page.
    await expect(buttons.first()).toBeVisible();

    // Every question button should have aria-expanded="false" on load.
    for (const button of await buttons.all()) {
      await expect(button).toHaveAttribute('aria-expanded', 'false');
    }
  });

  test('expanding a question reveals its answer', async ({ page }) => {
    const question = 'What is a stream?';
    const answer =
      'A stream is a recurring donation. You deposit funds once and they become available to the NGO second by second at the rate you chose, instead of in one lump sum.';

    const toggle = page.getByRole('button', { name: question });

    // Answer is hidden before clicking.
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText(answer)).toBeHidden();

    await toggle.click();

    // Answer is visible after clicking.
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText(answer)).toBeVisible();
  });

  test('collapsing a question hides its answer again', async ({ page }) => {
    const question = 'Can I cancel a stream?';
    const toggle = page.getByRole('button', { name: question });

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('"Expand all" opens every question and "Collapse all" closes them', async ({ page }) => {
    const expandAll = page.getByRole('button', { name: 'Expand all' });
    await expect(expandAll).toBeVisible();

    await expandAll.click();

    // After expanding, the button text changes to "Collapse all".
    const collapseAll = page.getByRole('button', { name: 'Collapse all' });
    await expect(collapseAll).toBeVisible();

    // Every accordion button should now be expanded.
    const questionButtons = page.locator('h2 button[aria-expanded]');
    for (const btn of await questionButtons.all()) {
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
    }

    await collapseAll.click();

    // Every accordion button should be collapsed again.
    for (const btn of await questionButtons.all()) {
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
    }
  });
});
