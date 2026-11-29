// Tests for the home page's scenario and period choice, which live in the URL so a shared link opens the same view.
import { renderHook, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';
import useHomeMapView, { HOME_PERIODS } from './useHomeMapView';

// Renders the hook on a page opened at the given address. Gives back the hook's values and the address
// the page is at now, so tests can check both what the hook returns and what it wrote into the URL.
function renderView(address = '/') {
  const wrapper = ({ children }) => <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>;
  return renderHook(() => ({ ...useHomeMapView(), address: useLocation().search }), { wrapper });
}

describe('HOME_PERIODS', () => {
  it('lists mid-century (year written as 2050) and end of century (the default, no year written)', () => {
    expect(HOME_PERIODS.map(({ period, name, year }) => [period, name, year])).toEqual([
      ['2021-2050', 'Mid-century', '2050'],
      ['2071-2100', 'End of century', null],
    ]);
  });
});

describe('useHomeMapView', () => {
  it('starts on RCP4.5, end of century, with nothing in the address', () => {
    const { result } = renderView();
    expect(result.current.scenario).toBe('rcp45');
    expect(result.current.period).toBe('2071-2100');
  });

  it('opens on the scenario and period in the address', () => {
    const { result } = renderView('/?rcp=85&year=2050');
    expect(result.current.scenario).toBe('rcp85');
    expect(result.current.period).toBe('2021-2050');
  });

  it('falls back to RCP4.5 for an invalid or missing rcp value', () => {
    expect(renderView('/?rcp=99').result.current.scenario).toBe('rcp45');
    expect(renderView('/').result.current.scenario).toBe('rcp45');
  });

  it('treats a year up to 2060 as mid-century, and anything above (or missing) as end of century', () => {
    expect(renderView('/?year=1').result.current.period).toBe('2021-2050');
    expect(renderView('/?year=2060').result.current.period).toBe('2021-2050');
    expect(renderView('/?year=2061').result.current.period).toBe('2071-2100');
    expect(renderView('/').result.current.period).toBe('2071-2100');
  });

  it('writes a chosen scenario into the address, and drops it again for the default', () => {
    const { result } = renderView();

    act(() => result.current.setScenario('rcp85'));
    expect(result.current.scenario).toBe('rcp85');
    expect(result.current.address).toBe('?rcp=85');

    act(() => result.current.setScenario('rcp45'));
    expect(result.current.scenario).toBe('rcp45');
    expect(result.current.address).toBe(''); // RCP4.5 is the default, so it is left out
  });

  it('writes a chosen period into the address, keeping the scenario', () => {
    const { result } = renderView('/?rcp=26');

    act(() => result.current.setPeriod('2021-2050'));
    expect(result.current.period).toBe('2021-2050');
    expect(decodeURIComponent(result.current.address)).toBe('?rcp=26&year=2050');

    act(() => result.current.setPeriod('2071-2100'));
    expect(result.current.period).toBe('2071-2100');
    expect(decodeURIComponent(result.current.address)).toBe('?rcp=26'); // end of century is the default, no year written
  });
});