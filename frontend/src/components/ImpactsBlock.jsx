// The "What this means for you" block on the county page (CCD-375).
// It turns the projections into everyday impacts: hot days, frost days, the growing season
// and how much heating homes need, using the impacts endpoint (CCD-364):
//   GET /api/counties/{slug}/impacts/
//
// Props (all come from the county page):
//   slug           - the county, e.g. "cork"
//   scenarios      - the ticked scenarios, e.g. ['rcp26', 'rcp85']
//   period         - the chosen period, e.g. '2071-2100'
//   baselinePeriod - the "today" period the figures are compared with, e.g. '1976-2005'
//
// It loads its own data, so if the impacts endpoint fails, the rest of the county page still works.
import { useEffect, useState } from 'react';
import ErrorMessage from './ErrorMessage';
import Icon from './Icon';
import Loading from './Loading';
import { buildImpacts } from './impactsData';
import { getImpacts } from '../services/api';
import { SCENARIO_COLORS, SCENARIO_SHORT_NAMES } from '../styles/scenarioColors';
import '../styles/impacts.css';

export default function ImpactsBlock({ slug, scenarios, period, baselinePeriod }) {
  // What the API sent back, saved with the slug it was for:
  // { slug, rows } when it worked, or { slug, error } when it failed
  const [result, setResult] = useState(null);

  useEffect(() => {
    // "ignore" stops an old answer from overwriting a newer county (same idea as the county page)
    let ignore = false;

    getImpacts(slug)
      .then((rows) => {
        if (!ignore) setResult({ slug, rows });
      })
      .catch((error) => {
        if (!ignore) setResult({ slug, error });
      });

    return () => {
      ignore = true;
    };
  }, [slug]);

  // Still loading, or the answer is for a different county
  if (!result || result.slug !== slug) {
    return <Loading message="Loading everyday impacts…" />;
  }

  if (result.error) {
    return <ErrorMessage error={result.error} />;
  }

  // Only the cards for the chosen period and the ticked scenarios.
  // Changing the tick boxes or the period re-draws this without asking the server again.
  const cards = buildImpacts(result.rows, period, scenarios);

  if (cards.length === 0) {
    return <p>No everyday impact figures are available for this county and period yet.</p>;
  }

  return (
    <div className="impacts">
      {/* Says which period and baseline the numbers are for (the scenario is on every line) */}
      <p className="impacts__intro">
        Everyday measures by {period}, in each future you ticked, compared with the {baselinePeriod} average.
      </p>

      <div className="impacts__grid">
        {cards.map((card) => (
          <article key={card.code} className="impact-card" aria-labelledby={`impact-${card.code}`}>
            <div className="impact-card__top">
              <span className="impact-card__icon" style={{ color: card.tint }}>
                <Icon name={card.icon} size={22} />
              </span>
              <span className="impact-card__unit">{card.unit}</span>
            </div>
            <h3 id={`impact-${card.code}`} className="impact-card__title">
              {card.label}
            </h3>
            {/* The bars are for the eye; screen readers get the full sentences, with their units */}
            <ul className="impact-card__bars">
              <li className="impact-card__bar impact-card__bar--today">
                <span aria-hidden="true">
                  <i className="impact-card__dot" />
                  Today
                </span>
                <span className="impact-card__track" aria-hidden="true">
                  <i style={{ width: `${card.todayBar.width}%` }} />
                </span>
                <span className="impact-card__value" aria-hidden="true">
                  {card.todayBar.text}
                </span>
                <span className="impact-card__sr">
                  Today: <span>{card.today}</span>
                </span>
              </li>
              {card.projections.map((line) => (
                <li key={line.scenario} className="impact-card__bar" style={{ '--c': SCENARIO_COLORS[line.scenario] }}>
                  <span aria-hidden="true">
                    <i className="impact-card__dot" />
                    {SCENARIO_SHORT_NAMES[line.scenario]}
                  </span>
                  <span className="impact-card__track" aria-hidden="true">
                    <i style={{ width: `${line.bar.width}%` }} />
                  </span>
                  <span className="impact-card__value" aria-hidden="true">
                    {line.bar.text}
                  </span>
                  <span className="impact-card__sr">
                    <span>{line.scenarioLabel}:</span> <span>{line.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="impact-card__explain">{card.explain}</p>
          </article>
        ))}
      </div>

      <p className="impacts__source">
        County averages from Met Éireann TRANSLATE (CC BY 4.0). Individual years will vary.
      </p>
    </div>
  );
}