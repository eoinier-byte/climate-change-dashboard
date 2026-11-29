// End-to-end test (CCD-235): the Compare page at /compare (components/CompareCounties.jsx).
// It runs in a real Chrome against the example data (VITE_USE_MOCKS=true, set in playwright.config.js).
// There every county has Cork's projections, so any two counties warm by the same amount. Their warming
// ranks come from the made-up map values, which do differ: Cork is 23rd of 26 and Dublin 21st.
import { expect, test } from '@playwright/test';

const END = 'by the end of the century';

// The cells of one table row (County A, County B, A − B), found by its exact heading,
// so "Warming" does not also match "Warming rank"
const cells = (page, measure) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: measure, exact: true }) })
    .getByRole('cell');

const columnHeadings = (page) => page.getByRole('table').getByRole('columnheader');
const county = (page, letter) => page.getByRole('combobox', { name: `County ${letter}` });

// The two lines of bars for one scenario in "Warming in each future"
const bars = (page, scenario) => page.getByRole('group', { name: scenario, exact: true }).getByRole('listitem');

test.describe('the Compare page', () => {
  test('opens on Cork and Dublin, with the summary sentence and every row of the table', async ({ page }) => {
    // The banner on the home page is a link to the Compare page
    await page.goto('/');
    await page.getByRole('region', { name: 'Compare' }).getByRole('link', { name: 'Compare', exact: true }).click();
    await expect(page).toHaveURL(/\/compare$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Compare counties' })).toBeVisible();

    await expect(county(page, 'A')).toHaveValue('cork');
    await expect(county(page, 'B')).toHaveValue('dublin');
    await expect(page.getByText(`Cork and Dublin warm by the same amount ${END}, if nothing is done.`)).toBeVisible();

    await expect(columnHeadings(page)).toHaveText(['Measure', 'Cork', 'Dublin', 'A − B']);
    await expect(page.getByRole('table').getByRole('rowheader')).toHaveText([
      'Temperature',
      'Warming',
      'Rainfall',
      'Rain change',
      'Warming rank',
    ]);
    await expect(cells(page, 'Temperature')).toHaveText(['12.5 °C', '12.5 °C', '+0.00 °C']);
    await expect(cells(page, 'Warming')).toHaveText(['+2.71 °C', '+2.71 °C', '+0.00 °C']);
    await expect(cells(page, 'Rainfall')).toHaveText(['1,478 mm', '1,478 mm', '+0 mm']);
    await expect(cells(page, 'Rain change')).toHaveText(['+8.0%', '+8.0%', '+0.0 pts']);
    await expect(cells(page, 'Warming rank')).toHaveText(['23 of 26', '21 of 26', '2 lower']);
  });

  test('the swap button swaps the counties in the summary, the table and the address', async ({ page }) => {
    await page.goto('/compare');
    await expect(cells(page, 'Warming rank')).toHaveText(['23 of 26', '21 of 26', '2 lower']);

    await page.getByRole('button', { name: 'Swap counties' }).click();

    await expect(page).toHaveURL(/\/compare\?county=dublin&county2=cork$/);
    await expect(county(page, 'A')).toHaveValue('dublin');
    await expect(county(page, 'B')).toHaveValue('cork');
    await expect(page.getByText(`Dublin and Cork warm by the same amount ${END}, if nothing is done.`)).toBeVisible();
    await expect(columnHeadings(page)).toHaveText(['Measure', 'Dublin', 'Cork', 'A − B']);
    await expect(cells(page, 'Warming rank')).toHaveText(['21 of 26', '23 of 26', '2 higher']);
  });

  // The page has no tick boxes: one scenario is picked for the summary and table, and the bars show all three
  test('picking another scenario updates the summary, the table, the marked bars and the address', async ({ page }) => {
    await page.goto('/compare');
    const scenarios = page.getByRole('group', { name: 'Scenario', exact: true });
    await expect(page.getByRole('heading', { name: 'Warming in each future' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'RCP8.5', exact: true })).toHaveClass(/is-current/);

    await scenarios.getByRole('button', { name: 'RCP2.6' }).click();

    await expect(page).toHaveURL(/\/compare\?rcp=26$/);
    await expect(scenarios.getByRole('button', { name: 'RCP2.6' })).toHaveAttribute('aria-pressed', 'true');
    await expect(scenarios.getByRole('button', { name: 'RCP8.5' })).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText(`Cork and Dublin warm by the same amount ${END}, if the world cuts emissions.`)).toBeVisible();
    await expect(cells(page, 'Warming')).toHaveText(['+0.73 °C', '+0.73 °C', '+0.00 °C']);

    // The mark moves to the picked scenario, and every scenario keeps its bars
    await expect(page.getByRole('group', { name: 'RCP2.6', exact: true })).toHaveClass(/is-current/);
    await expect(page.getByRole('group', { name: 'RCP8.5', exact: true })).not.toHaveClass(/is-current/);
    await expect(bars(page, 'RCP2.6')).toHaveText(['Cork: +0.73°', 'Dublin: +0.73°']);
    await expect(bars(page, 'RCP4.5')).toHaveText(['Cork: +1.47°', 'Dublin: +1.47°']);
    await expect(bars(page, 'RCP8.5')).toHaveText(['Cork: +2.71°', 'Dublin: +2.71°']);
  });
});
