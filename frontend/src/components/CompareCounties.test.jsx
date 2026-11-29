// Tests for the Compare page: the summary sentence, the table, the bars and the swap button. The API is a fake:
// Cork answers with its mock rows, and Kerry with a copy that is 0.4 °C warmer in every future.
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CompareCounties from './CompareCounties';
import { COUNTIES } from '../data/counties';
import { mockCorkRows } from '../mocks/countyRows';
import * as api from '../services/api';
import { currentLocation, renderWithRouter } from '../test/renderWithRouter';

vi.mock('../services/api');

const kerryRows = mockCorkRows.map((row) =>
  row.variable === 'temperature' && row.scenario !== 'baseline' ? { ...row, value: (Number(row.value) + 0.4).toFixed(3) } : row,
);

// Cork warms most, then Kerry, then everyone else
const mapAnswer = ({ scenario }) => ({
  results: COUNTIES.map((county) => ({
    county,
    value: scenario === 'baseline' ? '9' : ({ cork: '12', kerry: '11.5' }[county.slug] ?? '10'),
  })),
});

const open = () => renderWithRouter(<CompareCounties />, { url: '/compare?county2=kerry' });
// Found by the exact row heading, so "Warming" does not also match "Warming rank"
const cells = (label) =>
  within(screen.getByRole('rowheader', { name: label }).closest('tr'))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);

describe('CompareCounties', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getProjections.mockImplementation(async ({ county }) => (county === 'kerry' ? kerryRows : mockCorkRows));
    api.getMap.mockImplementation(async (choices) => mapAnswer(choices));
  });

  it('sums up the difference and fills the table', async () => {
    open();
    await screen.findByText('Cork warms 0.40 °C less than Kerry by the end of the century, if nothing is done.');
    await screen.findByText('1 of 26');

    expect(cells('Temperature')).toEqual(['12.5 °C', '12.9 °C', '−0.40 °C']);
    expect(cells('Warming')).toEqual(['+2.71 °C', '+3.11 °C', '−0.40 °C']);
    expect(cells('Rainfall')).toEqual(['1,478 mm', '1,478 mm', '+0 mm']);
    expect(cells('Rain change')).toEqual(['+8.0%', '+8.0%', '+0.0 pts']);
    expect(cells('Warming rank')).toEqual(['1 of 26', '2 of 26', '1 higher']);
  });

  it('shows both counties in each future', async () => {
    open();
    const group = await screen.findByRole('group', { name: 'RCP2.6' });
    expect(within(group).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Cork: +0.73°', 'Kerry: +1.13°']);
  });

  it('swaps the counties', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Swap counties' }));
    // county2 was already in the address, so it keeps its place and county is added after it
    expect(currentLocation()).toBe('/compare?county2=cork&county=kerry');
    await screen.findByText(/^Kerry warms 0\.40 °C more than Cork/);
  });

  it('says so when the projections cannot be loaded', async () => {
    api.getProjections.mockRejectedValue(new Error('boom'));
    open();
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
