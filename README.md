# Fire Weather Playground

An interactive, non-profit learning tool for the Canadian Forest Fire Danger Rating System (CFFDRS). It shows how daily weather builds the Fire Weather Index (FWI) codes over a fire season, and how fuel and weather drive fire behaviour (FBP). The interface is in English and French.

> **Not an official product.** This is a personal project. It is not an official product of the Canadian Wildland Fire Information System (CWFIS), Natural Resources Canada or the Government of Canada, and must not be used for operational decisions. Agency names are used only to credit data sources. They do not mean that any agency endorses this project.

## Status

The app is being migrated from a single HTML file to React + Vite + TypeScript. Progress is tracked in the roadmap issue and the milestones.

- `legacy/index.html` is the original app, kept unchanged as the reference for the migration. Open it in a browser to run it.
- `docs/legacy-inventory.md` maps the legacy code.
- `docs/ideas.md` lists possible additions and the published needs behind them. Nothing on it is planned yet.

## Run it locally

Needs Node 22.12 or later (Node 24 recommended).

```sh
npm ci
npm run dev       # http://localhost:5173
npm run check     # typecheck, lint, format check, unit tests, build
npm run e2e       # end-to-end tests (first run: npx playwright install chromium)
```

## Credits

The FWI and FBP calculations come from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts). Fire lab's 3D hillside is drawn with [three.js](https://threejs.org/) r128 (MIT). Weather and map data come from ERA5 through Open-Meteo, ECCC Climate Normals, Natural Earth and CWFIS (Open Government Licence – Canada). [ATTRIBUTION.md](ATTRIBUTION.md) lists every source, licence and required notice.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE).
