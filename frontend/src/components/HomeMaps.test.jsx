// Tests for the home page explorer: the scenario cards, the period toggle, the "Warms most" / "Warms least"
// lists, the single map with its county panel, and Share image. The API is a fake, so we choose the values.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { toPng } from 'html-to-image';
import HomeMaps from './HomeMaps';
import { COUNTIES } from '../data/counties';
import { getMap } from '../services/api';

vi.mock('../services/api', () => ({ getMap: vi.fn() }));
vi.mock('html-to-image', () => ({ toPng: vi.fn() })); // a real picture needs a real browser (CCD-392)

// Shows the address, so tests can read what the page wrote into the URL
function Address() {
  const { pathname, search } = useLocation();
  return <output data-testid="address">{pathname + search}</output>;
}

// Home owns the previewed and pinned county, so this holds them the same way
function Harness() {
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  return (
    <HomeMaps
      hover={hover}
      pinned={pinned}
      onHover={setHover}
      onPin={(slug) => {
        setPinned(slug);
        setHover(null);
      }}
    />
  );
}

async function renderMaps(address = '/') {
  render(
    <MemoryRouter initialEntries={[address]}>
      <Harness />
      <Address />
    </MemoryRouter>,
  );
  await act(async () => {});
}

// Every county is 9 degrees in the baseline. At the end of the century RCP2.6, RCP4.5 and RCP8.5 warm the first
// county (Carlow) by 1, 2 and 3 degrees, and each county after it in A to Z order by 0.01 more, so Wicklow
// warms most. Mid-century is half a degree less. Rain goes from 1,000 mm to 1,100 mm.
const WARMING = { rcp26: 1, rcp45: 2, rcp85: 3 };

function valueFor({ variable, scenario, period }, index) {
  if (variable === 'precipitation') return scenario === 'baseline' ? 1000 : 1100;
  if (scenario === 'baseline') return 9;
  return 9 + WARMING[scenario] + index * 0.01 - (period === '2021-2050' ? 0.5 : 0);
}

// A short answer in the shape of GET /api/map/
function answerFor(choices) {
  const values = COUNTIES.map((county, index) => valueFor(choices, index));
  return {
    ...choices,
    unit: choices.variable === 'temperature' ? 'degC' : 'mm',
    min: Math.min(...values).toFixed(3),
    max: Math.max(...values).toFixed(3),
    results: COUNTIES.map((county, index) => ({ county, value: values[index].toFixed(3) })),
  };
}

const serverError = () => Object.assign(new Error('boom'), { name: 'ApiError', status: 500 });
const isMapDefault = ({ variable, scenario, period }) =>
  variable === 'temperature' && scenario === 'rcp45' && period === '2071-2100';

const address = () => screen.getByTestId('address').textContent;
const card = (name) => screen.getByRole('radio', { name });
const periodButton = (name) => screen.getByRole('button', { name });
const mapCard = () => screen.getByRole('region', { name: 'County map' });
const map = () => within(mapCard()).getByRole('group', { name: /^Map of average yearly temperature/ });
const countyShape = (name) => within(map()).getByRole('button', { name: new RegExp(`^${name}(:|$)`) });
const panel = () => screen.getByRole('complementary', { name: 'County details' });
const panelCounty = () => within(panel()).getByRole('heading', { level: 2 }).textContent;
// The mouse leaving the whole map ends the preview
const leaveMap = () => fireEvent.mouseLeave(map().parentElement);
// A figure in the county panel, by its label
const stat = (label) => within(panel()).getByText(label, { selector: 'dt' }).nextElementSibling.textContent;

// The rows of "Warms most" or "Warms least" as text, e.g. "1Wicklow+2.25°"
function miniList(title) {
  const heading = screen.getByRole('heading', { level: 3, name: title });
  return within(heading.parentElement).getAllByRole('link');
}
const rows = (title) => miniList(title).map((link) => link.textContent);

beforeEach(() => {
  vi.clearAllMocks();
  getMap.mockImplementation(async (choices) => answerFor(choices));
});

describe('HomeMaps', () => {
  it('draws one map of the 26 counties, on a middle path at the end of the century', async () => {
    await renderMaps();

    expect(screen.getAllByRole('group', { name: /^Map of / })).toHaveLength(1);
    expect(within(map()).getAllByRole('button')).toHaveLength(26);
    expect(map().getAttribute('aria-label')).toBe(
      'Map of average yearly temperature by county, on a middle path, 2071–2100',
    );
    expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 11.0 °C');
    // One scale, from the baseline up to the warmest RCP8.5 value, rounded out to half degrees
    expect(within(mapCard()).getByText('9.0 °C')).toBeTruthy();
    expect(within(mapCard()).getByText('12.5 °C')).toBeTruthy();
  });

  it('asks for the temperature baseline once, every scenario in both periods, and rain for the one shown', async () => {
    await renderMaps();
    const sent = getMap.mock.calls.map(([c]) => `${c.variable} ${c.scenario} ${c.period} ${c.season}`);

    expect(sent.sort()).toEqual(
      [
        'temperature baseline 1976-2005 annual',
        ...['rcp26', 'rcp45', 'rcp85'].flatMap((scenario) => [
          `temperature ${scenario} 2021-2050 annual`,
          `temperature ${scenario} 2071-2100 annual`,
        ]),
        'precipitation baseline 1976-2005 annual',
        'precipitation rcp45 2071-2100 annual',
      ].sort(),
    );
  });

  describe('scenario cards', () => {
    it('picks the middle path, and shows the average warming and range on each card', async () => {
      await renderMaps();
      const cards = within(screen.getByRole('radiogroup', { name: 'Scenario' })).getAllByRole('radio');

      expect(cards.map((radio) => radio.checked)).toEqual([false, true, false]);
      expect(cards.map((radio) => radio.parentElement.querySelector('.future__average').textContent)).toEqual([
        '+1.1 °C',
        '+2.1 °C',
        '+3.1 °C',
      ]);
      expect(card('A middle path (RCP4.5)').parentElement.textContent).toContain('from +2.0° to +2.3° across counties');
    });

    it('changes the map, panel and ranking to the card picked, and writes it to the address', async () => {
      await renderMaps();
      const fillBefore = countyShape('Cork').style.fill;

      fireEvent.click(card('Nothing is done (RCP8.5)'));
      await act(async () => {});

      expect(card('Nothing is done (RCP8.5)').checked).toBe(true);
      expect(card('A middle path (RCP4.5)').checked).toBe(false);
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 12.0 °C');
      expect(countyShape('Cork').style.fill).not.toBe(fillBefore);
      expect(map().getAttribute('aria-label')).toContain('if nothing is done');
      expect(stat('Warming')).toBe('+3.0 °C');
      expect(rows('Warms most')[0]).toBe('1Wicklow+3.25°');
      expect(screen.getByText('Warming by 2071–2100, if nothing is done.', { exact: false })).toBeTruthy();
      expect(address()).toBe('/?rcp=85');
      expect(getMap.mock.calls.some(([c]) => c.variable === 'precipitation' && c.scenario === 'rcp85')).toBe(true);
    });

    it('leaves the default scenario out of the address', async () => {
      await renderMaps('/?rcp=26');
      expect(card('The world cuts emissions (RCP2.6)').checked).toBe(true);

      fireEvent.click(card('A middle path (RCP4.5)'));
      await act(async () => {});

      expect(address()).toBe('/');
    });

    it('shows the two other futures for the county in the panel', async () => {
      await renderMaps();
      const others = within(panel()).getAllByRole('listitem').map((item) => item.textContent);

      expect(others).toEqual(['The world cuts emissions10.0 °C +1.0', 'Nothing is done12.0 °C +3.0']);
    });
  });

  describe('period toggle', () => {
    it('starts at the end of the century', async () => {
      await renderMaps();

      expect(periodButton('End of century').getAttribute('aria-pressed')).toBe('true');
      expect(periodButton('Mid-century').getAttribute('aria-pressed')).toBe('false');
    });

    it('moves everything to mid-century and back, writing it to the address', async () => {
      await renderMaps();

      fireEvent.click(periodButton('Mid-century'));
      await act(async () => {});

      expect(periodButton('Mid-century').getAttribute('aria-pressed')).toBe('true');
      expect(address()).toBe('/?year=2050');
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 10.5 °C');
      expect(map().getAttribute('aria-label')).toContain('2021–2050');
      expect(card('A middle path (RCP4.5)').parentElement.textContent).toContain('+1.6 °C');
      expect(rows('Warms most')[0]).toBe('1Wicklow+1.75°');

      fireEvent.click(periodButton('End of century'));
      await act(async () => {});

      expect(address()).toBe('/');
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 11.0 °C');
    });

    it('opens on the scenario and period in the address', async () => {
      await renderMaps('/?rcp=85&year=2050');

      expect(card('Nothing is done (RCP8.5)').checked).toBe(true);
      expect(periodButton('Mid-century').getAttribute('aria-pressed')).toBe('true');
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 11.5 °C');
    });
  });

  describe('"Warms most" and "Warms least"', () => {
    it('lists five counties each, each with its own rank and warming', async () => {
      await renderMaps();

      expect(rows('Warms most')).toEqual([
        '1Wicklow+2.25°',
        '2Wexford+2.24°',
        '3Westmeath+2.23°',
        '4Waterford+2.22°',
        '5Tipperary+2.21°',
      ]);
      expect(rows('Warms least')).toEqual([
        '26Carlow+2.00°',
        '25Cavan+2.01°',
        '24Clare+2.02°',
        '23Cork+2.03°',
        '22Donegal+2.04°',
      ]);
      expect(screen.getByText(/Counties differ by only/).textContent).toContain('0.25 °C');
    });

    it('previews a county while its row is hovered or focused', async () => {
      await renderMaps();
      const [wicklow, wexford] = miniList('Warms most');

      fireEvent.mouseEnter(wicklow);
      expect(panelCounty()).toBe('Wicklow');
      expect(within(panel()).getByText('Preview')).toBeTruthy();
      fireEvent.mouseLeave(wicklow);
      expect(panelCounty()).toBe('Cork');

      fireEvent.focus(wexford);
      expect(panelCounty()).toBe('Wexford');
      fireEvent.blur(wexford);
      expect(panelCounty()).toBe('Cork');
    });

    it('opens the county page from a row', async () => {
      await renderMaps();

      fireEvent.click(miniList('Warms most')[0]);

      expect(address()).toBe('/county/wicklow');
    });
  });

  describe('hover and click on the map', () => {
    it('suggests Cork, with its figures, before anything is chosen', async () => {
      await renderMaps();

      expect(panelCounty()).toBe('Cork');
      expect(within(panel()).getByText('Suggested')).toBeTruthy();
      expect(countyShape('Cork').getAttribute('aria-pressed')).toBe('true');
      expect(stat('Warming')).toBe('+2.0 °C');
      expect(stat('Rainfall')).toBe('1,100 mm');
      expect(stat('Rain change')).toBe('+10.0%');
      expect(stat('Warming rank')).toBe('23 of 26');
    });

    it('previews the hovered county, and goes back when the mouse leaves the map', async () => {
      await renderMaps();

      fireEvent.mouseEnter(countyShape('Kerry'));

      expect(panelCounty()).toBe('Kerry');
      expect(within(panel()).getByText('Preview')).toBeTruthy();
      expect(mapCard().querySelector('.explore__tip').textContent).toBe('Kerry11.1 °C +2.1');
      expect(countyShape('Kerry').getAttribute('aria-pressed')).toBe('false');
      expect(address()).toBe('/'); // hovering never leaves the page

      leaveMap();

      expect(panelCounty()).toBe('Cork');
      expect(mapCard().querySelector('.explore__tip')).toBeNull();
    });

    it('pins a clicked county without leaving the page, and keeps it after previewing another', async () => {
      await renderMaps();

      fireEvent.click(countyShape('Kerry'));

      expect(within(panel()).getByText('Pinned')).toBeTruthy();
      expect(countyShape('Kerry').getAttribute('aria-pressed')).toBe('true');
      expect(countyShape('Cork').getAttribute('aria-pressed')).toBe('false');
      expect(address()).toBe('/');

      fireEvent.mouseEnter(countyShape('Mayo'));
      expect(panelCounty()).toBe('Mayo');
      leaveMap();

      expect(panelCounty()).toBe('Kerry');
      expect(within(panel()).getByText('Pinned')).toBeTruthy();
    });

    it.each(['Enter', ' '])('previews on keyboard focus and pins with the "%s" key', async (key) => {
      await renderMaps();

      fireEvent.focus(countyShape('Sligo'));
      expect(within(panel()).getByText('Preview')).toBeTruthy();
      fireEvent.keyDown(countyShape('Sligo'), { key });
      fireEvent.blur(countyShape('Sligo'));

      expect(panelCounty()).toBe('Sligo');
      expect(within(panel()).getByText('Pinned')).toBeTruthy();
    });
  });

  describe('"Open [county] dashboard"', () => {
    it('opens the suggested county', async () => {
      await renderMaps();

      fireEvent.click(screen.getByRole('link', { name: 'Open Cork dashboard' }));

      expect(address()).toBe('/county/cork');
    });

    it('follows the pinned county', async () => {
      await renderMaps();

      fireEvent.click(countyShape('Kerry'));
      const open = screen.getByRole('link', { name: 'Open Kerry dashboard' });
      expect(open.getAttribute('href')).toBe('/county/kerry');
      fireEvent.click(open);

      expect(address()).toBe('/county/kerry');
    });
  });

  describe('Share image (CCD-392)', () => {
    it('saves the map card, named after the scenario and period, without the screen-only text', async () => {
      toPng.mockResolvedValue('data:image/png;base64,AAA');
      const downloads = [];
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
        downloads.push(this.download);
      });
      await renderMaps('/?rcp=85&year=2050');
      fireEvent.mouseEnter(countyShape('Kerry'));

      fireEvent.click(screen.getByRole('button', { name: 'Share image' }));
      expect(await screen.findByText('Image downloaded.')).toBeTruthy();
      click.mockRestore();

      const [photographed, options] = toPng.mock.calls[0];
      expect(photographed).toBe(mapCard());
      expect(within(photographed).queryByRole('button', { name: 'Share image' })).toBeNull();
      // The explanation of the RCP code and the hover line are left out of the picture
      const excluded = photographed.querySelectorAll('[data-share-exclude]');
      expect(excluded).toHaveLength(2);
      excluded.forEach((node) => expect(options.filter(node)).toBe(false));
      expect(options.filter(photographed)).toBe(true);
      expect(downloads).toEqual(['county-map-rcp85-2021-2050.png']);
    });

    it('says so when the picture cannot be made, and can be tried again', async () => {
      toPng.mockRejectedValue(new Error('no canvas'));
      await renderMaps();

      fireEvent.click(screen.getByRole('button', { name: 'Share image' }));

      expect(await screen.findByText("Couldn't make the image. Please try again.")).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Share image' }).disabled).toBe(false);
    });
  });

  describe('loading and errors', () => {
    it('shows one Loading message over the map until the values arrive', async () => {
      getMap.mockReturnValue(new Promise(() => {}));
      await renderMaps();

      expect(within(mapCard().parentElement).getAllByText('Loading map data…')).toHaveLength(1);
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork');
      expect(stat('Warming')).toBe('–');
      expect(stat('Warming rank')).toBe('–');
      expect(screen.queryByText(/Counties differ by only/)).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it.each([
      ['the shown scenario', isMapDefault],
      ['the baseline', (c) => c.variable === 'temperature' && c.scenario === 'baseline'],
    ])('says the map could not be loaded when %s fails, and Retry loads it', async (_, fails) => {
      getMap.mockImplementation(async (choices) => {
        if (fails(choices)) throw serverError();
        return answerFor(choices);
      });
      await renderMaps();

      const alert = within(mapCard()).getByRole('alert');
      expect(alert.textContent).toContain('The server had a problem');
      expect(screen.queryByText('Loading map data…')).toBeNull();

      getMap.mockImplementation(async (choices) => answerFor(choices));
      fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
      await act(async () => {});

      expect(screen.queryByRole('alert')).toBeNull();
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 11.0 °C');
    });

    it('only shows the error while the failed scenario is the one picked', async () => {
      getMap.mockImplementation(async (choices) => {
        if (isMapDefault(choices)) throw serverError();
        return answerFor(choices);
      });
      await renderMaps();
      expect(within(mapCard()).getByRole('alert')).toBeTruthy();

      fireEvent.click(card('Nothing is done (RCP8.5)'));
      await act(async () => {});

      expect(screen.queryByRole('alert')).toBeNull();
      expect(countyShape('Cork').getAttribute('aria-label')).toBe('Cork: 12.0 °C');
    });
  });
});
