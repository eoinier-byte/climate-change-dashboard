import CompareSection from '../components/CompareSection';
import CountySearch from '../components/CountySearch';
import HomeMaps from '../components/HomeMaps';
import '../styles/home.css';

// Home page. The maps (CCD-379) are drawn inside #map-root, with their scenario and period controls (CCD-383)
// and the ranked list of all 26 counties under them.
export default function Home() {
  return (
    <main className="home">
      <section className="hero" aria-labelledby="home-title">
        <h1 id="home-title">Three futures for Ireland&apos;s climate</h1>
        <p className="hero__intro">
          How much warmer and wetter each of the 26 counties could get, depending on what the world does next.
          Projections from climate models, not forecasts.
        </p>
        <CountySearch />
      </section>

      <section id="map-root" className="map-area" aria-label="Maps of the 26 counties">
        <HomeMaps />
      </section>

      {/* Compare opens in a window over the page (CompareSection.jsx) */}
      <CompareSection prefix="cmp_" />
    </main>
  );
}
