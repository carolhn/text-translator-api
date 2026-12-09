import { expect, test } from '@playwright/test';

test.describe('Translator', () => {
  test('displays the translation form', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('textbox', { name: 'Text' })).toBeVisible();

    await expect(page.getByRole('combobox', { name: 'From' })).toBeEnabled();

    await expect(page.getByRole('combobox', { name: 'To' })).toBeEnabled();

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled();
  });
});
