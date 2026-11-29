// The site's logo mark, "Isotherms": three wavy lines in blue, amber and coral on a rounded square. The
// shapes are the brand mark in the design files; the colours come from theme.css.
// Decoration only, so screen readers skip it. Props: size in pixels.
const LINES = [
  [11.5, 'var(--color-primary)'],
  [16.5, 'var(--color-rcp45)'],
  [21.5, 'var(--color-rcp85)'],
];

export default function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ flex: 'none' }} aria-hidden="true">
      <rect x="0.5" y="0.5" width="31" height="31" rx="9" style={{ fill: 'var(--color-surface)', stroke: 'var(--color-border-strong)' }} />
      {LINES.map(([y, colour]) => (
        <path
          key={y}
          d={`M6 ${y}c3.2-2.6 6.4 2.6 9.6 0s6.4-2.6 10.4 0`}
          style={{ stroke: colour }}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
