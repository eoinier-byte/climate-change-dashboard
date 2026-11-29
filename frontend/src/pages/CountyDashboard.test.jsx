// Tests for the county dashboard page (CCD-149, CCD-142, CCD-143, CCD-407, CCD-406, CCD-375, CCD-391).
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CountyDashboard from './CountyDashboard';
import { getAnalogues, getCommentary, getCounties, getCounty, getImpacts, getProjections, getSeaLevel } from '../services/api';
import { analogueRows } from '../test/analogueRows';
import { mockImpactsCork } from '../mocks/impacts';
import { mockCork, mockCorkRows } from '../mocks/countyRows';
import { mockSeaLevelCork } from '../mocks/seaLevel';
import { ROUTES, countyPath } from '../routes';

// Replace the real API calls with fakes, so the tests never need the backend
vi.mock('../services/api', () => ({
  getCounties: vi.fn(),
  getCounty: vi.fn(),
  getProjections: vi.fn(),
  getSeaLevel: vi.fn(),
  getImpacts: vi.fn(),
  getAnalogues: vi.fn(),
  getCommentary: vi.fn(),
}));

// The test browser (jsdom) cannot draw on a <canvas>, so swap the real charts
// for simple placeholders that keep the chart's title as their label.
// data-lines lists the scenario names the chart would draw, e.g. "RCP2.6,RCP8.5".
vi.mock('react-chartjs-2', () => ({
  Line: (props) => (
    <div
      data-testid="line-chart"
      aria-label={props['aria-label']}
      data-lines={props.data.datasets.map((d) => d.label).join(',')}
    />
  ),
}));

// Shows the "?..." part of the current URL, so a test can check what the page wrote there
function CurrentSearch() {
  return <p data-testid="current-search">{useLocation().search}</p>;
}

// Opens the page at /county/<slug><search>, the same way the real app does,
// e.g. renderCounty('cork', '?rcp=85')
function renderCounty(slug = 'cork', search = '') {
  render(
    <MemoryRouter initialEntries={[countyPath(slug) + search]}>
      <Routes>
        <Route
          path={ROUTES.county}
          element={
            <>
              <CountyDashboard />
              <CurrentSearch />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

// The scenarios with a bar in one season of one set of season bars, e.g. "rcp26,rcp85"
const seasonScenarios = () =>
  screen
    .getAllByRole('list', { name: 'Winter' })
    .map((list) => [...list.querySelectorAll('li')].map((item) => item.dataset.scenario).join(','));

describe('CountyDashboard', () => {
  // Start every test with fresh fakes that return Cork's data
  beforeEach(() => {
    vi.clearAllMocks();
    getCounties.mockResolvedValue([mockCork, { id: 8, name: 'Kerry', slug: 'kerry', has_coastline: true }]);
    getCounty.mockResolvedValue(mockCork);
    getProjections.mockResolvedValue(mockCorkRows);
    getSeaLevel.mockResolvedValue(mockSeaLevelCork);
    getImpacts.mockResolvedValue(mockImpactsCork);
    getAnalogues.mockResolvedValue(analogueRows);
    getCommentary.mockResolvedValue({ commentary: { summary: 'Cork is projected to get warmer.', sea_level: null } });
  });


  it('shows the climate analogue block for the county (CCD-373)', async () => {
    renderCounty('cork');
    expect(await screen.findByText(/most like/, {}, { timeout: 5000 })).toBeTruthy();
    // Every scenario is ticked by default, so it asks for the highest one, and the default period
    expect(getAnalogues).toHaveBeenCalledWith('cork', { scenario: 'rcp85', period: '2071-2100' }, expect.anything());
  });

  it('shows the AI-generated summary and asks for the highest ticked scenario (CCD-285)', async () => {
    renderCounty('cork', '?rcp=26,45');
    expect(await screen.findByText('Cork is projected to get warmer.', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /AI summary/ })).toBeTruthy();
    expect(getCommentary).toHaveBeenCalledWith('cork', 'rcp45', expect.anything());
  });

  it('still shows the charts when there is no AI summary (CCD-285)', async () => {
    getCommentary.mockRejectedValue(new Error('API error 503 for /agent/commentary/cork/rcp85/'));
    renderCounty('cork');
    expect(await screen.findByRole('heading', { name: 'Temperature' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('heading', { name: /AI summary/ })).toBeNull());
  });

  it('shows the "What this means for you" impacts block for the county (CCD-375)', async () => {
    renderCounty('cork');
    // The block loads its own data, so wait for one of its cards
    // The first test in the file also pays for loading the page's code, so it is given longer than the 1 second default
    expect(await screen.findByRole('heading', { name: 'Frost days' }, { timeout: 5000 })).toBeTruthy();
    expect(getImpacts).toHaveBeenCalledWith('cork');
  });

  it('still shows the charts when the impacts request fails (CCD-375)', async () => {
    getImpacts.mockRejectedValue(new Error('API error 500 for /counties/cork/impacts/'));
    renderCounty('cork');
    expect(await screen.findByRole('heading', { name: 'Temperature' })).toBeTruthy();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('shows the "Switch county" search box (CCD-159, CCD-166)', async () => {
    renderCounty('cork');
    const box = await screen.findByRole('combobox', { name: 'Switch county' });
    expect(box.value).toBe('');
    expect(screen.getByRole('heading', { level: 1, name: 'Cork' })).toBeTruthy();
  });

  it('loads the new county when another one is chosen', async () => {
    const user = userEvent.setup();
    renderCounty('cork');
    const box = await screen.findByRole('combobox', { name: 'Switch county' });

    await user.type(box, 'Kerry{Enter}');

    // The page asks the API for Kerry's data
    await vi.waitFor(() => expect(getCounty).toHaveBeenCalledWith('kerry'));
    expect(getProjections).toHaveBeenCalledWith({ county: 'kerry' });
  });

  it('keeps the dropdown on screen while the new county loads, without reloading the county list', async () => {
    const user = userEvent.setup();
    renderCounty('cork');
    const box = await screen.findByRole('combobox', { name: 'Switch county' });

    // Kerry's data never finishes loading in this test, so the page stays on "Loading…"
    getCounty.mockReturnValue(new Promise(() => {}));
    await user.type(box, 'Kerry{Enter}');

    expect(screen.getByRole('status').textContent).toBe('Loading county data…');
    expect(screen.getByRole('combobox', { name: 'Switch county' })).toBeTruthy();
    // The county list was downloaded once, not again for Kerry
    expect(getCounties).toHaveBeenCalledTimes(1);
  });

  it('shows a loading message first', () => {
    renderCounty();
    expect(screen.getByRole('status').textContent).toBe('Loading county data…');
  });

  it('asks the API for the county and its projections using the slug from the URL', async () => {
    renderCounty('cork');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    expect(getCounty).toHaveBeenCalledWith('cork');
    expect(getProjections).toHaveBeenCalledWith({ county: 'cork' });
  });

  it("shows today's temperature and rainfall from the county summary", async () => {
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    expect(screen.getByText('9.8 °C')).toBeTruthy();
    expect(screen.getByText('1,369 mm')).toBeTruthy();
  });

  it('shows the yearly charts and season bars for temperature and rainfall, and the sea-level chart', async () => {
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    const lineCharts = screen.getAllByTestId('line-chart').map((chart) => chart.getAttribute('aria-label'));
    expect(lineCharts).toEqual([
      'Temperature in Cork (annual), °C',
      'Precipitation in Cork (annual), mm',
      "Sea-level rise at Cork's coast, cm", // CCD-407
    ]);

    // Seasonal temperature (CCD-157) comes first, in the Temperature section
    const seasons = screen.getAllByRole('group', { name: /^Change in .* by season/ });
    expect(seasons.map((group) => group.getAttribute('aria-label'))).toEqual([
      'Change in temperature by season in Cork, 2071-2100 (°C)',
      'Change in precipitation by season in Cork, 2071-2100 (%)',
    ]);
    expect(screen.getByRole('group', { name: 'Sea-level rise by 2100' })).toBeTruthy();
  });

  it('shows all three scenarios on every chart to start with (CCD-158, CCD-165)', async () => {
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    const charts = screen.getAllByTestId('line-chart');
    expect(charts).toHaveLength(3); // temperature, rainfall and sea level
    charts.forEach((chart) => expect(chart.getAttribute('data-lines')).toBe('RCP2.6,RCP4.5,RCP8.5'));
    expect(seasonScenarios()).toEqual(['rcp26,rcp45,rcp85', 'rcp26,rcp45,rcp85']);
  });

  it('hides a scenario on every chart when its box is unticked', async () => {
    const user = userEvent.setup();
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    await user.click(screen.getByRole('checkbox', { name: /RCP4\.5/ }));

    screen.getAllByTestId('line-chart').forEach((chart) => expect(chart.getAttribute('data-lines')).toBe('RCP2.6,RCP8.5'));
    expect(seasonScenarios()).toEqual(['rcp26,rcp85', 'rcp26,rcp85']);
  });

  it('restores the scenarios from the URL (CCD-406)', async () => {
    renderCounty('cork', '?rcp=26,85');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    expect(screen.getByRole('checkbox', { name: /RCP4\.5/ }).checked).toBe(false);
    screen.getAllByTestId('line-chart').forEach((chart) => expect(chart.getAttribute('data-lines')).toBe('RCP2.6,RCP8.5'));
    expect(seasonScenarios()).toEqual(['rcp26,rcp85', 'rcp26,rcp85']);
  });

  it('writes the scenarios into the URL when a box is unticked (CCD-406)', async () => {
    const user = userEvent.setup();
    renderCounty('cork');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    await user.click(screen.getByRole('checkbox', { name: /RCP4\.5/ }));

    expect(screen.getByTestId('current-search').textContent).toBe('?rcp=26%2C85');
  });

  it('shows the seasonal charts for the period in the URL, and writes a new choice there (CCD-406)', async () => {
    const user = userEvent.setup();
    renderCounty('cork');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    // Default: end of century, so both sets of season bars are for 2071-2100
    expect(screen.getByRole('radio', { name: '2071–2100' }).checked).toBe(true);
    expect(screen.getAllByRole('group', { name: /by season .*2071-2100/ })).toHaveLength(2);

    await user.click(screen.getByRole('radio', { name: '2021–2050' }));

    expect(screen.getByTestId('current-search').textContent).toBe('?period=2021-2050');
    // The mock data only has seasonal rows for 2071-2100, so 2021-2050 shows the "no data" message.
    // That proves the charts now ask for the chosen period.
    expect(screen.queryAllByRole('group', { name: /by season/ })).toHaveLength(0);
    expect(screen.getAllByText('No seasonal data is available for this selection.')).toHaveLength(2);
  });

  it('shows the sections in the agreed order, with reserved slots (CCD-180)', async () => {
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    const sections = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(sections).toEqual([
      "Today's climate (1976-2005 average)",
      'AI summary',
      'Climate twin',
      'Temperature',
      'Rainfall',
      'Sea level',
      'What this means for you',
      'Warming stripes',
      'Share this view',
    ]);
  });

  it('shows warming stripes for the ticked scenarios (CCD-391)', async () => {
    renderCounty('cork', '?rcp=85');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });

    expect(screen.getByRole('heading', { level: 3, name: 'Warming stripes for Cork' })).toBeTruthy();
    expect(screen.getAllByRole('img', { name: /^RCP8\.5, / })).toHaveLength(3);
    expect(screen.queryAllByRole('img', { name: /^RCP2\.6, / })).toHaveLength(0);
  });

  it('shows stripes for all three scenarios by default (CCD-391)', async () => {
    renderCounty('cork');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });
    expect(screen.getAllByRole('img', { name: /^RCP/ })).toHaveLength(9);
  });

  it('has a "Copy link to this view" button in the actions (CCD-180)', async () => {
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });
    expect(screen.getByRole('button', { name: 'Copy link to this view' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Share or export' }).getAttribute('href')).toBe('#share');
  });

  it('asks the API for the sea level of the county in the URL (CCD-407)', async () => {
    renderCounty('cork');
    await screen.findByRole('heading', { level: 1, name: 'Cork' });
    expect(getSeaLevel).toHaveBeenCalledWith('cork');
  });

  it('has no Sea level section for a county with no coastline', async () => {
    getCounty.mockResolvedValue({ ...mockCork, has_coastline: false });
    renderCounty();
    await screen.findByRole('heading', { level: 1, name: 'Cork' });
    expect(screen.queryByRole('heading', { name: 'Sea level' })).toBeNull();
  });

  it('still shows the page if only the sea level fails to load', async () => {
    getSeaLevel.mockRejectedValue(new Error('API error 500 for /sea-level/cork/'));
    renderCounty();

    expect(await screen.findByRole('heading', { level: 1, name: 'Cork' })).toBeTruthy();
    expect(screen.getByText('No sea-level data is available for this county.')).toBeTruthy();
  });

  it('shows "County not found" for an unknown county', async () => {
    getCounty.mockRejectedValue(new Error('API error 404 for /counties/atlantis/'));
    renderCounty('atlantis');

    expect(await screen.findByRole('heading', { level: 1, name: 'County not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the map' }).getAttribute('href')).toBe(ROUTES.home);
  });

  it('shows an error message when the API is down', async () => {
    getProjections.mockRejectedValue(new Error('API error 500 for /projections/'));
    renderCounty();

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('could not load the data');

    // "Try again" asks the server once more
    getProjections.mockResolvedValue(mockCorkRows);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Cork' })).toBeTruthy();
  });


  it('scrolls to the section named after # in the address, once the data has loaded (CCD-387)', async () => {
    // jsdom cannot scroll, so a stand-in notes which element was asked to scroll into view
    const scrolled = [];
    Element.prototype.scrollIntoView = function scrollIntoView() {
      scrolled.push(this.id);
    };
    try {
      renderCounty('cork', '?rcp=45&period=2021-2050#rainfall-heading');
      await screen.findByRole('heading', { name: 'Rainfall' });
      expect(scrolled).toContain('rainfall-heading');
    } finally {
      delete Element.prototype.scrollIntoView; // jsdom has none, so this puts it back as it was
    }
  });
});