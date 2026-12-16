# data

Bundled datasets, their types, decoders and loaders, and network fetches (Open-Meteo). No React.

| Path                         | Holds                                                                                                | Loaded             |
| ---------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------ |
| `seasons/real.json`          | 5 real past seasons: site, year, fire day, focus day, daily weather (ERA5 via Open-Meteo, CC BY 4.0) | With the app       |
| `seasons/normals.json`       | 1991–2020 climate normals for 3 places (ECCC, Open Government Licence – Canada)                      | With the app       |
| `seasons/made-site.json`     | Site of the invented seasons                                                                         | With the app       |
| `map/basemap.json`           | Provinces, other land and lakes (Natural Earth, public domain)                                       | On demand          |
| `map/fires-2026.json`        | 2026 reported fires (CWFIS)                                                                          | On demand          |
| `map/hotspots.json` + `.bin` | 2026 satellite hotspots, raw DEFLATE (CWFIS)                                                         | On demand          |
| `map/fwi-grid.json` + `.bin` | Daily 2026 FWI grid, raw DEFLATE (CWFIS)                                                             | On demand          |
| `hourly/*.bin`               | Every hour behind the 5 real seasons, raw DEFLATE (ERA5 via Open-Meteo, CC BY 4.0)                   | On demand          |
| `live.ts`                    | Open-Meteo place search and ERA5 season download                                                     | When the user asks |
| `map/areas.ts`               | Fire areas built from the hotspots: daily totals, pulses, reported-fire matches (legacy `load()`)    | With the map       |
| `map/danger.ts`              | Each day's share of the FWI map by danger class, and new fire area by class (legacy `dgStats`)       | With the map       |
| `map-calendar.ts`            | The map's season calendar (2026, Apr 1 to Sep 30), usable from first-load code                       | With the app       |

Display text for the seasons lives in `src/i18n/seasons.{en,fr}.json`.

## Rules

- Never import `map/` statically from code that loads with the first screen. Use `await import('./map/index.ts')`. `npm run bundle:check` fails if map data reaches the first load.
- `hourly/` is built by `node scripts/fetch-hourly.mjs`, which needs the internet. The other JSON and `.bin` files are generated from `legacy/index.html` by `npm run data:extract`. Don't edit them by hand. `npm run data:check` (also in CI) fails if they drift from the legacy file. The `.bin` files hold the same bytes the legacy app kept as base64, so decoding gives the same values.
- `map/areas.test.ts` checks the fire areas and danger statistics against `map/__fixtures__/areas.json`, which `npm run reference:map` captures by running the legacy `fmap` set-up itself. Daily totals are stored as numbers, the per-block arrays as SHA-256 digests.
- The CWFIS-derived files are republished under the Open Government Licence – Canada, with attribution (see `docs/decisions/rights-data.md`).
