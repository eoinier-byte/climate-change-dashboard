// County dashboard page, e.g. /county/cork (CCD-148, CCD-149).
// Loads the county (CCD-142) and its projection rows (CCD-143) from the API,
// then shows today's climate and the temperature and rainfall sections,
// each with the scenario figures, an annual line chart and the seasons as bars (CCD-157).
// The "Switch county" search box switches every chart to another county (CCD-159, CCD-166).
// The "Show scenarios" tick boxes show or hide scenarios on every chart (CCD-158, CCD-165),
// and the period choice sets which period the seasonal charts show. Both are kept in the URL
// (e.g. /county/cork?rcp=26,85&period=2021-2050) so a shared link opens the same view (CCD-406).
//
// Page layout, top to bottom (CCD-180). Blocks still to be built have a reserved CountySlot,
// so they can be added without moving anything else:
//   1. Header            - county outline, name, today's climate, and the AI summary (CCD-285)
//   2. Controls          - scenario and period choices, which stay on screen while scrolling
//   3. Climate twin      - the European city with the closest climate today (CCD-373)
//   4. Charts            - temperature, rainfall, sea level
//   5. "What this means for you" - everyday impacts (CCD-375), see components/ImpactsBlock.jsx
//   6. Warming stripes   - temperature stripes for the ticked scenarios (CCD-391)
//   7. Actions           - copy link (share) and Download PDF (CCD-408)
// The sea-level section (CCD-407) is only shown for coastal counties.
import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import '../styles/county.css';
import CountySelect from '../components/CountySelect';
import CountySlot from '../components/CountySlot';
import DownloadReport from '../components/DownloadReport';
import ErrorStage from '../components/ErrorStage';
import FavouriteButton from '../components/FavouriteButton';
import AiCommentary from '../components/AiCommentary';
import AskBoreas from '../components/AskBoreas';
import ClimateAnalogue from '../components/ClimateAnalogue';
import ImpactsBlock from '../components/ImpactsBlock';
import Loading from '../components/Loading';
import ProjectionChart from '../components/ProjectionChart';
import PeriodFilter from '../components/PeriodFilter';
import ScenarioFilter from '../components/ScenarioFilter';
import SeaLevelChart from '../components/SeaLevelChart';
import SeaLevelGauge from '../components/SeaLevelGauge';
import SeasonBars from '../components/SeasonBars';
import SeriesFigures from '../components/SeriesFigures';
import SectionIcon from '../components/SectionIcon';
import ShareLink from '../components/ShareLink';
import ShareableStripes from '../components/ShareableStripes';
import { buildSeries, filterScenarios, seasonalRows } from '../components/countyChartData';
import { COUNTY_SHAPES, COUNTY_VIEW_BOX } from '../components/countyShapes';
import useCountyView, { PERIODS } from '../hooks/useCountyView';
import { getCounty, getProjections, getSeaLevel } from '../services/api';
import { ROUTES } from '../routes';

// Formats a number string from the API for people to read,
// e.g. "1368.817" with 0 decimals -> "1,369"
function formatNumber(value, decimals) {
  return Number(value).toLocaleString('en-IE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export default function CountyDashboard() {
  // The county slug from the URL, e.g. "cork" from /county/cork
  const { slug } = useParams();

  // What the API sent back, saved together with the slug it was for.
  // { slug, county, rows, seaLevel } when it worked, or { slug, error } when it failed.
  const [result, setResult] = useState(null);
  // Goes up by one each time "Try again" is pressed, which makes the effect below run again
  const [attempt, setAttempt] = useState(0);

  // The scenarios and period chosen, read from the URL (?rcp=...&period=...).
  // Defaults when the URL has none: all three scenarios, 2071-2100. See hooks/useCountyView.js
  const { scenarios: selectedScenarios, period, setScenarios, setPeriod } = useCountyView();

  useEffect(() => {
    // If the user moves to another county before this one has loaded,
    // "ignore" stops the old answer from overwriting the new page.
    let ignore = false;

    // Ask for the county, its projections and its sea level at the same time.
    // If only the sea level fails, ".catch(() => null)" turns it into null,
    // so the rest of the page still shows and the sea-level chart shows a message.
    Promise.all([getCounty(slug), getProjections({ county: slug }), getSeaLevel(slug).catch(() => null)])
      .then(([county, rows, seaLevel]) => {
        if (!ignore) setResult({ slug, county, rows, seaLevel });
      })
      .catch((error) => {
        if (!ignore) setResult({ slug, error });
      });

    // React runs this "clean up" function when the slug changes or the page closes
    return () => {
      ignore = true;
    };
  }, [slug, attempt]);

  // A link with a #section on the end (e.g. from the chat, CCD-387: /county/cork#rainfall-heading)
  // should open the page at that section. The browser cannot do it by itself here, because the
  // sections only appear once the data has loaded, so scroll there when it has.
  const { hash } = useLocation();
  const loaded = Boolean(result && result.slug === slug && !result.error);
  useEffect(() => {
    if (!loaded || !hash) return;
    // "?." after scrollIntoView: the test browser does not have it
    document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: 'start' });
  }, [loaded, hash]);

  // The toolbar with CountySelect is always the FIRST thing inside <main> in every state below (loading,
  // error, loaded). Because it stays in the same place, React keeps the same search box on screen while
  // a new county loads, instead of removing it and downloading the county list again.

  // Still loading: nothing back yet, or the answer is for a different county
  if (!result || result.slug !== slug) {
    return (
      <main className="county-page">
        {/* The two "false" places stand for the star and share buttons, so the search box keeps its place */}
        <div className="county-page__toolbar">
          {false}
          {false}
          <CountySelect currentSlug={slug} />
        </div>
        <h1>County dashboard</h1>
        <Loading message="Loading county data…" />
      </main>
    );
  }

  // Something went wrong: a 404 means the county does not exist
  if (result.error) {
    const notFound = result.error.message.includes('404');
    // Clearing the old answer shows Loading while it asks again
    const retry = () => {
      setResult(null);
      setAttempt((count) => count + 1);
    };
    return (
      <main className="county-page">
        {/* Let people pick a real county straight away */}
        <div className="county-page__toolbar">
          {false}
          {false}
          <CountySelect currentSlug={slug} />
        </div>
        {notFound ? (
          <>
            <h1>County not found</h1>
            <p role="alert">We don&apos;t have a county called &quot;{slug}&quot;.</p>
            <Link to={ROUTES.home}>Back to the map</Link>
          </>
        ) : (
          <ErrorStage
            eyebrow="Something went wrong"
            title="Something went wrong"
            quote="The north wind has gone chasing Orithyia across the sky. Give him a moment, then try again."
            message={<p role="alert">We could not load the data for this county. Please try again later.</p>}
            onRetry={retry}
          />
        )}
      </main>
    );
  }

  const { county, rows, seaLevel } = result;
  const summary = county.summary;

  // Only the rows for the ticked scenarios (the baseline row is always kept,
  // because the line charts start from it)
  const shownRows = rows.filter((row) => row.scenario === 'baseline' || selectedScenarios.includes(row.scenario));

  // Turn the API rows into what each chart needs
  const temperatureSeries = buildSeries(rows, county.name, 'temperature');
  const temperature = filterScenarios(temperatureSeries, selectedScenarios);
  const precipitation = filterScenarios(buildSeries(rows, county.name, 'precipitation'), selectedScenarios);
  const seasonalTemperature = seasonalRows(shownRows, 'temperature', period);
  const seasonalPrecipitation = seasonalRows(shownRows, 'precipitation', period);

  return (
    <main className="county-page">
      <div className="county-page__toolbar">
        <FavouriteButton slug={slug} />
        <a className="icon-button" href="#share" aria-label="Share or export">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V3M7 8l5-5 5 5" />
            <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
          </svg>
        </a>
        <CountySelect currentSlug={slug} />
      </div>
      {/* 1. Header. On wide screens: county outline, then title and today's numbers, then the AI summary (county.css) */}
      <div className="county-page__head">
        <svg
          className="county-page__map"
          viewBox={COUNTY_VIEW_BOX}
          role="img"
          aria-label={`Map of Ireland with County ${county.name} highlighted`}
        >
          {COUNTY_SHAPES.map((shape) => (
            <path key={shape.slug} d={shape.d} className={shape.slug === slug ? 'is-current' : undefined} />
          ))}
        </svg>
        <div className="county-page__title">
          {county.has_coastline && <p className="county-page__tag">Coastal</p>}
          <h1>{county.name}</h1>
          <p className="county-page__intro">
            How the climate of County {county.name} could change under three futures, compared with its{' '}
            {summary.period} average.
          </p>

          {/* Today's climate: the baseline (1976-2005) annual values */}
          <section className="county-page__today" aria-labelledby="today-heading">
            <h2 id="today-heading">Today's climate ({summary.period} average)</h2>
            <div className="county-page__stats">
              {summary.temperature && (
                <div className="stat-card">
                  <p className="stat-card__label">Today · temp</p>
                  <p className="stat-card__value">
                    {formatNumber(summary.temperature.value, 1)} {summary.temperature.unit}
                  </p>
                </div>
              )}
              {summary.precipitation && (
                <div className="stat-card">
                  <p className="stat-card__label">Today · rain</p>
                  <p className="stat-card__value">
                    {formatNumber(summary.precipitation.value, 0)} {summary.precipitation.unit}
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* AI-generated summary (CCD-285). It loads its own text and follows the ticked scenarios; it hides itself
            when no summary is available. */}
        <AiCommentary slug={slug} countyName={county.name} selected={selectedScenarios} />
      </div>

      {/* 2. One set of controls for everything below. Changing them updates the URL. */}
      <div className="county-page__controls">
        <ScenarioFilter selected={selectedScenarios} onChange={setScenarios} short />
        <PeriodFilter periods={PERIODS} selected={period} onChange={setPeriod} short />
        <ShareLink />
      </div>

      <AskBoreas
        title={`Ask Boreas about ${county.name}`}
        text={`The north wind has seen this ${county.has_coastline ? 'coast' : 'county'} for a long time. Ask in your own words.`}
        questions={[
          county.has_coastline ? `Will ${county.name} flood more often?` : `Will ${county.name} get fewer frosty days?`,
          `How will summers feel in ${county.name}?`,
          `Is ${county.name} getting wetter?`,
        ]}
      />

      {/* 3. Climate twin (CCD-373). It loads its own data and follows the same scenario and period
          controls as the charts. */}
      <CountySlot name="analogue" title="Climate twin" icon="globe" story="CCD-373">
        <p className="county-page__sub">Which European city has, today, the climate {county.name} is heading for.</p>
        <ClimateAnalogue slug={slug} countyName={county.name} selected={selectedScenarios} period={period} />
      </CountySlot>

      <section className="county-section" aria-labelledby="temperature-heading">
        <h2 id="temperature-heading">
          <SectionIcon name="temperature" />
          Temperature
        </h2>
        <p className="county-page__sub">Average yearly temperature, and how much each season warms.</p>
        <div className="county-page__charts">
          <SeriesFigures series={temperature} period={period} />
          <ProjectionChart data={temperature} />
          <SeasonBars rows={seasonalTemperature} countyName={county.name} />
        </div>
      </section>

      <section className="county-section" aria-labelledby="rainfall-heading">
        <h2 id="rainfall-heading">
          <SectionIcon name="rainfall" />
          Rainfall
        </h2>
        <p className="county-page__sub">Total rain in a year, and how each season gets wetter or drier.</p>
        <div className="county-page__charts">
          <SeriesFigures series={precipitation} period={period} />
          <ProjectionChart data={precipitation} />
          <SeasonBars rows={seasonalPrecipitation} countyName={county.name} />
        </div>
      </section>

      {county.has_coastline && (
        <section className="county-section" aria-labelledby="sea-level-heading">
          <h2 id="sea-level-heading">
            <SectionIcon name="seaLevel" />
            Sea level
          </h2>
          {seaLevel?.baseline_period && (
            <p className="county-page__sub">
              Rise along {county.name}&apos;s coast compared with the {seaLevel.baseline_period.replace('-', '–')} average. Met Office UKCP18.
            </p>
          )}
          <div className="county-page__sea">
            <SeaLevelChart data={seaLevel} selected={selectedScenarios} />
            <div>
              <SeaLevelGauge data={seaLevel} selected={selectedScenarios} />
              <p>
                <Link to={`${ROUTES.seaLevel}?county=${slug}`}>See flood maps for {county.name}</Link>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 5. Everyday impacts (CCD-375). It loads its own data and follows the same scenario and
          period controls as the charts. */}
      <CountySlot name="impacts" title="What this means for you" icon="home" story="CCD-375">
        <ImpactsBlock slug={slug} scenarios={selectedScenarios} period={period} baselinePeriod={summary.period} />
      </CountySlot>

      {/* 6. Warming stripes (CCD-391), with a "Share image" button that saves them as a PNG (CCD-392).
          They get the series with every scenario, so their colours stay the same when one is unticked. */}
      <CountySlot name="stripes" title="Warming stripes" icon="stripes" story="CCD-374">
        {temperatureSeries && <ShareableStripes series={temperatureSeries} selected={selectedScenarios} slug={slug} />}
      </CountySlot>

      {/* 7. Share: the link to this view, and the PDF report */}
      <section id="share" className="county-page__actions" aria-labelledby="actions-heading">
        <div className="county-page__share-text">
          <h2 id="actions-heading">Share this view</h2>
          <p>The link keeps the scenarios and period you picked.</p>
        </div>
        <ShareLink bar />
        {/* Download PDF (CCD-408): the report for this county, in the scenario chosen next to the button */}
        <DownloadReport slug={slug} scenarios={selectedScenarios} />
      </section>
    </main>
  );
}