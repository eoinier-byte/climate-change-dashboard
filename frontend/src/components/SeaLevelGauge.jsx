// The "By 2100" ruler beside the county sea-level chart (design/County.dc.html): 0 to 80 cm with a knee-height
// mark, and the rise for each ticked scenario. Takes the same "data" and "selected" as SeaLevelChart.
import { ALL_SCENARIOS, SCENARIO_COLORS, SCENARIO_LABELS, SCENARIO_PLAIN_NAMES } from '../styles/scenarioColors';
import { hasSeaLevelData } from './seaLevelChartData';

const YEAR = 2100;
const KNEE_CM = 50;

export default function SeaLevelGauge({ data, selected = ALL_SCENARIOS }) {
  if (!hasSeaLevelData(data)) return null;
  const index = data.years.indexOf(YEAR);
  // Highest first, so the shorter fills are drawn on top of the taller ones
  const rises = ALL_SCENARIOS.filter((scenario) => selected.includes(scenario) && data.series[scenario])
    .map((scenario) => ({ scenario, cm: Number(data.series[scenario].values[index] ?? NaN) }))
    .filter(({ cm }) => Number.isFinite(cm))
    .sort((a, b) => b.cm - a.cm);
  if (rises.length === 0) return null;

  // 0 to 80 cm, stretched in steps of 20 if a county ever rises further
  const top = Math.max(80, Math.ceil(rises[0].cm / 20) * 20);
  const y = (cm) => 250 - (Math.max(0, cm) / top) * 240;
  const ticks = Array.from({ length: top / 20 + 1 }, (_, step) => step * 20);

  return (
    <div className="sea-gauge" role="group" aria-label={`Sea-level rise by ${YEAR}`}>
      <p className="sea-gauge__label">By {YEAR}</p>
      <div className="sea-gauge__body">
        <svg width="82" height="260" viewBox="0 0 82 260" aria-hidden="true">
          <rect x="24" y="10" width="22" height="240" rx="11" className="sea-gauge__tube" />
          {rises.map(({ scenario, cm }, place) => (
            <rect
              key={scenario}
              x="24"
              y={y(cm)}
              width="22"
              height={250 - y(cm)}
              rx="11"
              fill={SCENARIO_COLORS[scenario]}
              opacity={rises.length === 1 ? 0.95 : 0.35 + (0.6 * place) / (rises.length - 1)}
            />
          ))}
          {ticks.map((cm) => (
            <g key={cm}>
              <line x1="48" x2="56" y1={y(cm)} y2={y(cm)} className="sea-gauge__tick" />
              <text x="59" y={y(cm) + 3}>
                {cm}
              </text>
            </g>
          ))}
          <line x1="8" x2="62" y1={y(KNEE_CM)} y2={y(KNEE_CM)} className="sea-gauge__knee" />
        </svg>
        <div className="sea-gauge__figures">
          <ul>
            {rises.map(({ scenario, cm }) => (
              <li key={scenario} style={{ '--c': SCENARIO_COLORS[scenario] }}>
                <strong>+{Math.round(cm)} cm</strong>
                <span>
                  {SCENARIO_PLAIN_NAMES[scenario]} ({SCENARIO_LABELS[scenario]})
                </span>
              </li>
            ))}
          </ul>
          <p>
            <span aria-hidden="true" />
            about knee height, {KNEE_CM} cm
          </p>
        </div>
      </div>
    </div>
  );
}
