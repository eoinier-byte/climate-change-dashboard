// Tests for the "Switch county" search box (CCD-159, CCD-166).
// Uses the shared test helpers (CCD-417): renderWithRouter and mockApiSuccess.
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useParams } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CountySelect from './CountySelect';
import * as api from '../services/api';
import { ROUTES, countyPath } from '../routes';
import { mockApiError, mockApiSuccess } from '../test/mockApi';
import { currentLocation, renderWithRouter } from '../test/renderWithRouter';

// Replace every API function with a fake, so the tests never need the backend
vi.mock('../services/api');

// A stand-in county page that shows the dropdown, the way the real page does
function FakeCountyPage() {
  const { slug } = useParams();
  return <CountySelect currentSlug={slug} />;
}

function renderAt(slug, search = '') {
  renderWithRouter(<FakeCountyPage />, { url: countyPath(slug) + search, path: ROUTES.county });
}

describe('CountySelect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // The county list from the shared mock: Cork, Kerry, Kildare
    mockApiSuccess(api);
  });

  const searchBox = () => screen.findByRole('combobox', { name: 'Switch county' });

  it('offers every county from the API', async () => {
    renderAt('cork');
    const box = await searchBox();

    const names = Array.from(document.querySelectorAll('datalist option'), (option) => option.value);
    expect(names).toEqual(['Cork', 'Kerry', 'Kildare']);
    expect(box.value).toBe('');
  });

  it('opens the typed county page on Enter', async () => {
    const user = userEvent.setup();
    renderAt('cork');

    await user.type(await searchBox(), 'kerry{Enter}');

    expect(currentLocation()).toBe('/county/kerry');
  });

  it('opens a county picked from the list straight away', async () => {
    renderAt('cork');

    fireEvent.change(await searchBox(), { target: { value: 'Kerry' } });

    expect(currentLocation()).toBe('/county/kerry');
  });

  it('keeps the chosen scenarios and period when switching county (CCD-406)', async () => {
    const user = userEvent.setup();
    renderAt('cork', '?rcp=85&period=2021-2050');

    await user.type(await searchBox(), 'Kerry{Enter}');

    expect(currentLocation()).toBe('/county/kerry?rcp=85&period=2021-2050');
  });

  it('says so, and stays on the page, for a name that is not in the list', async () => {
    const user = userEvent.setup();
    renderAt('cork');

    await user.type(await searchBox(), 'Atlantis{Enter}');

    expect(screen.getByRole('alert').textContent).toBe('Choose a county from the list.');
    expect(currentLocation()).toBe('/county/cork');
  });

  it('jumps to the box when "/" is pressed', async () => {
    const user = userEvent.setup();
    renderAt('cork');
    const box = await searchBox();

    await user.keyboard('/');

    expect(document.activeElement).toBe(box);
    expect(box.value).toBe('');
  });

  it('stays hidden if the county list cannot load', async () => {
    mockApiError(api, 'getCounties', 500);
    renderAt('cork');

    // Wait for the failed request to finish, then check there is no dropdown
    await vi.waitFor(() => expect(api.getCounties).toHaveBeenCalled());
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});