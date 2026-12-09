import { expect, test } from '@playwright/test';

test.describe('Offline experience', () => {
  test('prevents new translations while offline and recovers when online', async ({
    page,
    context,
  }) => {
    await page.goto('/');

    await page.getByRole('textbox', { name: 'Text' }).fill('Hello, world!');

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeEnabled();

    await context.setOffline(true);

    await expect(page.getByText('You are offline', { exact: true })).toBeVisible();

    await expect(page.getByRole('button', { name: 'Offline', exact: true })).toBeDisabled();

    await context.setOffline(false);

    await expect(page.getByText('You are offline', { exact: true })).not.toBeVisible();

    await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeEnabled();
  });

  test('loads the PWA and accesses saved translations offline', async ({ page, context }) => {
    await page.goto('/');

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });

    await page.reload();

    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await page.getByRole('textbox', { name: 'Text' }).fill('Hello, world!');

    await page.getByRole('button', { name: 'Translate', exact: true }).click();

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'History', exact: true }).click();

    const history = page.getByRole('dialog', {
      name: 'Translation history',
    });

    await expect(history.getByText('Hello, world!', { exact: true })).toBeVisible();

    await context.setOffline(true);

    await page.reload();

    await expect(page.getByText('You are offline', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'History', exact: true }).click();

    await expect(history.getByText('Hello, world!', { exact: true })).toBeVisible();

    await history.getByRole('button', { name: 'Reuse', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Text' })).toHaveValue('Hello, world!');

    await expect(page.getByText('Olá, mundo!', { exact: true })).toBeVisible();

    await expect(page.getByRole('button', { name: 'Offline', exact: true })).toBeDisabled();
  });
});
