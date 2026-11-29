// Tests for the Compare page's choices in the URL.
import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import useExplorerView, { DEFAULT_SCENARIO } from './useExplorerView';

function renderView(address = '/compare') {
  const wrapper = ({ children }) => <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>;
  return renderHook(() => ({ ...useExplorerView(), address: useLocation().search }), { wrapper });
}

describe('useExplorerView', () => {
  it('starts with Cork and Dublin', () => {
    const { result } = renderView();
    expect(result.current).toMatchObject({ county: 'cork', county2: 'dublin', scenario: DEFAULT_SCENARIO });
  });

  it('reads every choice from the address', () => {
    const { result } = renderView('/compare?county=donegal&county2=kerry&rcp=45');
    expect(result.current).toMatchObject({ county: 'donegal', county2: 'kerry', scenario: 'rcp45' });
  });

  it('uses the default for a scenario that is not valid', () => {
    expect(renderView('/compare?rcp=99').result.current.scenario).toBe(DEFAULT_SCENARIO);
  });

  it('never compares a county with itself', () => {
    const { result } = renderView('/compare?county=cork&county2=cork');
    expect(result.current.county2).not.toBe(result.current.county);
  });

  it('writes a changed choice to the address and leaves the defaults out', () => {
    const { result } = renderView();
    act(() => result.current.setScenario('rcp45'));
    expect(result.current.address).toBe('?rcp=45');
    act(() => result.current.setScenario('rcp85'));
    expect(result.current.address).toBe('');
  });

  it('swaps the counties with the swap button, or when one is chosen as the other', () => {
    const { result } = renderView('/compare?county=cork&county2=kerry');
    act(() => result.current.swap());
    expect(result.current).toMatchObject({ county: 'kerry', county2: 'cork' });
    act(() => result.current.setCounty('cork'));
    expect(result.current).toMatchObject({ county: 'cork', county2: 'kerry' });
  });
});
