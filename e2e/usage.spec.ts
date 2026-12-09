import { expect, test } from '@playwright/test';

test.describe('Translation quota usage', () => {
  test('displays the current translation quota', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Translation quota usage' }).click();

    await expect(page.getByText('125,000 of 500,000')).toBeVisible();

    await expect(page.getByText('25%', { exact: true })).toBeVisible();

    await expect(page.getByText('375,000 characters remaining')).toBeVisible();

    await expect(
      page.getByRole('progressbar', { name: 'Translation quota usage' }),
    ).toHaveAttribute('aria-valuenow', '25');
  });

  test('refreshes quota usage after a successful translation', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Translation quota usage' }).click();

    await expect(page.getByText('25%', { exact: true })).toBeVisible();

    await page.keyboard.press('Escape');

    await page.getByRole('textbox', { name: 'Text' }).fill('Hello, world!');

    const usageResponse = page.waitForResponse(
      (response) =>
        response.url() === 'http://127.0.0.1:3334/usage' &&
        response.request().method() === 'GET' &&
        response.status() === 200,
    );

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await usageResponse;

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();
  });
});
