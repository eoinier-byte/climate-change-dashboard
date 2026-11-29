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
  // County page section headings and impact tiles (design/County.dc.html)
  globe: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18'],
  seaLevel: [
    'M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2.5-1.5 4.5-1.5S19 15 21 15',
    'M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2.5-1.5 4.5-1.5S19 19 21 19',
    'M12 3v8M9 8l3 3 3-3',
  ],
  home: ['M3 11 12 4l9 7', 'M5 10v10h14V10', 'M10 20v-5h4v5'],
  sun: [
    'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
    'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
  frost: ['M12 2v20M4 7l16 10M20 7 4 17', 'm9 4 3 2 3-2M9 20l3-2 3 2'],
  grow: ['M12 21v-9', 'M12 12c0-4 3-7 8-7 0 4-3 7-8 7z', 'M12 14c0-3-2.5-5.5-7-5.5 0 3 2.5 5.5 7 5.5z'],
  heating: [
    'M3 11 12 4l9 7',
    'M5 10v10h14V10',
    'M12 18c-1.7 0-2.5-1.2-2.5-2.4 0-1.6 1.5-2.4 2.5-4.1 1 1.7 2.5 2.5 2.5 4.1 0 1.2-.8 2.4-2.5 2.4z',
  ],
  stripes: ['M5 4v16M9.5 4v16M14 4v16M18.5 4v16'],
  // Footer links (design/Kit.dc.html "layers" and "boreas")
  layers: ['m12 3 9 5-9 5-9-5z', 'm3 13 9 5 9-5'],
  boreas: ['M3 8h10.5A2.5 2.5 0 1 0 11 5.5', 'M3 12h15a3 3 0 1 1-3 3', 'M3 16h7'],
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
