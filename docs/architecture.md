# How the code is organised

A guide for developers: the layers, how data moves through them, what loads when, and how the app is tested and published. For the science behind the numbers, see [science.md](science.md).

## Stack

Vite, React 19 and TypeScript (strict), with one shared store (Zustand). Canvas, SVG and three.js r128 for drawing. Vitest and Testing Library for unit tests, Playwright with Chromium for browser tests, Oxlint and Prettier for style. The fire science comes from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts) and a port of [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng).

## Layers

Each layer only uses the ones above it in this table.

| Folder            | Holds                                                                                     | Rule                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `src/engine/`     | FWI, FBP and FWI2025 maths, season builders, What drives what experiments                 | No React, no DOM, no network, no module state. Every function is pure              |
| `src/data/`       | Bundled datasets, their decoders, and the Open-Meteo requests                             | No React. Map data loads on demand                                                 |
| `src/i18n/`       | Every word shown, in English and French                                                   | Same keys in both languages. No computed values typed in                           |
| `src/store/`      | One shared app state: the loaded season, the day, Fire lab settings, the map day, the URL | Calls the engine; components read from it                                          |
| `src/renderers/`  | Canvas, SVG and three.js drawing                                                          | Plain TypeScript with `start`, `update` and `dispose`; one thin React wrapper each |
| `src/components/` | React UI in atomic design: `atoms/`, `molecules/`, `organisms/`                           | No display text in code                                                            |
| `legacy/`         | The original single-file app                                                              | Never edited. The reference for the parity tests                                   |

Each folder has a README with its own file list.

## How a number reaches the screen

```text
 season source (real, live, typical, made-up)
   └─► src/data  (bundled JSON, or Open-Meteo for live seasons)
         └─► src/engine/seasons.ts  ──►  daily weather
               └─► src/engine/fwi.ts  ──►  codes for every day
                     └─► src/store/season.ts  (with the selected day and any edits)
                           ├─► src/renderers/floor.ts, timeline.ts  (the picture)
                           └─► src/components  (numbers, with words from src/i18n)
```

Fire lab adds `src/store/lab.ts`, which takes FFMC, BUI and wind from the selected day and calls `src/engine/fbp.ts`. The map modes load `src/data/map/` on demand and draw with `src/renderers/map.ts`.

The state that matters for a shared link (mode, language, season, day, edits, Fire lab settings, map day) is written to the URL hash by `src/store/url.ts` and `src/store/share.ts`. Values read from a link are checked before use.

## What loads when

The first screen must stay under **400 KB of JavaScript**. `npm run bundle:check` fails if it doesn't, or if any of these reach the first load:

- Map data, the map renderer and the map modes' panels
- three.js and the Fire lab hillside
- What drives what's chart and panels
- FWI2025, the hourly data, the glossary terms, the exercises and the lesson

Each loads with `import()` when the user first opens it.

## Tests

| Command             | What runs                                                                                                                                | Where it runs                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run check`     | Typecheck, lint, format, unit tests, data check, build, bundle check                                                                     | Your computer, GitHub on every pull request, and Cloudflare before every deploy            |
| `npm run e2e`       | Browser tests: numbers, texts and screenshots against `legacy/`, accessibility (axe), layout at three widths, keyboard, and each feature | Your computer. GitHub only runs them when started by hand, because they take about an hour |
| `npm run check:all` | Both                                                                                                                                     | Your computer, before every pull request                                                   |

The browser tests build the app and serve it themselves. Run them with the repo's own Playwright and its Chromium (`npx playwright install chromium`), and filter by full file name, for example `npx playwright test header.spec`.

[science.md](science.md#10-how-the-numbers-are-checked) lists what each scientific check compares against.

## Scripts

| Script                          | What it does                                                              |
| ------------------------------- | ------------------------------------------------------------------------- |
| `npm run data:extract`          | Rebuilds `src/data` and the guide text from `legacy/index.html`           |
| `npm run reference:capture`     | Rebuilds the engine fixtures by running the legacy code (Linux, Node 24)  |
| `npm run reference:map`         | Rebuilds the map fixtures                                                 |
| `npm run reference:explore`     | Rebuilds the What drives what fixtures                                    |
| `node scripts/fetch-hourly.mjs` | Downloads the hourly weather behind the real seasons (needs the internet) |

Never edit fixtures or generated data by hand.

## Publishing

The app is a static site. Cloudflare builds `main` from GitHub, runs `npm run check && npm run build`, and publishes `dist/` at <https://fireweatherexplorer.craegslab.com> with the settings in `wrangler.jsonc`. A commit that fails the check is never published. `docs/decisions/hosting.md` explains the choice.

## Decisions

Every choice that someone might later question has a short record in [`docs/decisions/`](decisions/): what was decided, why, and how it is checked. Start there before changing how something works.
