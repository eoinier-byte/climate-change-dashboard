// The home page explorer (design/Home.dc.html): the three futures to pick from, the period toggle, one map with
// the counties that warm most and least beside it, the county panel, and the ranked list of all 26 counties.
//
// Every figure comes from GET /map/: the annual temperature baseline once and each scenario for the chosen
// period, plus annual rainfall (baseline and chosen scenario) for the county panel.
// The scenario and period live in the URL (useHomeMapView), so a link opens the same view.
//
// Props: the previewed and pinned county live in Home, because the "Popular" buttons above set them too.
//   hover   - the previewed county slug, or null
//   pinned  - the pinned county slug, or null while the suggested one is shown
//   onHover, onPin
import { useId, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useHomeMapView, { BASELINE_PERIOD, HOME_PERIODS } from '../hooks/useHomeMapView';
import useMapData from '../hooks/useMapData';
import { COUNTIES } from '../data/counties';
import { countyPath } from '../routes';
import { SCENARIO_COLORS, SCENARIO_LABELS } from '../styles/scenarioColors';
import CountyRanking from './CountyRanking';
import ErrorMessage from './ErrorMessage';
import Icon from './Icon';
import MapTile from './MapTile';
import ShareImage from './ShareImage';
import { valuesBySlug } from './homeMapData';
import { sharedRange } from './mapColours';
import { legendRange, WARM_GRADIENT } from './warmRamp';
import '../styles/home-maps.css';

const SUGGESTED_COUNTY = 'cork';

const FUTURES = [
  {
    value: 'rcp26',
    name: 'The world cuts emissions',
    lower: 'if the world cuts emissions',
    blurb: 'strong action',
    tip: 'Emissions peak soon and fall fast to near zero. The most hopeful future, close to the Paris Agreement goal of keeping warming well below 2 °C.',
  },
  {
    value: 'rcp45',
    name: 'A middle path',
    lower: 'on a middle path',
    blurb: 'some action',
    tip: 'Emissions keep rising until around 2040, then slowly fall. Roughly where today’s climate policies would take us.',
  },
  {
    value: 'rcp85',
    name: 'Nothing is done',
    lower: 'if nothing is done',
    blurb: 'emissions keep rising',
    tip: 'Emissions keep rising through the whole century with no climate policy. The high end of what scientists consider possible.',
  },
];

const RCP_NOTE =
  'RCP: Representative Concentration Pathway, the greenhouse-gas scenarios used by the IPCC. The number is the extra heating, in watts per square metre, by 2100.';

// "2071-2100" -> "2071–2100"
const periodText = (period) => period.replace('-', '–');

// 1.552, 1 -> "+1.6", with a proper minus sign for a fall; "–" when there is no value
const signed = (value, decimals, unit = '') =>
  Number.isFinite(value) ? `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(decimals)}${unit}` : '–';
const fixed = (value) => (Number.isFinite(value) ? value.toFixed(1) : '–');

// { slug: degrees warmer than the baseline } for the counties that have both values
function warmingFrom(before, answer) {
  return Object.fromEntries(
    Object.entries(valuesBySlug(answer.data))
      .filter(([slug]) => before[slug] !== undefined)
      .map(([slug, value]) => [slug, value - before[slug]]),
  );
}

export default function HomeMaps({ hover, pinned, onHover, onPin }) {
  const view = useHomeMapView();
  const radioName = useId();
  const tipId = useId();
  const [searchParams] = useSearchParams();
  // The map card with its title, legend and credit: what "Share image" saves as a PNG (CCD-392)
  const pictureRef = useRef(null);

  const baseline = useMapData('temperature', 'baseline', BASELINE_PERIOD);
  // Both periods are asked for at once, so the period toggle is instant: [mid-century, end of century]
  const [mid, end] = HOME_PERIODS;
  const answers = {
    rcp26: [useMapData('temperature', 'rcp26', mid.period), useMapData('temperature', 'rcp26', end.period)],
    rcp45: [useMapData('temperature', 'rcp45', mid.period), useMapData('temperature', 'rcp45', end.period)],
    rcp85: [useMapData('temperature', 'rcp85', mid.period), useMapData('temperature', 'rcp85', end.period)],
  };
  // Each scenario's answer for the period shown
  const shown = view.period === mid.period ? 0 : 1;
  const temperature = { rcp26: answers.rcp26[shown], rcp45: answers.rcp45[shown], rcp85: answers.rcp85[shown] };
  const rainBaseline = useMapData('precipitation', 'baseline', BASELINE_PERIOD);
  const rain = useMapData('precipitation', view.scenario, view.period);

  // The coolest and warmest maps of all set the colour scale, whatever is shown, so a warmer choice looks warmer
  const range = sharedRange([baseline.data, answers.rcp85[1].data]);
  const scale = legendRange(range);

  const before = valuesBySlug(baseline.data);
  const current = FUTURES.find((future) => future.value === view.scenario);
  const code = SCENARIO_LABELS[view.scenario];
  const per = periodText(view.period);

  const values = valuesBySlug(temperature[view.scenario].data);
  const warming = warmingFrom(before, temperature[view.scenario]);
  const ranked = COUNTIES.filter((county) => warming[county.slug] !== undefined).sort(
    (a, b) => warming[b.slug] - warming[a.slug],
  );
  const spread = ranked.length ? warming[ranked[0].slug] - warming[ranked[ranked.length - 1].slug] : null;

  const focus = hover ?? pinned ?? SUGGESTED_COUNTY;
  const county = COUNTIES.find((entry) => entry.slug === focus);
  const rank = ranked.indexOf(county) + 1;
  const rainNow = valuesBySlug(rain.data)[focus];
  const rainThen = valuesBySlug(rainBaseline.data)[focus];
  const rainChange = rainThen ? (rainNow / rainThen - 1) * 100 : NaN;
  const rainError = rain.error ?? rainBaseline.error;
  const retryRain = () => [rain, rainBaseline].forEach((answer) => answer.error && answer.retry());
  let badge = 'Suggested';
  if (pinned) badge = 'Pinned';
  if (hover) badge = 'Preview';

  const compareSearch = new URLSearchParams(searchParams);
  compareSearch.set('compare', '1');

  const miniList = (id, title, arrow, counties) => (
    <div className={`explore__list explore__list--${id}`}>
      <h3 className="explore__label">
        <Icon name={arrow} size={14} strokeWidth={2} /> {title}
      </h3>
      <ol>
        {counties.map((entry) => (
          <li key={entry.slug}>
            <Link
              to={countyPath(entry.slug)}
              className={entry.slug === focus ? 'is-focus' : undefined}
              onMouseEnter={() => onHover(entry.slug)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(entry.slug)}
              onBlur={() => onHover(null)}
            >
              <span className="explore__rank">{ranked.indexOf(entry) + 1}</span>
              <span>{entry.name}</span>
              <span className="explore__value">{signed(warming[entry.slug], 2, '°')}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div className="home-maps" style={{ '--c': SCENARIO_COLORS[view.scenario] }}>
      <section id="futures" className="futures" aria-labelledby="futures-title">
        <div className="futures__head">
          <h2 id="futures-title">
            Ireland&apos;s average warming by <span>{per}</span>. Pick a future to explore it.
          </h2>
          <div className="futures__tools">
            <div className="futures__periods" role="group" aria-label="Period">
              {HOME_PERIODS.map((entry) => (
                <button
                  key={entry.period}
                  type="button"
                  aria-pressed={entry.period === view.period}
                  onClick={() => view.setPeriod(entry.period)}
                >
                  {entry.name}
                </button>
              ))}
            </div>
            <Link className="futures__compare" to={{ search: `?${compareSearch}` }} replace>
              <Icon name="compare" size={16} />
              Compare in detail
            </Link>
          </div>
        </div>

        <div className="futures__cards" role="radiogroup" aria-label="Scenario">
          {FUTURES.map(({ value, name, blurb }) => {
            const steps = Object.values(warmingFrom(before, temperature[value]));
            const average = steps.reduce((sum, step) => sum + step, 0) / steps.length;
            return (
              <label key={value} className="future" style={{ '--c': SCENARIO_COLORS[value] }}>
                <input
                  type="radio"
                  name={radioName}
                  aria-label={`${name} (${SCENARIO_LABELS[value]})`}
                  checked={value === view.scenario}
                  onChange={() => view.setScenario(value)}
                />
                <span className="future__title">
                  <span className="future__box" aria-hidden="true">
                    <Icon name="check" size={12} strokeWidth={3.5} />
                  </span>
                  {name}
                </span>
                <span className="future__code">
                  {SCENARIO_LABELS[value]} · {blurb}
                </span>
                <span className="future__average">{signed(average, 1, ' °C')}</span>
                {steps.length > 0 && (
                  <span className="future__range">
                    from {signed(Math.min(...steps), 1, '°')} to {signed(Math.max(...steps), 1, '°')} across counties
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </section>

      <section className="explore" aria-labelledby="map-title">
        <div className="explore__lists">
          {miniList('most', 'Warms most', 'arrowUp', ranked.slice(0, 5))}
          {miniList('least', 'Warms least', 'arrowDown', ranked.slice(-5).reverse())}
          {spread !== null && (
            <p className="explore__note">
              Counties differ by only <span>{spread.toFixed(2)} °C</span>. Which future the world picks matters far more
              than where you live.
            </p>
          )}
        </div>

        <div>
          <div ref={pictureRef} className="explore__card" role="region" aria-label="County map">
            <div className="explore__map-head">
              <h2 id="map-title">
                <span className="explore__dot" aria-hidden="true" />
                {current.name} · average yearly temperature, {per}
              </h2>
              <span className="rcp" tabIndex={0} aria-describedby={tipId}>
                {code} <Icon name="about" size={11} strokeWidth={2.2} />
                <span id={tipId} className="rcp__tip" role="tooltip" data-share-exclude>
                  <strong>
                    {code} · {current.name}
                  </strong>
                  {current.tip}
                  <small>{RCP_NOTE}</small>
                </span>
              </span>
            </div>

            <div className="explore__stage">
              <MapTile
                label={`Map of average yearly temperature by county, ${current.lower}, ${per}`}
                answers={[temperature[view.scenario], baseline]}
                range={scale ?? range}
                hover={hover}
                pinned={pinned ?? SUGGESTED_COUNTY}
                onHover={onHover}
                onPin={onPin}
              />
              {hover && values[hover] !== undefined && (
                <p className="explore__tip" aria-hidden="true" data-share-exclude>
                  <strong>{county.name}</strong>
                  <span>
                    {fixed(values[hover])} °C <em>{signed(warming[hover], 1)}</em>
                  </span>
                </p>
              )}
            </div>

            {scale && (
              <div className="explore__legend">
                <span>{fixed(scale[0])} °C</span>
                <span className="explore__gradient" style={{ background: WARM_GRADIENT }} aria-hidden="true" />
                <span>{fixed(scale[1])} °C</span>
              </div>
            )}
            <p className="explore__credit">
              County boundaries &copy; Tailte &Eacute;ireann, CC BY 4.0. Source: TRANSLATE.
            </p>
          </div>
          <div className="share-actions">
            <ShareImage targetRef={pictureRef} filename={`county-map-${view.scenario}-${view.period}`} />
          </div>
        </div>

        <aside className="county-panel" aria-live="polite" aria-label="County details">
          <p className="county-panel__badge">{badge}</p>
          <h2 className="county-panel__name">{county.name}</h2>
          <p className="county-panel__temp">
            {fixed(values[focus])}
            <span> °C</span>
          </p>
          <p className="county-panel__base">
            average a year, up from <span>{fixed(before[focus])} °C</span> in {periodText(BASELINE_PERIOD)}
          </p>
          <dl className="county-panel__stats">
            <div>
              <dt>
                <Icon name="temperature" />
                Warming
              </dt>
              <dd className="county-panel__warming">{signed(warming[focus], 1, ' °C')}</dd>
            </div>
            <div>
              <dt>
                <Icon name="rainfall" />
                Rainfall
              </dt>
              <dd>{rainNow === undefined ? '–' : `${Math.round(rainNow).toLocaleString('en-IE')} mm`}</dd>
            </div>
            <div>
              <dt>
                <Icon name="drop" />
                Rain change
              </dt>
              <dd>{signed(rainChange, 1, '%')}</dd>
            </div>
            <div>
              <dt>
                <Icon name="rank" />
                Warming rank
              </dt>
              <dd>{rank > 0 ? `${rank} of ${ranked.length}` : '–'}</dd>
            </div>
          </dl>
          {rainError && <ErrorMessage error={rainError} onRetry={retryRain} />}
          <h3 className="explore__label">In the other futures</h3>
          <ul className="county-panel__others">
            {FUTURES.filter((future) => future.value !== view.scenario).map(({ value, name }) => {
              const other = valuesBySlug(temperature[value].data)[focus];
              return (
                <li key={value} style={{ '--c': SCENARIO_COLORS[value] }}>
                  <span>
                    <span className="explore__dot" aria-hidden="true" />
                    {name}
                  </span>
                  <span className="county-panel__other-value">
                    {fixed(other)} °C <em>{signed(other - before[focus], 1)}</em>
                  </span>
                </li>
              );
            })}
          </ul>
          <Link className="btn county-panel__open" to={countyPath(county.slug)}>
            Open {county.name} dashboard <Icon name="arrow" size={16} strokeWidth={2} />
          </Link>
          <p className="county-panel__hint">Hover to preview · Click to pin</p>
        </aside>
      </section>

      <CountyRanking warming={warming} caption={`Warming by ${per}, ${current.lower}.`} />
    </div>
  );
}
