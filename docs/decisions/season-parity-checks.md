# How Season mode is checked against legacy

Date: 2026-12-04 · Issue: #7

## Decision

Two Playwright tests open `legacy/index.html` (as a `file://` page) next to the new app and drive both through their own UI: pick the season, then step to the day with the arrow keys.

- `e2e/season-codes.spec.ts` reads every displayed value as text (header date and FWI pill, scene weather and layer labels, the Codes tab, the Edit day story, the Pick season summary) and requires exact equality. Cases: Northwestern Ontario 2026 and the invented June heat wave, three days each (the first before the codes start), in English and French.
- `e2e/season-shots.spec.ts` screenshots the stage (forest floor) and the dock (timeline) on both pages and compares them pixel by pixel. A pixel differs when any channel is off by more than 32 of 255; the test fails if more than 0.5% of pixels differ. Cases: the same two seasons in light English, plus Lytton 2021 in dark French.

## Making frames deterministic

Nothing is masked. Before either page loads, `requestAnimationFrame` is replaced by a queue that only runs when the test asks, on a fake clock that starts at the same time on both pages and moves 100 ms per frame. Both pages visit the same days and draw the same frames at the same times, so the scene's easing and its animated parts (flames, smoke, rain, birds, the deer) are in the same state. CSS animations (view fade-in, number flash, chart draw-in) last at most a second and are over before the screenshot. As a guard against a frozen scene, each test also requires two different days to differ by more than 5%.

The legacy page gets the same Fontsource files the app bundles (Google Fonts requests are answered from `node_modules`) and every other outside request is blocked, so the test runs offline and text renders identically.

## Result

On Chromium the two pages give byte-identical screenshots (0.000% of pixels differ). The 0.5% budget is there for anti-aliasing noise on other machines, not for real differences.
