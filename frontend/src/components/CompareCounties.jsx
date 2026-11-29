// The Compare page (design/Home.dc.html, "Compare counties"): two county pickers with a swap button, one summary
// sentence, a table of whole-year figures, and each county's warming in each future. All at the end of the century.
// The figures come from GET /projections/?county= for each of the two counties. The warming rank needs all 26
// counties, so it comes from GET /map/, as on the home page.
import { useId } from 'react';
import { Link } from 'react-router-dom';
import { COUNTIES } from '../data/counties';
import { FUTURES, RCP_NOTE } from '../data/futures';
import { useProjectionRows } from '../hooks/useCompareData';
import useExplorerView from '../hooks/useExplorerView';
import useMapData from '../hooks/useMapData';
import { countyPath } from '../routes';
import { SCENARIO_COLORS, SCENARIO_LABELS } from '../styles/scenarioColors';
import ErrorMessage from './ErrorMessage';
import Icon from './Icon';
import Loading from './Loading';
import { valuesBySlug } from './homeMapData';
import '../styles/home-maps.css'; // the scenario buttons and the RCP explanation
import '../styles/compare-counties.css';

const BASELINE_PERIOD = '1976-2005';
const END_PERIOD = '2071-2100';

const nameOf = (slug) => COUNTIES.find((county) => county.slug === slug)?.name ?? slug.charAt(0).toUpperCase() + slug.slice(1);

// 2.714, 2 -> "+2.71", with a proper minus sign for a fall; "–" when there is no value
const signed = (value, places, unit) => {
  if (!Number.isFinite(value)) return '–';
  const rounded = Number(value.toFixed(places));
  return `${rounded < 0 ? '−' : '+'}${Math.abs(rounded).toFixed(places)}${unit}`;
};
const degrees = (value) => (Number.isFinite(value) ? `${value.toFixed(1)} °C` : '–');
const millimetres = (value) => (Number.isFinite(value) ? `${Math.round(value).toLocaleString('en-IE')} mm` : '–');

// One county's whole-year figures for one scenario at the end of the century; NaN where the API has no row
function figures(rows, scenario) {
  const find = (variable) =>
    rows.find((row) => row.variable === variable && row.season === 'annual' && row.scenario === scenario && row.period === END_PERIOD);
  const temperature = find('temperature');
  const rain = find('precipitation');
  return {
    temperature: Number(temperature?.value ?? NaN),
    warming: Number(temperature?.value ?? NaN) - Number(temperature?.baseline_value ?? NaN),
    rain: Number(rain?.value ?? NaN),
    rainChange: (Number(rain?.value ?? NaN) / Number(rain?.baseline_value ?? NaN) - 1) * 100,
  };
}

// The county slugs from the most to the least warming, ranked the same way as the home page
function ranking(baseline, future) {
  const before = valuesBySlug(baseline);
  const after = valuesBySlug(future);
  return COUNTIES.map(({ slug }) => slug)
    .filter((slug) => before[slug] !== undefined && after[slug] !== undefined)
    .sort((a, b) => after[b] - before[b] - (after[a] - before[a]));
}

function headline(nameA, nameB, gap, lower) {
  if (Math.abs(gap) < 0.005) return `${nameA} and ${nameB} warm by the same amount by the end of the century, ${lower}.`;
  return `${nameA} warms ${Math.abs(gap).toFixed(2)} °C ${gap > 0 ? 'more' : 'less'} than ${nameB} by the end of the century, ${lower}.`;
}

function rankGap(a, b) {
  if (!a || !b) return '–';
  return a === b ? 'same' : `${Math.abs(a - b)} ${a < b ? 'higher' : 'lower'}`;
}

function Picker({ letter, value, onChange }) {
  const id = useId();
  return (
    <div className={`compare-pick compare-pick--${letter.toLowerCase()}`}>
      <label htmlFor={id}>
        <span aria-hidden="true">{letter}</span> County {letter}
      </label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {!COUNTIES.some((county) => county.slug === value) && <option value={value}>{nameOf(value)}</option>}
        {COUNTIES.map((county) => (
          <option key={county.slug} value={county.slug}>
            {county.name}
          </option>
        ))}
      </select>
      <Icon name="chevron" />
    </div>
  );
}

function Comparison({ view, first, second }) {
  const baseline = useMapData('temperature', 'baseline', BASELINE_PERIOD);
  const future = useMapData('temperature', view.scenario, END_PERIOD);

  if (first.loading || second.loading) return <Loading message="Loading projections…" />;
  const failed = [first, second].find((answer) => answer.error);
  if (failed) return <ErrorMessage error={failed.error} onRetry={failed.retry} />;

  const a = figures(first.rows, view.scenario);
  const b = figures(second.rows, view.scenario);
  if (!Number.isFinite(a.warming) || !Number.isFinite(b.warming)) {
    return <p role="status">There are no projections to compare for this choice.</p>;
  }

  const nameA = nameOf(view.county);
  const nameB = nameOf(view.county2);
  const ranked = ranking(baseline.data, future.data);
  const rankA = ranked.indexOf(view.county) + 1;
  const rankB = ranked.indexOf(view.county2) + 1;
  const rankError = [baseline, future].find((answer) => answer.error)?.error;
  const retryRank = () => [baseline, future].forEach((answer) => answer.error && answer.retry());
  const current = FUTURES.find((entry) => entry.value === view.scenario);

  const table = [
    ['temperature', 'Temperature', degrees(a.temperature), degrees(b.temperature), signed(a.temperature - b.temperature, 2, ' °C')],
    ['arrowUp', 'Warming', signed(a.warming, 2, ' °C'), signed(b.warming, 2, ' °C'), signed(a.warming - b.warming, 2, ' °C')],
    ['rainfall', 'Rainfall', millimetres(a.rain), millimetres(b.rain), signed(a.rain - b.rain, 0, ' mm')],
    ['drop', 'Rain change', signed(a.rainChange, 1, '%'), signed(b.rainChange, 1, '%'), signed(a.rainChange - b.rainChange, 1, ' pts')],
    ['rank', 'Warming rank', rankA ? `${rankA} of ${ranked.length}` : '–', rankB ? `${rankB} of ${ranked.length}` : '–', rankGap(rankA, rankB)],
  ];

  const futures = FUTURES.map((entry) => ({
    ...entry,
    a: figures(first.rows, entry.value).warming,
    b: figures(second.rows, entry.value).warming,
  }));
  // Every bar is on one scale, the longest being the most warming of the six
  const most = Math.max(0.1, ...futures.flatMap((entry) => [entry.a, entry.b]).filter(Number.isFinite));

  return (
    <>
      <p className="compare-card__headline">{headline(nameA, nameB, a.warming - b.warming, current.lower)}</p>

      <table className="compare-grid" style={{ '--compare-scenario': SCENARIO_COLORS[view.scenario] }}>
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">{nameA}</th>
            <th scope="col">{nameB}</th>
            <th scope="col">A − B</th>
          </tr>
        </thead>
        <tbody>
          {table.map(([icon, label, valueA, valueB, difference]) => (
            <tr key={label} className={label === 'Warming' ? 'compare-grid__warming' : undefined}>
              <th scope="row">
                <Icon name={icon} /> {label}
              </th>
              <td>{valueA}</td>
              <td>{valueB}</td>
              <td>{difference}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rankError && <ErrorMessage error={rankError} onRetry={retryRank} />}

      <h2 className="compare-card__label">Warming in each future</h2>
      {futures.map((entry) => (
        <div
          key={entry.value}
          className={`compare-future${entry.value === view.scenario ? ' is-current' : ''}`}
          role="group"
          aria-label={SCENARIO_LABELS[entry.value]}
          style={{ '--c': SCENARIO_COLORS[entry.value] }}
        >
          <span className="compare-future__name">
            <span className="compare-card__dot" aria-hidden="true" />
            <span className="rcp" tabIndex={0} aria-describedby={`tip-${entry.value}`}>
              {SCENARIO_LABELS[entry.value]} <Icon name="about" size={11} strokeWidth={2.2} />
              <span id={`tip-${entry.value}`} className="rcp__tip" role="tooltip">
                <strong>
                  {SCENARIO_LABELS[entry.value]} · {entry.name}
                </strong>
                {entry.tip}
                <small>{RCP_NOTE}</small>
              </span>
            </span>
          </span>
          <ul>
            {[
              ['a', nameA, entry.a],
              ['b', nameB, entry.b],
            ].map(([side, name, value]) => (
              <li key={side}>
                <span className="compare-future__sr">{name}: </span>
                <span className="compare-future__track" aria-hidden="true">
                  <span
                    className={`compare-future__bar compare-future__bar--${side}`}
                    style={{ width: `${Number.isFinite(value) ? Math.max(0, (value / most) * 100) : 0}%` }}
                  />
                </span>
                <span>{signed(value, 2, '°')}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <div className="compare-card__foot">
        <span>Projections, not forecasts. Seasonal detail lives on each county’s dashboard.</span>
        <Link className="btn btn--secondary" to={countyPath(view.county)}>
          Open {nameA}
        </Link>
        <Link className="btn" to={countyPath(view.county2)}>
          Open {nameB} <Icon name="arrow" size={16} strokeWidth={2} />
        </Link>
      </div>
    </>
  );
}

export default function CompareCounties() {
  const view = useExplorerView();
  const first = useProjectionRows(view.county);
  const second = useProjectionRows(view.county2);

  return (
    <div className="compare-card">
      <header className="compare-card__head">
        <span className="compare-card__icon">
          <Icon name="compare" size={22} />
        </span>
        <div>
          <h1>Compare counties</h1>
          <p>Average yearly figures, 2071–2100 vs 1976–2005</p>
        </div>
        <div className="futures__periods" role="group" aria-label="Scenario">
          {FUTURES.map(({ value }) => (
            <button key={value} type="button" aria-pressed={value === view.scenario} onClick={() => view.setScenario(value)}>
              <span className="compare-card__dot" style={{ '--c': SCENARIO_COLORS[value] }} aria-hidden="true" />
              {SCENARIO_LABELS[value]}
            </button>
          ))}
        </div>
      </header>

      <div className="compare-card__body">
        <div className="compare-picks">
          <Picker letter="A" value={view.county} onChange={view.setCounty} />
          <button type="button" className="compare-picks__swap" aria-label="Swap counties" onClick={view.swap}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M7 7h12l-3-3M17 17H5l3 3" />
            </svg>
          </button>
          <Picker letter="B" value={view.county2} onChange={view.setSecondCounty} />
        </div>

        <Comparison view={view} first={first} second={second} />
      </div>
    </div>
  );
}
