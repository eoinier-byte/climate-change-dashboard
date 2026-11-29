// "All 26 counties" on the home page: every county ranked by how much it warms, with a bar and the value
// (design/Home.dc.html). It asks the API for nothing: HomeMaps passes in the values it already has.
//
// Props:
//   warming - { slug: degrees warmer than the 1976-2005 baseline }, empty until the map values arrive
//   caption - which period and scenario the values are for
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { COUNTIES } from '../data/counties';
import { countyPath } from '../routes';
import Icon from './Icon';
import { WARM_GRADIENT } from './warmRamp';

// 1.552 -> "+1.55°" (with a proper minus sign for a fall)
const formatWarming = (value) => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(2)}°`;

export default function CountyRanking({ warming, caption }) {
  const [sort, setSort] = useState('warming');

  const known = Object.values(warming);
  const min = Math.min(...known);
  const max = Math.max(...known);
  // The bars run from the least to the most warming county; the least still shows a short bar
  const width = (value) => (max > min ? 8 + (92 * (value - min)) / (max - min) : 100);

  // COUNTIES is already A to Z, and a sort keeps that order for ties and for counties with no value
  const rows =
    sort === 'warming'
      ? [...COUNTIES].sort((a, b) => (warming[b.slug] ?? -Infinity) - (warming[a.slug] ?? -Infinity) || 0)
      : COUNTIES;

  return (
    <section className="ranking" aria-labelledby="list-title">
      <div className="ranking__head">
        <div>
          <h2 id="list-title">
            <Icon name="rank" size={30} /> All 26 counties
          </h2>
          <p>{caption} Bars run from the least to the most warming county.</p>
        </div>
        <div className="ranking__sort" role="group" aria-label="Sort">
          <button type="button" aria-pressed={sort === 'warming'} onClick={() => setSort('warming')}>
            Most warming
          </button>
          <button type="button" aria-pressed={sort === 'az'} onClick={() => setSort('az')}>
            A–Z
          </button>
        </div>
      </div>
      <ol className="ranking__rows">
        {rows.map((county, index) => {
          const value = warming[county.slug];
          return (
            <li key={county.slug}>
              <Link to={countyPath(county.slug)}>
                <span className="ranking__number">{index + 1}</span>
                <span>{county.name}</span>
                <span className="ranking__track" aria-hidden="true">
                  {/* The gradient is as wide as the whole track, and the bar shows it as far as its value */}
                  {value !== undefined && (
                    <span
                      style={{
                        width: `${width(value)}%`,
                        backgroundImage: WARM_GRADIENT,
                        backgroundSize: `${10000 / width(value)}% 100%`,
                      }}
                    />
                  )}
                </span>
                <span className="ranking__value">{value === undefined ? '–' : formatWarming(value)}</span>
                <Icon name="arrow" size={16} strokeWidth={2} className="ranking__arrow" />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
