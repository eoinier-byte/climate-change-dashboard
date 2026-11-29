import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Home from './Home';

// The maps and the Compare section ask the API for values; here they just wait, so the test only looks at the page layout
vi.mock('../services/api', () => {
  const waiting = vi.fn(() => new Promise(() => {}));
  return { getMap: waiting, getCounties: waiting, getProjections: waiting };
});

function renderHome() {
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );
}

describe('home page', () => {
  it('has a title and says projections, not forecasts', () => {
    renderHome();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/three futures for Ireland/i);
    expect(screen.getByText(/not forecasts/i)).toBeTruthy();
  });

  it('has a county search and a place for the map', () => {
    renderHome();
    expect(screen.getByLabelText('Find a county')).toBeTruthy();
    expect(document.getElementById('map-root')).not.toBeNull();
  });

  it('draws one map of the 26 counties for the selected scenario inside the map area (CCD-379)', () => {
    renderHome();
    const mapArea = document.getElementById('map-root');
    expect(within(mapArea).getByRole('radio', { name: 'A middle path (RCP4.5)' }).checked).toBe(true);
    const card = within(mapArea).getByRole('region', { name: 'County map' });
    const maps = within(card).getAllByRole('group', { name: /^Map of / });
    expect(maps).toHaveLength(1);
    expect(maps[0].getAttribute('aria-label')).toContain('on a middle path');
    expect(within(maps[0]).getAllByRole('button')).toHaveLength(26);
  });

  it('has a Compare banner under the maps that only links to the Compare page', () => {
    renderHome();
    const section = screen.getByRole('region', { name: 'Compare' });
    expect(within(section).getByRole('link', { name: 'Compare' }).getAttribute('href')).toBe('/compare');
    expect(within(section).queryByRole('button')).toBeNull();
  });

  it('links to all 26 county dashboards', () => {
    renderHome();
    const list = screen.getByRole('region', { name: 'All 26 counties' });
    const links = within(list).getAllByRole('link');
    expect(links).toHaveLength(26);
    expect(within(list).getByRole('link', { name: /Cork/ }).getAttribute('href')).toBe('/county/cork');
    expect(within(list).getByRole('button', { name: 'Most warming' }).getAttribute('aria-pressed')).toBe('true');
  });
});
