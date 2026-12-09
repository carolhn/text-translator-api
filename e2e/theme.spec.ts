import { expect, test } from '@playwright/test';

test.describe('Theme', () => {
  test('persists the selected theme after reloading', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });

    await page.goto('/');

    const html = page.locator('html');

    await page.getByRole('button', { name: 'Ativar tema escuro' }).click();

    await expect(html).toHaveClass(/\bdark\b/);

    await page.reload();

    await expect(html).toHaveClass(/\bdark\b/);

    await page.getByRole('button', { name: 'Ativar tema claro' }).click();

    await expect(html).not.toHaveClass(/\bdark\b/);

    await page.reload();

    await expect(html).not.toHaveClass(/\bdark\b/);
  });
});
