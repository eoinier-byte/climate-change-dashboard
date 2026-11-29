# Review notes: CCD-455 redesign (feature/redesign-theme @ 6318f80)

Hi Eoin, thanks for this, the dark theme and the new home hero already look great. I went through every page locally (mock data, 1440 px wide and phone width) next to the canvas mockups. Below is everything I noticed in one list, so you don't get it in pieces. Labels:

- **Bug**: something that looks broken or wrong
- **Mockup**: works fine, but differs from the canvas
- **Nit**: small polish, your call

Mockups: https://claude.ai/artifact/DFJd1PwyN2RyQ17ehs3J1W

## Whole site

- **Mockup**: the footer is still the old one on every page. The mockup has the logo, the sources text and two columns (Explore / About).
- **Mockup**: there is no Compare item in the navbar. On the mockup it sits between Map and Flooding and opens the Compare window.
- **Bug**: on a phone (375 px), the "Ask Boreas" pill covers the page text, e.g. the AI summary on the county page.
- **Mockup**: on a phone the navbar collapses into a "Menu" button. The mockup moves the links into a bottom tab bar (icon + label).

## Home

- **Bug (please check with the real API)**: in "All 26 counties" every value shows the same number (+1.47°), yet the bars have different lengths, and "Most warming" lists the counties A–Z. The equal numbers may just be the mock data, but bars and numbers should come from the same value.
- **Mockup**: the map uses an orange–red ramp. The mockup uses the purple → orange → pale yellow ramp (8.5–13 °C) that the warming stripes already use.
- **Mockup**: the Compare window still has the old dot charts. The mockup replaces them with: A / B county pickers with a swap button, one summary sentence, a table (temperature, warming, rainfall, rain change, rank) and "Warming in each future" bars. Fine to do as a follow-up if you wanted to keep this PR to styling.
- **Nit**: the "Share image" button under the map isn't on the mockup. OK to keep, maybe move it into the map card header.

## County page

- **Mockup**: section headings (Climate twin, Temperature, Rainfall, …) are missing their icon tiles and the thin full-width line above them.
- **Mockup**: Temperature and Rainfall: the mockup has three columns. Scenario figures on the left (Today + one row per ticked scenario), the line chart in the middle, and the seasons on the right as horizontal bars with a one-line summary. Here the seasons are vertical Chart.js bars and the left column is missing.
- **Mockup**: Sea level is missing the "By 2100" ruler on the right (0–80 cm, with the knee-height mark).
- **Mockup**: "What this means for you" is plain text. The mockup has 2×2 cards with an icon, then a "Today" bar and one bar per ticked scenario.

## Flooding

- **Bug**: on the flood map, the land is almost the same colour as the sea, so the county is hard to see. There is also a lot of empty map around the county, so it doesn't seem to zoom to the county.
- **Mockup**: the 15 coastal county pills wrap onto two lines. The mockup keeps them on one scrolling row.
- **Mockup**: the "Ask Boreas about the coast" strip above the map is missing.
- **Mockup**: in "How fast the sea rises", the 2050/2100 figures are in boxed cards on the left. The mockup has the chart on the left and the figures on the right, without boxes.

## About

- **Mockup**: section headings use a coloured left bar instead of the icon tiles. The table of contents is in a box, while the mockup has a plain numbered list with a highlight on the active item.
- **Mockup**: missing the "Three 30-year windows" timeline under "Projections, not forecasts", and the Ireland average (+0.7 / +1.4 / +2.7 °C) on each scenario card.

## Log in / Register

- **Mockup**: these pages show the full navbar and footer. The mockup has only the logo top-left with a soft glow, so the form fits on the first screen.
- **Mockup**: the password fields have no show/hide eye. Register and Reset have no strength bar.

## Boreas panel

- **Nit**: the first-open state has no "Try asking" suggestions (3 example questions).
- **Nit**: the panel header uses the site logo. The mockup uses the glowing Boreas orb, the same one as on the floating button.

## 404

- Looks right. Nice touch with Boreas.

## Not checked

- The account page (it needs a signed-in user), and everything against the real API (I only ran mock data).
- The unit tests didn't start on my machine because of a local Node version problem, not your code, so I'm relying on CI for those. Lint passed.
