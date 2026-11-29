// End-to-end test (CCD-234): a user starts on the home page map and ends up on a county page.
// It runs in a real Chrome against the example data (VITE_USE_MOCKS=true, set in playwright.config.js).
import { expect, test } from '@playwright/test';

test.describe('from the map to a county page', () => {
  test('open Cork from the map and see its dashboard', async ({ page }) => {
    // 1. Open the home page
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: "Three futures for Ireland's climate" })).toBeVisible();

    // 2. Wait for the map to load its values. There is one map, and each county on it is a button named like
    //    "Cork: 11.1 °C". Before the values arrive it is just "Cork", so waiting for the ":" means the data is in.
    const map = page.getByRole('region', { name: 'County map' }).getByRole('group', { name: /^Map of average yearly temperature/ });
    const cork = map.getByRole('button', { name: /^Cork: / });
    await expect(cork).toBeVisible();

    // 3. Pin Cork. Using the keyboard (Enter on the county) is more reliable in a test than clicking a shape
    //    that touches its neighbours. Pinning stays on the home page and shows Cork in the county panel.
    await cork.focus();
    await page.keyboard.press('Enter');
    const panel = page.getByRole('complementary', { name: 'County details' });
    await cork.blur(); // ends the preview, so the panel shows what is pinned
    await expect(panel.getByText('Pinned', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await panel.getByRole('link', { name: 'Open Cork dashboard' }).click();

    // 4. We are on Cork's page: the address, the title and the charts are there
    await expect(page).toHaveURL(/\/county\/cork$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Cork' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Temperature' })).toBeVisible();
    // Chart.js draws each chart on a <canvas>, so at least one should be on the page
    await expect(page.locator('canvas').first()).toBeVisible();
  });

  test('find Kerry with the search box', async ({ page }) => {
    await page.goto('/');

    // Type a county and press Open, like a user who doesn't use the map
    await page.getByLabel('Find a county').fill('Kerry');
    await page.getByRole('button', { name: 'Open', exact: true }).click();

    await expect(page).toHaveURL(/\/county\/kerry$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Kerry' })).toBeVisible();
  });
});