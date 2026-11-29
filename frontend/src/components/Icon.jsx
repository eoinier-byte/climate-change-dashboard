// The icons of the design (design/Kit.dc.html and Home.dc.html): 24 grid, round caps, drawn in the text colour.
// Decoration only, so screen readers skip them: the words beside an icon must say what it means.
const PATHS = {
  map: ['M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z', 'M9 4v14M15 6v14'],
  compare: [
    'M5 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M16 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  ],
  flooding: [
    'M12 3s-4.5 5-4.5 8a4.5 4.5 0 0 0 9 0c0-3-4.5-8-4.5-8z',
    'M3 20c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2',
  ],
  about: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 11v5M12 7.5v.5'],
  account: ['M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6'],
  search: ['M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0', 'm16.5 16.5 4 4'],
  temperature: ['M14 14.5V5a2 2 0 1 0-4 0v9.5a4 4 0 1 0 4 0z', 'M12 17.5V11'],
  rainfall: ['M7 15a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 7.5 3.75 3.75 0 0 1 17.5 15', 'M8 18l-1 2M12 18l-1 2M16 18l-1 2'],
  drop: ['M12 3s-4.5 5-4.5 8a4.5 4.5 0 0 0 9 0c0-3-4.5-8-4.5-8z'],
  rank: ['M5 20V12M12 20V4M19 20v-6'],
  arrow: ['M5 12h14M13 6l6 6-6 6'],
  arrowUp: ['M12 19V5M6 11l6-6 6 6'],
  arrowDown: ['M12 5v14M6 13l6 6 6-6'],
  chevron: ['m6 9 6 6 6-6'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
};

export default function Icon({ name, size = 18, strokeWidth = 1.75, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none' }}
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
