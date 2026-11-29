// The seasons beside a county line chart (design/County.dc.html): a horizontal bar for each ticked scenario,
// then one line that sums them up. Rainfall bars grow left for drier and right for wetter.
//   rows       - from seasonalRows(), for the ticked scenarios
//   countyName - e.g. "Cork"
import { SCENARIO_COLORS, SCENARIO_LABELS } from '../styles/scenarioColors';
import { buildSeasonBars, seasonSummary } from './seasonBarsData';

export default function SeasonBars({ rows, countyName }) {
  if (!rows || rows.length === 0) {
    return <p>No seasonal data is available for this selection.</p>;
  }

  const { period, variable, baseline_period: baselinePeriod } = rows[0];
  const rain = variable === 'precipitation';
  const summary = seasonSummary(rows);

  return (
    <div
      className="season-bars"
      role="group"
      aria-label={`Change in ${variable} by season in ${countyName}, ${period} (${rain ? '%' : '°C'})`}
    >
      <p className="season-bars__head">
        <span>
          {rain ? 'Change' : 'Warming'} by season, {period.replace('-', '–')}
        </span>
        <small>{rain ? 'drier ← → wetter' : `vs ${baselinePeriod.replace('-', '–')}`}</small>
      </p>
      {buildSeasonBars(rows).map(({ season, name, months, bars }) => (
        <div key={season} className="season-bars__row">
          <span className="season-bars__name">
            {name} <small aria-hidden="true">{months}</small>
          </span>
          <ul aria-label={name}>
            {bars.map((bar) => (
              <li key={bar.scenario} data-scenario={bar.scenario} style={{ '--c': SCENARIO_COLORS[bar.scenario] }}>
                <span className="season-bars__sr">{SCENARIO_LABELS[bar.scenario]}: </span>
                {rain ? (
                  <span className="season-bars__split" aria-hidden="true">
                    <span>{bar.change < 0 && <i style={{ width: `${bar.width}%` }} />}</span>
                    <span>{bar.change > 0 && <i style={{ width: `${bar.width}%` }} />}</span>
                  </span>
                ) : (
                  <span className="season-bars__track" aria-hidden="true">
                    <i style={{ width: `${bar.change > 0 ? bar.width : 0}%` }} />
                  </span>
                )}
                <span className="season-bars__value">{bar.text}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {summary && <p className="season-bars__summary">{summary}</p>}
    </div>
  );
}
