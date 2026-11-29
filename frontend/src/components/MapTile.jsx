// The home page map: the 26 counties as SVG shapes coloured by their value. Hovering or focusing a county
// previews it, clicking it (or Enter / Space) pins it; the county panel beside the map shows its figures.
//
// Props:
//   "label"    - the map's accessible name
//   "answers"  - the useMapData answers the map depends on, the one it colours by first (for Loading and errors)
//   "range"    - [min, max] of the colour scale, or null to use the first answer's own
//   "hover"    - the previewed county slug, or null
//   "pinned"   - the pinned county slug
//   "onHover"  - called with a slug, or null when the pointer or focus leaves
//   "onPin"    - called with the slug that was clicked
import ErrorMessage from './ErrorMessage';
import Loading from './Loading';
import { COUNTY_SHAPES, COUNTY_VIEW_BOX } from './countyShapes';
import { formatDegrees, valuesBySlug } from './homeMapData';
import { NO_DATA_COLOUR } from './mapColours';
import { warmColour } from './warmRamp';

export default function MapTile({ label, answers, range, hover, pinned, onHover, onPin }) {
  const { data } = answers[0];
  const loading = answers.some((answer) => answer.loading);
  const error = answers.find((answer) => answer.error)?.error ?? null;
  const retry = () => answers.forEach((answer) => answer.error && answer.retry());
  const values = valuesBySlug(data);
  const min = range ? range[0] : Number(data?.min);
  const max = range ? range[1] : Number(data?.max);

  const labelFor = ({ name, slug }) => {
    if (!data) return name;
    return values[slug] === undefined ? `${name}: no value` : `${name}: ${formatDegrees(values[slug])}`;
  };

  return (
    <div className="map-tile" onMouseLeave={() => onHover(null)}>
      <svg viewBox={COUNTY_VIEW_BOX} className="map-tile__svg" role="group" aria-label={label}>
        {COUNTY_SHAPES.map((county) => {
          const { slug } = county;
          const state = slug === hover ? ' is-hover' : slug === pinned ? ' is-pinned' : '';
          return (
            <path
              key={slug}
              d={county.d}
              className={`map-tile__county${state}`}
              style={{ fill: values[slug] === undefined ? NO_DATA_COLOUR : warmColour(values[slug], min, max) }}
              role="button"
              tabIndex={0}
              aria-pressed={slug === pinned}
              aria-label={labelFor(county)}
              onMouseEnter={() => onHover(slug)}
              onClick={() => onPin(slug)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                onPin(slug);
              }}
              onFocus={() => onHover(slug)}
              onBlur={() => onHover(null)}
            />
          );
        })}
      </svg>

      {/* Loading and errors sit on top of the outlines, so the map never jumps */}
      {(loading || error) && (
        <div className="map-tile__status">
          {error ? <ErrorMessage error={error} onRetry={retry} /> : <Loading message="Loading map data…" />}
        </div>
      )}
    </div>
  );
}
