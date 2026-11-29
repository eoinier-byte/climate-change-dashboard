// Colours and rows for the warming stripes (CCD-391).
// All the number work lives here, so WarmingStripes.jsx only draws what it is given
// and this file is easy to test.
import { WARM_RAMP, warmColour } from './warmRamp';

// The colours of the home page maps (warmRamp.js): deep purple for the coolest value shown to pale yellow
// for the warmest. The scale runs over this county's own values, not the maps' scale for all counties.
export const STRIPE_RAMP = WARM_RAMP;

// The colour for one value, given the coolest (min) and warmest (max) value being shown.
export function stripeColor(value, min, max) {
  // If every value is the same there is no range, so use the middle colour
  return max === min ? warmColour(0.5, 0, 1) : warmColour(value, min, max);
}

// Dark or light text, whichever reads better on a block of this colour
export function stripeInk(color) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#0a1216' : '#ffffff';
}

// Turns a temperature series from buildSeries() into what WarmingStripes draws.
//   series   - the UNFILTERED series, so colours do not change when a scenario is ticked or unticked
//   selected - the scenarios ticked on the page, e.g. ['rcp26', 'rcp85']
// Returns null when there is no series. Otherwise:
//   { county, unit, source, periods: [...], range: { min, max, minText, maxText }, rows: [{ key, label, stripes }] }
// Each stripe is { period, text, color }. color is null when the API had no value for that period.
export function buildStripes(series, selected) {
  if (!series) return null;

  // Every period, oldest first: the baseline, then the future periods
  const periods = [series.baseline_period, ...series.periods];
  const unit = series.unit;

  const entries = Object.entries(series.scenarios);
  const allValues = entries
    .flatMap(([, scenario]) => scenario.values)
    .filter((value) => value !== null)
    .map(Number);
  if (allValues.length === 0) return null;

  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const show = (number) => `${number.toFixed(1)} ${unit}`;

  const rows = entries
    .filter(([key]) => selected.includes(key))
    .map(([key, scenario]) => ({
      key,
      label: scenario.label,
      stripes: periods.map((period, i) => {
        const value = scenario.values[i];
        if (value === null || value === undefined) return { period, text: 'no data', color: null };
        return { period, text: show(Number(value)), color: stripeColor(Number(value), min, max) };
      }),
    }));

  return {
    county: series.county,
    unit,
    source: series.source,
    periods,
    range: { min, max, minText: show(min), maxText: show(max) },
    rows,
  };
}

