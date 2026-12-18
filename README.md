# Fire Weather Playground

An interactive, non-profit learning tool for the Canadian Forest Fire Danger Rating System (CFFDRS). It shows how daily weather builds the Fire Weather Index (FWI) codes over a fire season, and how fuel and weather drive fire behaviour (FBP). The interface is in English and French.

> **Not an official product.** This is a personal project. It is not an official product of the Canadian Wildland Fire Information System (CWFIS), Natural Resources Canada or the Government of Canada, and must not be used for operational decisions. Agency names are used only to credit data sources. They do not mean that any agency endorses this project.

**Open it: <https://infantej2.github.io/fire-weather-playground/>**

## What it does

| Mode             | What you can do                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Season           | Follow the fire weather codes day by day through a real, typical or made-up season, edit a day, and compare the older FWI with FWI2025 |
| Fire lab         | Set the fuel, wind, slope and moisture, and see how one fire would behave on a 3D hillside                                             |
| What drives what | Change one input at a time and see what it does to each number                                                                         |
| Fire map         | See what satellites detected across Canada from April to September 2026                                                                |
| Danger vs fires  | Put the daily fire weather map and the 2026 fires side by side                                                                         |

There is also a 10-minute lesson for people who don't work in fire, "What would happen?" exercises, a glossary with sources, and a share button that copies a link to what is on screen.

Searching for a place and loading its past season uses [Open-Meteo](https://open-meteo.com/). Everything else is served with the page.

## Project documents

- [CHANGELOG.md](CHANGELOG.md): what changed in each version.
- [docs/ideas.md](docs/ideas.md): possible additions, the published needs behind them, and which are built or planned.
- [docs/decisions/](docs/decisions/): one short file per decision.
- [legacy/index.html](legacy/index.html): the original single-file version, kept unchanged. The tests compare the app with it.

## Run it locally

Needs Node 22.12 or later (Node 24 recommended).

```sh
npm ci
npm run dev       # http://localhost:5173
npm run check     # typecheck, lint, format, tests, data check, build, bundle check
npm run e2e       # end-to-end tests (first run: npx playwright install chromium)
```

## Credits

The FWI and FBP calculations come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts). Fire lab's 3D hillside is drawn with [three.js](https://threejs.org/) r128 (MIT). Weather and map data come from ERA5 through Open-Meteo, ECCC Climate Normals, Natural Earth and CWFIS (Open Government Licence – Canada). [ATTRIBUTION.md](ATTRIBUTION.md) lists every source, licence and required notice.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
