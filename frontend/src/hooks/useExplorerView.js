// The choices on the Compare page, kept in the URL so a shared link opens the same comparison.
//   county   County A, as its slug.                    Default: cork
//   county2  County B.                                 Default: dublin
//   rcp      the scenario, as 26, 45 or 85.            Default: 85
// e.g. /compare?county=donegal&county2=kerry&rcp=45. A choice that matches its default is left out.
// The two counties are never the same: comparing a county with itself would only ever show no difference.
import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ALL_SCENARIOS } from '../styles/scenarioColors';

export const DEFAULT_COUNTY = 'cork';
export const DEFAULT_SECOND_COUNTY = 'dublin';
export const DEFAULT_SCENARIO = 'rcp85';

const slugOf = (text, fallback) => (text ?? '').trim().toLowerCase() || fallback;

export default function useExplorerView() {
  const [searchParams, setSearchParams] = useSearchParams();

  const county = slugOf(searchParams.get('county'), DEFAULT_COUNTY);
  let county2 = slugOf(searchParams.get('county2'), DEFAULT_SECOND_COUNTY);
  if (county2 === county) county2 = county === DEFAULT_SECOND_COUNTY ? DEFAULT_COUNTY : DEFAULT_SECOND_COUNTY;
  const wanted = `rcp${searchParams.get('rcp')?.trim()}`;
  const scenario = ALL_SCENARIOS.includes(wanted) ? wanted : DEFAULT_SCENARIO;

  // Writes choices into the URL, each as [value, default] (left out when it is the default). It starts from the
  // URL as it is now, so other choices are kept, and replace: true changes the current history entry, so Back
  // leaves the page rather than stepping through every choice.
  const update = useCallback(
    (changes) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(changes).forEach(([name, [value, defaultValue]]) => {
            if (value === defaultValue) next.delete(name);
            else next.set(name, value);
          });
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const writeCounties = (first, second) => update({ county: [first, DEFAULT_COUNTY], county2: [second, DEFAULT_SECOND_COUNTY] });

  return {
    county,
    county2,
    scenario,
    // Choosing the county that is the other one swaps them, so the two stay different
    setCounty: (slug) => writeCounties(slug, slug === county2 ? county : county2),
    setSecondCounty: (slug) => writeCounties(slug === county ? county2 : county, slug),
    swap: () => writeCounties(county2, county),
    setScenario: (value) => update({ rcp: [value.replace('rcp', ''), DEFAULT_SCENARIO.replace('rcp', '')] }),
  };
}
