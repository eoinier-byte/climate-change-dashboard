// The choices on the home page: which one scenario the map shows, and for which period. They live in the URL,
// so a shared link opens the same view:
//   rcp   26, 45 or 85.                                      Default: 45
//   year  a year in the period; up to 2060 is mid-century.   Default: end of century
//         e.g. /?rcp=85&year=2050 (the links in Ask Boreas answers use this shape)
// A setting that matches its default, or is not valid, falls back to the default.
import { useSearchParams } from 'react-router-dom';
import { ALL_SCENARIOS } from '../styles/scenarioColors';

export const BASELINE_PERIOD = '1976-2005';
// year is what the URL gets when the period is picked; null means the default, which is left out
export const HOME_PERIODS = [
  { period: '2021-2050', name: 'Mid-century', year: '2050' },
  { period: '2071-2100', name: 'End of century', year: null },
];
const DEFAULT_HOME_SCENARIO = 'rcp45';
const LAST_MID_YEAR = 2060;

export default function useHomeMapView() {
  const [searchParams, setSearchParams] = useSearchParams();

  const asked = `rcp${searchParams.get('rcp')}`;
  const scenario = ALL_SCENARIOS.includes(asked) ? asked : DEFAULT_HOME_SCENARIO;
  const year = Number(searchParams.get('year'));
  const period = HOME_PERIODS[year > 0 && year <= LAST_MID_YEAR ? 0 : 1].period;

  // Writes one setting into the URL (null removes it), keeping the others
  function updateParam(name, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null) next.delete(name);
        else next.set(name, value);
        return next;
      },
      { replace: true },
    );
  }

  return {
    scenario,
    period,
    setScenario: (value) => updateParam('rcp', value === DEFAULT_HOME_SCENARIO ? null : value.slice(3)),
    setPeriod: (value) => updateParam('year', HOME_PERIODS.find((entry) => entry.period === value).year),
  };
}
