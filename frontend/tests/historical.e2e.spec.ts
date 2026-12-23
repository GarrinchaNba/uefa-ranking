import { expect, test } from '@playwright/test';

test('displays historical observations without claiming live rankings', async ({ page }) => {
  test.skip(process.env.UEFA_E2E_DATA_MODE !== 'real', 'Run with UEFA_E2E_DATA_MODE=real');
  await page.goto('/');
  await expect(page.getByText('Historical data', { exact: true })).toBeVisible();
  await expect(page.getByText(/non-official and unverified/)).toBeVisible();
  await expect(page.getByText('Live data', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Season', exact: true })).toHaveValue('2024-25');
  const row = page.locator('tr.ranking-row').filter({
    has: page.getByRole('rowheader', { name: 'BSC Young Boys', exact: true }),
  });
  await expect(row).toContainText('Unavailable');
  await expect(row.getByLabel('Unknown association')).toHaveText('-');
  await row.click();
  const detail = page.getByRole('region', { name: 'BSC Young Boys 2024-25 season details' });
  await expect(detail).toContainText('Season points: Unavailable');
  await detail.getByLabel('Unknown points for BSC Young Boys vs Aston Villa FC').click();
  await expect(detail).toContainText('BSC Young Boys 0–3 Aston Villa FC');
  await page.getByRole('tab', { name: 'Countries' }).click();
  await expect(page.getByText('No associations are available for this five-season period.')).toBeVisible();
});
