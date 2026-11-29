// The column left of a county line chart (design/County.dc.html): today's yearly figure, then one for each
// ticked scenario in the chosen period, with its change.
//   series - from buildSeries(), already filtered to the ticked scenarios
//   period - e.g. '2071-2100'
import { SCENARIO_COLORS, SCENARIO_PLAIN_NAMES } from '../styles/scenarioColors';

export default function SeriesFigures({ series, period }) {
  if (!series) return <div />;

  const rain = series.variable === 'precipitation';
  // "values" and "change" start with the baseline, then have one entry per future period
  const index = series.periods.indexOf(period) + 1;
  const show = (value) => (rain ? Math.round(Number(value)).toLocaleString('en-IE') : `${Number(value).toFixed(1)}°`);
  const showChange = (change) =>
    `${Number(change) < 0 ? '−' : '+'}${Math.abs(Number(change)).toFixed(1)}${rain ? '%' : ' °C'}`;

  const scenarios = Object.entries(series.scenarios);
  const today = scenarios[0]?.[1].values[0];
  const rows = [
    { key: 'today', name: 'Today', value: today === undefined ? '–' : show(today) },
    ...scenarios.map(([key, scenario]) => {
      const missing = index === 0 || scenario.values[index] === null;
      return {
        key,
        name: SCENARIO_PLAIN_NAMES[key],
        value: missing ? '–' : show(scenario.values[index]),
        change: missing ? null : showChange(scenario.change[index]),
      };
    }),
  ];

  return (
    <div className="county-figures">
      <p className="county-figures__label">
        By {period.replace('-', '–')}
        {rain ? ', mm a year' : ''}
      </p>
      <dl>
        {rows.map((row) => (
          <div
            key={row.key}
            className={`county-figures__row county-figures__row--${row.key}`}
            style={{ '--c': SCENARIO_COLORS[row.key] }}
          >
            <dt>
              <span className="county-figures__dot" aria-hidden="true" />
              {row.name}
            </dt>
            <dd>
              {row.value}
              {row.change && <small>{row.change}</small>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
