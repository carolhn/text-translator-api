import { expect, test } from '@playwright/test';

test.describe('Keyboard navigation', () => {
  test('submits a translation using the keyboard', async ({ page }) => {
    await page.goto('/');

    const textarea = page.getByRole('textbox', { name: 'Text' });

    const translateButton = page.getByRole('button', {
      name: 'Translate',
      exact: true,
    });

    await textarea.fill('Hello, world!');

    await expect(translateButton).toBeEnabled();

    await textarea.focus();

    await page.keyboard.press('Tab');

    await expect(translateButton).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();
  });
});
