# engine

Fire weather (FWI) and fire behaviour (FBP) maths, and the season builder. Pure TypeScript: no React, no DOM, no fetch, no module state.

| Module              | What it does                                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `calendar.ts`       | Season calendar: April 1 to September 30, 183 days                                                                                                  |
| `fwi.ts`            | `computeSeason(days, { lat, year })`: spring start-up rule, then FFMC, DMC, DC, ISI, BUI, FWI day by day                                            |
| `danger.ts`         | `dangerClass(fwi)`: index into the five danger classes                                                                                              |
| `fwi2025.ts`        | `computeHourly(hours, site)` and `summarizeDays(hours, codes)`: FWI2025, hour by hour and by burning day. Not in `index.ts`, and never an FBP input |
| `seasons.ts`        | Season weather: `madeSeason`, `typicalSeason`, `realSeason`                                                                                         |
| `brush.ts`          | `applyBrush(day, brush)`: the four weather brushes                                                                                                  |
| `fbp.ts`            | `runFbp(input)`: the Fire lab's FBP call (point-source fire, accelerating)                                                                          |
| `random.ts`         | Seeded generator and helpers shared by the season generators                                                                                        |
| `explore-inputs.ts` | What drives what's inputs and starting values (the part the store needs in the first load)                                                          |
| `explore.ts`        | What drives what's experiments: curves, y ranges and the numbers under the chart. Loads on demand; import it directly, it is not in `index.ts`      |

The equations come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts) (GPL-3.0-or-later), pinned to the commit the legacy app bundled. See `docs/decisions/cffdrs-ts-pin.md`.

`compare.ts` runs FWI2025 on a season's hours and lines it up with the older daily FWI. See `docs/decisions/compare-hour.md`.

`fwi2025.ts` is a port of [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng) (MPL-2.0). See `docs/decisions/fwi2025-port.md`.

## Parity tests

`engine.test.ts` checks every output against fixtures captured from `legacy/index.html` to 6 decimal places:

- 24 seasons (5 real, 4 invented, 3 places × 5 seeds): weather, year, site, start day, all six codes and the danger class for every day
- 342 FBP cases: 15 fuels × 4 weather cases × flat or 15 % slope × 60 or 120 min, plus every fuel at three wind directions, an April and a September day and a real site, and M-1/M-2 at three conifer percentages and O-1a/O-1b at three curing levels
- the 4 brushes on two contrasting days, and the danger class at and around each class bound

Regenerate the fixtures with `npm run reference:capture`, on Linux with Node 24, as CI runs. Other Node versions and operating systems can differ in the last bits of some Math functions (up to about 1e-11 in FBP intensity), which the tests tolerate but which shows up as noise in the fixture diff. It runs the legacy code itself in a Node sandbox, checks that the French and English copies agree, and is deterministic. Never edit the fixtures by hand.

`explore.test.ts` checks every What drives what curve at 10 sampled x values (heat maps: 20 points on the diagonals) for two input sets, against `__fixtures__/explore.json` from `npm run reference:explore` (same method and Node advice as above).

`fwi2025.test.ts` checks `fwi2025.ts` against the hourly and daily result files published with cffdrs-ng, to their 4 decimals, and fails if the Fire lab's code can reach it. The CSVs in `__fixtures__/fwi2025/` are unchanged copies.
