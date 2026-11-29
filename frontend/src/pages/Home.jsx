import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import CompareSection from '../components/CompareSection';
import CountySearch from '../components/CountySearch';
import HomeMaps from '../components/HomeMaps';
import Icon from '../components/Icon';
import { COUNTIES } from '../data/counties';
import { ROUTES, countyPath } from '../routes';
import '../styles/home.css';

const POPULAR = ['cork', 'dublin', 'galway', 'kerry', 'limerick'].map((slug) =>
  COUNTIES.find((county) => county.slug === slug),
);

// Home page (design/Home.dc.html): the hero with the county search, then the explorer inside #map-root
// (HomeMaps.jsx) and the Compare banner.
export default function Home() {
  const [hover, setHover] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Old shared links (/?compare=1&cmp_county=kerry) open the Compare page with the same choices
  if ([...searchParams.keys()].some((key) => key === 'compare' || key.startsWith('cmp_'))) {
    const choices = new URLSearchParams(
      [...searchParams].filter(([key]) => key.startsWith('cmp_')).map(([key, value]) => [key.slice(4), value]),
    );
    return <Navigate to={{ pathname: ROUTES.compare, search: choices.toString() }} replace />;
  }

  function pin(slug) {
    setPinned(slug);
    setHover(null);
  }

  return (
    <main className="home">
      <section className="hero" aria-labelledby="home-title">
        <p className="hero__badge">26 counties · 3 futures · 1976 → 2100</p>
        <h1 id="home-title">
          Three{' '}
          <span className="hero__underlined">
            futures
            <svg viewBox="0 0 220 24" fill="none" preserveAspectRatio="none" aria-hidden="true">
              {[6, 12, 18].map((y) => (
                <path
                  key={y}
                  d={`M4 ${y}c18-6 36 6 54 0s36-6 54 0 36 6 54 0 36-6 50 0`}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              ))}
            </svg>
          </span>{' '}
          for Ireland&apos;s climate
        </h1>
        <p className="hero__intro">
          How much warmer and wetter each of the 26 counties could get, depending on what the world does next.
          Projections from climate models, not forecasts.
        </p>
        <CountySearch />
        <div className="hero__popular" role="group" aria-label="Popular counties">
          <span>Popular</span>
          {POPULAR.map(({ slug, name }) => (
            <button
              key={slug}
              type="button"
              onMouseEnter={() => setHover(slug)}
              onMouseLeave={() => setHover(null)}
              onClick={() => navigate(countyPath(slug))}
            >
              {name}
            </button>
          ))}
        </div>
        <a className="hero__cue" href="#futures">
          Explore the three futures <Icon name="chevron" />
        </a>
      </section>

      <section id="map-root" className="map-area" aria-label="Maps of the 26 counties">
        <HomeMaps hover={hover} pinned={pinned} onHover={setHover} onPin={pin} />
      </section>

      <CompareSection />
    </main>
  );
}
