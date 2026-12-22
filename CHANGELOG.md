# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow the roadmap's milestones (issue #14).

## [Unreleased]

## [1.0.0] - 2026-12-30

The first public release.

### Added

- Try it: "What would happen?" exercises in Season and Fire lab. You make a prediction, then the engine works out the result and the picture shows it (#44).
- Old vs new FWI: a second view in Season that runs the older FWI and FWI2025 on the same hourly weather (#48).
- Engine: the hourly FWI2025 calculations and daily summary, ported from cffdrs-ng and checked against its published results. They feed the old vs new FWI view only, never Fire lab (#47).
- A 10-minute lesson for people who do not work in fire (#50).
- A fuller glossary with search, and a source for each new term (#49).
- A share button that copies a link to the exact setup on screen (#56).
- Links to the source code, the report forms and the research papers, on every Sources tab and in each guide (#58).
- `index.html` says what the site is in plain text, before the app loads and without JavaScript (#65).

- Published at https://fireweatherexplorer.craegslab.com, built and deployed by Cloudflare after the full check passes (#67).
- Documentation for scientists and developers: `docs/science.md` explains every number, its source and how it is checked, and where in the code it is worked out; `docs/architecture.md` maps the code (#69).

### Changed

- **New name:** Fire Weather Explorer, and Explorateur Forêt-Météo in French. It was Fire Weather Playground (#68).
- Plainer wording: "Run" instead of "Play", and "prediction" instead of "guess". A test keeps the avoided words out (#65).
- GitHub runs only the quick check. The browser tests run on the developer's computer, or by hand from the Actions tab, split over six machines (#61).

### Fixed

- The reset button no longer covers the date in the French header (#53).
- Fire lab says that foliar moisture uses the loaded season's place and day, as the calculation does. It named a fixed site before (#70).

## [0.2.0] - 2026-12-11

The move from one HTML file to React + Vite + TypeScript. Every mode is now ported and matches the original app's numbers and look.

### Added

- Open-source files: contributing guide, code of conduct, security policy, attribution, citation file and this changelog (#12).
- Rights check: the licence, CWFIS data and publishing decisions in `docs/decisions/` (#2).
- Accessibility and phone pass: axe, layout and keyboard checks with no exceptions; keyboard control of the map and the Fire lab hillside; contrast fixes for text on the fire orange, danger-class pills and season badges; a phone stage bar that always fits (#11, #32).
- Fire map and Danger vs fires modes, with map data loaded only when needed (#10).
- What drives what mode (#9).
- Fire lab mode, with its three.js hillside (#8).
- Season mode (#7).
- App shell: modes, panel, dock, shared store, and English and French (#6).
- Data layer: bundled datasets, decoders and Open-Meteo calls (#5).
- Engine: FWI, FBP and the season builder on cffdrs_ts, checked against the original app to 6 decimal places (#4).
- Scaffold: Vite, React, TypeScript, lint, format, unit and end-to-end tests, and CI (#3).

### Fixed

- The live-season error message now reads as a plain network error, in English and French, instead of naming claude.ai (#37).

## [0.1.0] - 2026-12-03

### Added

- The original single-file app, frozen as `legacy/index.html`, and a map of its code in `docs/legacy-inventory.md` (#1).

[Unreleased]: https://github.com/infantej2/fire-weather-explorer/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/infantej2/fire-weather-explorer/compare/v0.2.0...v1.0.0
[0.2.0]: https://github.com/infantej2/fire-weather-explorer/releases/tag/v0.2.0
