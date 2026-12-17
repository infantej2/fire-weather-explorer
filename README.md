# Fire Weather Explorer

A free, non-profit learning tool for the Canadian Forest Fire Danger Rating System (CFFDRS). It shows how daily weather builds the Fire Weather Index (FWI) codes over a fire season, and how fuel, wind and slope change the way a fire would behave. In English and French.

**Open it: <https://fireweatherexplorer.craegslab.com>**

> **Not an official product.** This is a personal project. It is not an official product of the Canadian Wildland Fire Information System (CWFIS), Natural Resources Canada or the Government of Canada, and must not be used for operational decisions. Agency names are used only to credit data sources. They do not mean that any agency endorses this project.

## What it does

| Mode             | What you can do                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Season           | Follow the fire weather codes day by day through a real, typical or made-up season, edit a day, and compare the older FWI with FWI2025 |
| Fire lab         | Set the fuel, wind, slope and moisture, and see how one fire would behave on a 3D hillside                                             |
| What drives what | Change one input at a time and see what it does to each number                                                                         |
| Fire map         | See what satellites detected across Canada from April to September 2026                                                                |
| Danger vs fires  | Put the daily fire weather map and the 2026 fires side by side                                                                         |

There is also a 10-minute lesson for people who don't work in fire, "What would happen?" exercises, a glossary with sources, and a share button that copies a link to what is on screen.

Searching for a place and loading its past season uses [Open-Meteo](https://open-meteo.com/). Everything else is served with the page. There are no accounts, ads or tracking.

## How the numbers are made

Every number comes from published equations, run in the browser:

- **FWI System** (FFMC, DMC, DC, ISI, BUI, FWI): Van Wagner (1987), through [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts).
- **FBP System** (spread rate, intensity, fire type): Forestry Canada Fire Danger Group (1992) and Wotton et al. (2009), through cffdrs_ts.
- **FWI2025**: a TypeScript port of the Canadian Forest Service's [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng), checked against its published results.
- **Weather**: ERA5 through Open-Meteo, and ECCC climate normals. **Fires and fire weather maps**: CWFIS.

The app adds no new science. **[docs/science.md](docs/science.md)** explains each step, its sources and limits, how it is checked, and where in the code every number on screen is worked out.

## Documentation

| Read                                         | For                                                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [docs/science.md](docs/science.md)           | The science: inputs, equations, sources, checks, limits, and where each number is worked out |
| [docs/architecture.md](docs/architecture.md) | The code: layers, data flow, what loads when, tests and publishing                           |
| [docs/decisions/](docs/decisions/)           | One short record per decision, with the reasons                                              |
| [docs/ideas.md](docs/ideas.md)               | Possible additions, the published needs behind them, and which are built or planned          |
| [ATTRIBUTION.md](ATTRIBUTION.md)             | Every data source, library, licence and required notice                                      |
| [CHANGELOG.md](CHANGELOG.md)                 | What changed in each version                                                                 |
| [CONTRIBUTING.md](CONTRIBUTING.md)           | How to report a problem or propose a change                                                  |

`legacy/index.html` is the original single-file version, kept unchanged. The tests compare the app with it.

## Run it locally

Needs Node 22.12 or later (Node 24 recommended).

```sh
npm ci
npm run dev       # http://localhost:5173
npm run check     # typecheck, lint, format, tests, data check, build, bundle check
npm run e2e       # browser tests (first run: npx playwright install chromium)
```

## Cite it

If you use or refer to Fire Weather Explorer, GitHub's "Cite this repository" button gives the reference from [CITATION.cff](CITATION.cff). Please also cite the original science listed in [docs/science.md](docs/science.md#references).

## Contributing

Issues and pull requests are welcome, especially corrections to the science or data. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security problems privately, as [SECURITY.md](SECURITY.md) explains.

## Licence

GPL-3.0-or-later. See [LICENSE](LICENSE). `src/engine/fwi2025.ts` is a port of cffdrs-ng and stays under MPL-2.0, as its header says.
