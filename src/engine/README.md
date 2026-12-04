# engine

Fire weather (FWI) and fire behaviour (FBP) maths, and the season builder. Pure TypeScript: no React, no DOM, no fetch, no module state.

| Module        | What it does                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `calendar.ts` | Season calendar: April 1 to September 30, 183 days                                                       |
| `fwi.ts`      | `computeSeason(days, { lat, year })`: spring start-up rule, then FFMC, DMC, DC, ISI, BUI, FWI day by day |
| `danger.ts`   | `dangerClass(fwi)`: index into the five danger classes                                                   |
| `seasons.ts`  | Season weather: `madeSeason`, `typicalSeason`, `realSeason`                                              |
| `brush.ts`    | `applyBrush(day, brush)`: the four weather brushes                                                       |
| `fbp.ts`      | `runFbp(input)`: the Fire lab's FBP call (point-source fire, accelerating)                               |
| `random.ts`   | Seeded generator and helpers shared by the season generators                                             |

The equations come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts) (GPL-3.0-or-later), pinned to the commit the legacy app bundled. See `docs/decisions/cffdrs-ts-pin.md`.

## Parity tests

`engine.test.ts` checks every output against fixtures captured from `legacy/index.html` to 6 decimal places: 24 seasons (5 real, 4 invented, 3 places × 5 seeds), 240 FBP cases (15 fuels × 4 weather cases × flat or 15 % slope × 60 or 120 min) and the 4 brushes.

Regenerate the fixtures with `npm run reference:capture`. It runs the legacy code itself in a Node sandbox, checks that the French and English copies agree, and is deterministic. Never edit the fixtures by hand.
