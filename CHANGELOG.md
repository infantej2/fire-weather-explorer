# Changelog

All notable changes to this project are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow the roadmap's milestones (issue #14).

## [Unreleased]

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

## [0.1.0] - 2026-12-03

### Added

- The original single-file app, frozen as `legacy/index.html`, and a map of its code in `docs/legacy-inventory.md` (#1).
