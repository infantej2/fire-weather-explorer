# How Fire lab is checked against legacy

Date: 2026-12-04 · Issue: #8

## three.js stays at r128

The legacy page loads three.js r128 and its OrbitControls from two CDNs. The app now installs `three@0.128.0` from npm (pinned exactly) with `@types/three@0.128.0`, and imports `OrbitControls` from `three/examples/jsm/controls/OrbitControls.js`. Upgrading three is a separate change: newer releases change lighting defaults and colour management, which would break the picture check below. The types for 0.128 work under strict mode as they are (the project already sets `skipLibCheck`), so no local types were needed.

The hillside renderer (`src/renderers/hillside.ts`) is the only module that imports three. `LabView` loads it with a dynamic `import()` the first time Fire lab is shown, so three.js (about 600 kB) is its own chunk and never part of the first load. `npm run bundle:check` fails if three or the renderer reaches the first load, or if the renderer stops being an on-demand chunk.

## Numbers

`e2e/lab-numbers.spec.ts` opens `legacy/index.html` and the app side by side and drives both through their UI: pick the season and day in Season mode, switch to Fire lab, then set the fuel, conifer share or curing, slope, wind direction, time and any of the wind, FFMC and BUI sliders. It reads as text (`textContent`, so non-breaking spaces count) and requires exact equality of:

- the outputs: head spread, intensity, fire type, size now, the clock with the burned area, the plot scale and the "Picture shows" tag;
- the setup labels and the "from Jul 12" / "custom" tags, the header date, FWI pill, "Weather from" label and reset link (shown, and its title);
- the whole Compare fuels list: names, spread rates, fire types, which fuel is selected, and each bar's width and colour.

After that it clicks the reset link where it shows and compares everything again. The five cases (`e2e/lab.ts`) cover C-2, M-1 with 25 % conifer, O-1b at 60 % curing with the user's own wind, C-3 with the user's FFMC and BUI, and S-2 one minute after ignition; four seasons, slopes from 0 to 60 %, wind uphill, across, quartering and downhill, times from 1 to 120 minutes. Every case runs in English and French. A further test closes the panel and checks the quick bar (time slider, readout, its place above the outputs, Watch it grow and Pause) against legacy.

## Picture

`e2e/lab-shots.spec.ts` screenshots the whole stage (scene, labels and outputs) on both pages for four of the cases: two in light English, one in dark French and one in dark English. It uses the Season method from `season-parity-checks.md` unchanged: the fake `requestAnimationFrame` clock (now in `e2e/shots.ts`), local fonts, the same tolerance (a channel off by more than 32/255 makes a pixel differ; the test fails above 0.5 % of pixels) and nothing masked. The guard requires each case to differ from the one before by more than 5 %.

Two things are specific to the lab:

- **The legacy page gets three.js offline.** `openLegacy` answers the two CDN requests with `node_modules/three/build/three.min.js` and `examples/js/controls/OrbitControls.js`. Their hashes match the `integrity` attributes in the legacy page, so these are the exact files the page was built against.
- **The turntable is held still.** Left alone for nine seconds the plot starts to turn by itself, timed with `performance.now()`, which the fake clock does not control. Before drawing, the test sends a wheel event with no movement to the canvas on both pages. The scene counts that as a touch and the camera does not move. Six frames are then drawn; the lab has no easing, so the flames, smoke and embers are at the same clock time on both pages.

WebGL needs a GPU or a software renderer. Headless Chromium on CI has no GPU, so `playwright.config.ts` starts Chromium with `--use-angle=swiftshader --enable-unsafe-swiftshader`.

## Result

With Chrome and SwiftShader locally, all four stage screenshots are byte-identical to legacy (0.000 % of pixels differ), so no looser tolerance and no masks were needed. Both pages run the same r128 code; the bundler's copy and the CDN's copy are built from the same source.
