# How What drives what is checked against legacy

Date: 2026-12-05 · Issue: #9

What drives what ports the legacy `explore` module: six experiments, each a live SVG chart (four line charts, two heat maps) with a readout and two sentences under it.

## Where the code went

- **Engine:** `src/engine/explore.ts` holds the experiment maths: starting values, slider ranges, the fixed damp day of the rain experiment, `afterRain`, `rainPct`, `exploreRos`, the fuel set, each experiment's curves and y range, and the numbers its readout and sentences use ("facts"). It has no text.
- **Renderer:** `src/renderers/explore.ts` builds the same SVG markup strings as legacy (`txt`, `axes`, `nice`, `drawLine`, `drawHeat`, the colour ramp, draw-in) and sets `innerHTML`. Building the markup the same way is what lets the test compare it character for character.
- **UI:** `ExploreView` (chart, readout, sentences, pointer, sweep), `ExplorePane` (questions, controls, Sweep, Season values) and `AboutExplorePane`. The stage bar's title, subtitle and quick Sweep button come from the same on-demand chunk.
- **Store:** a small `explore` slice: the experiment shown, its inputs, whether a sweep runs, and a pick counter that restarts the chart and replays its draw-in, as legacy `pickTopic` does. The inputs persist across mode changes, as in legacy.

## Strings

`src/i18n/explore.{en,fr}.ts` and `explore-sources.{en,fr}.json` were cut from both legacy copies by a one-off script, the same method as `map-sources.*.json`. Each string, including the sentence fragments around numbers, is a slice of the legacy source, so non-breaking spaces and typographic apostrophes are exactly as in legacy. Only the code around the strings changed: `CF.isi(...)` and similar calls became fields of the engine's facts. The sentences keep legacy's arithmetic on those fields (rounding, `×` multipliers, the "From 89.0 to 94.0" condition).

## Bundle

The mode's view, panes, renderer, strings and maths load on demand, like the map. `src/engine/explore.ts` is not re-exported from the engine index: a module shared with the first load can't be split, so the store imports only `explore-inputs.ts` (starting values and types), and the mode's code imports `explore.ts` directly. The first load is 384.4 KB of the 400 KB budget (it was 382.6 KB). `npm run bundle:check` fails if the mode's view or panes stop being on-demand chunks, or if its renderer markup or its EN or FR strings reach the first load.

## Numbers: 10 sampled points per curve

There are two checks.

**Engine.** `npm run reference:explore` (`scripts/capture-explore-reference.mjs`) takes the legacy experiment maths with the cffdrs_ts bundle and runs it in a Node `vm` sandbox, from both the English and the French copy. It fails if the two copies differ. It writes `src/engine/__fixtures__/explore.json`, which holds two input sets: legacy's starting values, and every input moved with C-7 as the fuel (outside the default seven). For each experiment it records:

- line charts: the y range, the rain thresholds, and every curve's colour, width and value at 10 evenly spaced x values;
- heat maps: the value at 20 points, 10 on each diagonal.

`src/engine/explore.test.ts` requires the same values. The tolerance is 1e-9 relative, for last-bit differences between Node builds. Changing the rain day's temperature or the fuel experiment's conifer share makes it fail.

**Screen.** `e2e/explore-numbers.spec.ts` opens `legacy/index.html` and the app side by side and switches both to What drives what with the mode button. For each experiment it clicks the question, then sets the x slider to 10 evenly spaced values. On the heat maps the y slider is set too, moving down as x moves up. After each step it requires exact equality of:

- the chart's whole SVG markup and `viewBox` (every curve path, axis, tick, end label, threshold line, heat cell, key and marker);
- the readout and the two sentences (`innerHTML`);
- the stage title and subtitle, and the question list with its pressed state;
- every control's class, label, value and track fill, the Sweep button's text and label, the Season values button and the hint.

It also requires the 10 samples to give 10 different charts. Further tests:

- move the rain experiment's other sliders;
- pick C-7, O-1a and M-2 in the fuel experiment;
- click and drag on a line chart and on a heat map;
- start and stop Sweep, then run a full sweep and require everything to be back as before on both pages;
- load the selected Season day's values (Jul 12) and compare four experiments;
- work the stage bar's Sweep button with the panel closed;
- compare the Experiments tab's and the Sources tab's text and links.

Everything runs in English and French.

Legacy fills the slider tracks (`--p`) on a 150 ms timer, so the test waits 200 ms after each step before reading.

## Picture

`e2e/explore-shots.spec.ts` screenshots the whole stage on both pages for five cases:

- wind at the starting values (light EN);
- rain at 12 mm (dark FR);
- the BUI map (light FR);
- the FWI map with the marker moved by a click (dark EN);
- fuel with C-7 at 35 km/h (light EN).

It uses the Season method unchanged: the fake `requestAnimationFrame` clock, local fonts, the same tolerance, nothing masked, and the 5 % guard between cases. It waits for the 1.4 s draw-in to end. One thing is specific to this mode: the marker pulses with an endless CSS animation, so both pages are screenshotted with Playwright's `animations: 'disabled'`, which holds CSS animations at their start. Sweep frames are not screenshotted: a sweep is timed with `performance.now()`, which the fake clock does not control. The tests check Sweep's behaviour instead.

Result: all five cases are 0.000 % different.

## Intended differences

None on screen. Legacy rebuilt the controls' markup on each pick and set the track fill on a timer. The app renders the same elements and sets the fill directly.
