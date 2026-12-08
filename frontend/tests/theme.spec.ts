import { expect, test } from '@playwright/test';

test('switches themes and remembers the selection', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  const root = page.locator('html');
  const queue = page.getByRole('complementary', { name: 'Chart queue' });
  await expect(queue).toHaveCSS('background-color', 'rgb(255, 255, 255)');

  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(queue).toHaveCSS('background-color', 'rgb(25, 38, 32)');
  await page.getByRole('button', { name: /James Okafor/ }).click();
  await expect(page.getByText('Suspect', { exact: true }).first()).toBeVisible();

  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(queue).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
});
