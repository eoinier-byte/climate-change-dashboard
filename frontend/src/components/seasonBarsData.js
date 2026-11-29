// Turns the seasonal rows of the projections API into the bars beside each county line chart.
import { FUTURES } from '../data/futures';

export const SEASONS = [
  ['winter', 'Winter', 'DJF'],
  ['spring', 'Spring', 'MAM'],
  ['summer', 'Summer', 'JJA'],
  ['autumn', 'Autumn', 'SON'],
];

const signed = (value, places, unit) => {
  const rounded = Number(value.toFixed(places));
  return `${rounded < 0 ? '−' : '+'}${Math.abs(rounded).toFixed(places)}${unit}`;
};

const hasChange = (row) => row.change !== null && row.change !== undefined;

// "rows" come from seasonalRows(): one variable and period, for the ticked scenarios only.
// A bar's width is its share of the biggest change shown. A season with no figure has no bar.
export function buildSeasonBars(rows) {
  const rain = rows[0]?.variable === 'precipitation';
  const known = rows.filter(hasChange);
  const most = Math.max(rain ? 1 : 0.1, ...known.map((row) => Math.abs(Number(row.change))));

  return SEASONS.map(([season, name, months]) => ({
    season,
    name,
    months,
    bars: known
      .filter((row) => row.season === season)
      .sort((a, b) => a.scenario.localeCompare(b.scenario))
      .map((row) => {
        const change = Number(row.change);
        return {
          scenario: row.scenario,
          change,
          width: (Math.abs(change) / most) * 100,
          text: signed(change, rain ? 0 : 1, rain ? '%' : '°'),
        };
      }),
  }));
}

// The one line under the bars, about the highest scenario shown.
export function seasonSummary(rows) {
  const scenario = rows.map((row) => row.scenario).sort().at(-1);
  const future = FUTURES.find((entry) => entry.value === scenario);
  if (!future) return '';
  const changes = Object.fromEntries(
    rows.filter((row) => row.scenario === scenario && hasChange(row)).map((row) => [row.season, Number(row.change)]),
  );

  if (rows[0].variable === 'precipitation') {
    const { winter, summer } = changes;
    if (winter === undefined || summer === undefined) return '';
    const word = (value) => (value >= 0 ? 'wetter' : 'drier');
    return `Winters get ${word(winter)} (${signed(winter, 0, '%')}) while summers get ${word(summer)} (${signed(summer, 0, '%')}), ${future.lower}.`;
  }

  const [top] = SEASONS.filter(([season]) => changes[season] !== undefined).sort((a, b) => changes[b[0]] - changes[a[0]]);
  return top ? `${top[1]}s warm the most: ${signed(changes[top[0]], 1, ' °C')} ${future.lower}.` : '';
}
