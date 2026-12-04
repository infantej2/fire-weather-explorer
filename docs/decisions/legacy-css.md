# Keep the legacy stylesheet for v0.2

Date: 2026-12-04 · Issue: #6

## Decision

The legacy app's stylesheet (`legacy/index.html` lines 8–532) is copied unchanged into `src/styles/legacy.css` and loaded globally. React components keep the legacy class names and DOM structure, so the rules apply as they did.

## Why

- v0.2 is about parity: the React app must look like the legacy app. Copying the rules is the most reliable way to get there, and later chunks can be checked against legacy screenshots.
- The stylesheet already covers all five modes, both themes and the three phone breakpoints. Rewriting it now would mix a restyle into a migration.

## Change from the plan

The research doc proposed CSS modules per component. That is still the goal, but after parity (v0.2). A follow-up issue will split `legacy.css` into tokens plus per-component modules once every mode is ported, checked against the parity screenshots.

## Also

Fonts are self-hosted from Fontsource (Open Font License) instead of Google Fonts, so the page makes no third-party font request.
