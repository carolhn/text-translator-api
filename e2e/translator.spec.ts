import { expect, test } from '@playwright/test';

test.describe('Translator', () => {
  test('displays the translation form', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('textbox', { name: 'Text' })).toBeVisible();

    await expect(page.getByRole('combobox', { name: 'From' })).toBeEnabled();

    await expect(page.getByRole('combobox', { name: 'To' })).toBeEnabled();

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled();
  });

  test('translates text with automatic language detection', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('textbox', { name: 'Text' }).fill('Hello, world!');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await expect(page.getByText('Detected language: English', { exact: true })).toBeVisible();
  });

  test('translates text with manually selected languages', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('combobox', { name: 'From' }).click();
    await page.getByRole('option', { name: 'Portuguese', exact: true }).click();

    await page.getByRole('combobox', { name: 'To' }).click();
    await page
      .getByRole('option', {
        name: 'American English',
        exact: true,
      })
      .click();

    await page.getByRole('textbox', { name: 'Text' }).fill('Olá, mundo!');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Hello, world!', { exact: true })).toBeVisible();

    await expect(page.getByText('Detected language: Portuguese', { exact: true })).toBeVisible();
  });

  test('prevents translations exceeding the character limit', async ({ page }) => {
    await page.goto('/');

    const textarea = page.getByRole('textbox', { name: 'Text' });

    await textarea.fill('a'.repeat(1501));

    await expect(textarea).toHaveAttribute('aria-invalid', 'true');

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled();

    await expect(page.getByText('1501 / 1500', { exact: true })).toBeVisible();
  });

  test('prevents translations between equivalent languages', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('combobox', { name: 'From' }).click();
    await page.getByRole('option', { name: 'Portuguese', exact: true }).click();

    await page.getByRole('textbox', { name: 'Text' }).fill('Olá, mundo!');

    await expect(page.getByText('Translation not required')).toBeVisible();

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeDisabled();
  });

  test('displays an error when the translation provider is unavailable', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('textbox', { name: 'Text' }).fill('Provider unavailable');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Could not translate', { exact: true })).toBeVisible();

    await expect(
      page.getByText('The translation service is unavailable.', { exact: true }),
    ).toBeVisible();

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeEnabled();
  });

  test('swaps manually selected languages', async ({ page }) => {
    await page.goto('/');

    const from = page.getByRole('combobox', { name: 'From' });
    const to = page.getByRole('combobox', { name: 'To' });
    const swap = page.getByRole('button', { name: 'Swap languages' });

    await from.click();
    await page.getByRole('option', { name: 'English', exact: true }).click();

    await expect(swap).toBeEnabled();

    await swap.click();

    await expect(from).toHaveText('Portuguese');
    await expect(to).toHaveText('American English');
  });

  test('translates text in both directions using language swap', async ({ page }) => {
    await page.goto('/');

    const from = page.getByRole('combobox', { name: 'From' });
    const to = page.getByRole('combobox', { name: 'To' });
    const textarea = page.getByRole('textbox', { name: 'Text' });
    const swap = page.getByRole('button', { name: 'Swap languages' });
    const translate = page.getByRole('button', {
      name: 'Translate',
      exact: true,
    });

    await textarea.fill('Hello, world!');
    await translate.click();

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await expect(swap).toBeEnabled();

    await swap.click();

    await expect(from).toHaveText('Portuguese');
    await expect(to).toHaveText('American English');
    await expect(textarea).toHaveValue('Olá, mundo!');

    await expect(page.getByText('Detected language: English', { exact: true })).not.toBeVisible();

    await translate.click();

    await expect(page.getByText('Hello, world!', { exact: true })).toBeVisible();

    await expect(page.getByText('Detected language: Portuguese', { exact: true })).toBeVisible();
  });

  test('disables language swap when the source language is unknown', async ({ page }) => {
    await page.goto('/');

    const from = page.getByRole('combobox', { name: 'From' });
    const swap = page.getByRole('button', { name: 'Swap languages' });

    await expect(from).toBeEnabled();
    await expect(from).toHaveText('Detect automatically');
    await expect(swap).toBeDisabled();
  });

  test('copies translated text to the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    await page.goto('/');

    await page.getByRole('textbox', { name: 'Text' }).fill('Hello, world!');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Copy translation' }).click();

    await expect(page.getByRole('button', { name: 'Copied!' })).toBeVisible();

    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());

    expect(clipboardText).toBe('Olá, mundo!');
  });
});
