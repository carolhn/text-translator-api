import { expect, test } from '@playwright/test';

const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
];

test.describe('Responsive layout', () => {
  for (const viewport of viewports) {
    test(`displays the translation form on ${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await page.goto('/');

      await expect(page.getByRole('combobox', { name: 'From' })).toBeVisible();
      await expect(page.getByRole('combobox', { name: 'To' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Text' })).toBeVisible();

      await expect(page.getByRole('button', { name: 'Translate', exact: true })).toBeVisible();

      await expect(page.getByRole('button', { name: 'History', exact: true })).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );

      expect(hasHorizontalOverflow).toBe(false);
    });
  }
});
