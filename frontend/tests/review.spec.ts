import { expect, test } from '@playwright/test';

test('review suspect codes, approve the chart, and reopen it read-only', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'My queue' })).toBeVisible();
  await expect(page.getByText('5 charts awaiting approval')).toBeVisible();
  await page.getByRole('button', { name: 'Pending', exact: true }).click();
  await expect(page.getByText('Showing 3 of 6 charts')).toBeVisible();
  await page.getByRole('button', { name: /Maya Thompson/ }).click();
  await expect(page.getByText('Diabetes follow-up')).toBeVisible();
  const diabetes = page.getByRole('article').filter({ hasText: 'E11.65' });
  const kidney = page.getByRole('article').filter({ hasText: 'N18.3' });
  await expect(diabetes.getByText('Suspect', {exact: true})).toBeVisible();
  await expect(kidney.getByText('Suspect', {exact: true})).toBeVisible();
  const approve = page.getByRole('button', { name: 'Approve chart' });
  await expect(approve).toBeDisabled();

  await diabetes.getByRole('button', { name: 'Replace' }).click();
  await page.getByRole('textbox', { name: 'Search ICD-10-CM lookup' }).fill('without complications');
  await page.getByRole('button', { name: /E11.9/ }).click();
  await expect(diabetes.getByText('Replaced', {exact: true})).toBeVisible();
  await expect(approve).toBeDisabled();
  await kidney.getByRole('button', { name: 'Remove' }).click();
  await expect(approve).toBeEnabled();
  await approve.click();
  await expect(page.getByText('4 charts awaiting approval')).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Approved', exact: true }).click();
  await page.getByRole('button', { name: /Maya Thompson/ }).click();
  await expect(diabetes.getByText('E11.9', {exact: true})).toBeVisible();
  await expect(kidney.getByText('Removed', {exact: true})).toBeVisible();
  await expect(diabetes.getByRole('button', { name: 'Replace' })).toHaveCount(0);
  await expect(approve).toHaveCount(0);

  await page.getByRole('button', { name: 'Pending', exact: true }).click();
  await page.getByRole('button', { name: /Sofia Chen/ }).click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(page.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(approve).toBeEnabled();
});
