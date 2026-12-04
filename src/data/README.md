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
| `live.ts`                    | Open-Meteo place search and ERA5 season download                                                     | When the user asks |

Display text for the seasons lives in `src/i18n/seasons.{en,fr}.json`.

## Rules

- Never import `map/` statically from code that loads with the first screen. Use `await import('./map/index.ts')`. `npm run bundle:check` fails if map data reaches the first load.
- The JSON and `.bin` files are generated from `legacy/index.html` by `npm run data:extract`. Don't edit them by hand. `npm run data:check` (also in CI) fails if they drift from the legacy file. The `.bin` files hold the same bytes the legacy app kept as base64, so decoding gives the same values.
- The CWFIS-derived files are pending the rights check (#2) before the repo goes public.
