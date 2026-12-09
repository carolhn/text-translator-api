import { expect, test } from '@playwright/test';

test.describe('Translation history', () => {
  test('persists, reuses and deletes a saved translation', async ({ page }) => {
    await page.goto('/');

    const textarea = page.getByRole('textbox', { name: 'Text' });
    const historyButton = page.getByRole('button', {
      name: 'History',
      exact: true,
    });

    await textarea.fill('Hello, world!');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await historyButton.click();

    const history = page.getByRole('dialog', {
      name: 'Translation history',
    });

    await expect(history.getByText('Hello, world!', { exact: true })).toBeVisible();
    await expect(history.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await page.reload();

    await historyButton.click();

    await expect(history.getByText('Hello, world!', { exact: true })).toBeVisible();

    await history.getByRole('button', { name: 'Reuse' }).click();

    await expect(history).not.toBeVisible();
    await expect(textarea).toHaveValue('Hello, world!');
    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await historyButton.click();

    await history.getByRole('button', { name: 'Delete translation' }).click();

    await expect(history.getByText('No saved translations')).toBeVisible();

    await page.reload();

    await historyButton.click();

    await expect(history.getByText('No saved translations')).toBeVisible();
  });
});
