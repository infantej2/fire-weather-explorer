# Legacy code inventory

A map of `legacy/index.html`, the original single-file app, for the React + Vite + TypeScript migration. Every top-level function, global, data block and external request is listed and tagged with the layer it moves to.

- File: `legacy/index.html`, 3,740,501 bytes, 5,796 lines, SHA-256 `7feabba35a24be5cca80b4d9f8eb74e3654a1c148f5e0ca87c8b0c1aca02c87b`
- Generated from the file's syntax tree (acorn), not by reading. The scripts that produced it are in `docs/tools/`.

## Tags

| Tag | Moves to | Meaning |
|---|---|---|
| engine | `src/engine/` | Fire weather and fire behaviour maths, the season builder, and anything that turns inputs into numbers. No DOM, no React. |
| data | `src/data/` | Bundled datasets, their decoders and loaders, and network fetches. |
| renderer | `src/renderers/` | Imperative drawing on canvas, SVG or WebGL, kept as plain TypeScript and wrapped by thin React components. |
| UI | `src/components/`, store, `src/i18n/` | DOM wiring, panels, state, text and formatting. Becomes React components, the shared store and string files. |

## Structure

| Lines | Block | Tag | Note |
|---|---|---|---|
| 1 | Artifact host `<head>` and base `<style>` | UI | Added by the artifact host, not the app. Drop in the migration |
| 2–6 | `<title>`, viewport meta, Google Fonts links | UI | Fonts become self-hosted (Fontsource) |
| 7–533 | App `<style>` | UI | CSS variables become design tokens; rules move to CSS modules |
| 535–1019 | English markup: guide dialog, tooltip, `.app` (header, stage, panels, dock) | UI | Becomes React components |
| 1020–1505 | `<template id="fwpFR">`: full French copy of the markup | UI | Replaced by one set of components plus `src/i18n/fr` strings |
| 1506–2336 | Script 1: vendored cffdrs_ts bundle | engine | See [Script 1](#script-1-cffdrs_ts-bundle) |
| 2337–2338 | three.js r128 and OrbitControls from CDNs, with SRI hashes | renderer | Becomes an npm dependency |
| 2339–5794 | Script 2: the app, one IIFE | — | See below |
| 2340–2355 | Shared prologue: bundled data blocks, language pick | data, UI | Listed in [Shared prologue](#shared-prologue) |
| 2356–5792 | `(LANG==="fr" ? FR copy : EN copy)()` | — | The whole app is written twice, once per language. FR copy 2356–4075, EN copy 4075–5792. Same structure; FR adds `dn` and `MLAB` and has translated strings and formats |

The FR and EN copies hold the same declarations in the same order, so each row below lists both line ranges. The French copy goes away in the migration; its strings move to `src/i18n/fr`.

## Findings that affect later chunks

- **3D is three.js r128**, loaded from cdnjs and jsDelivr with OrbitControls, not hand-written WebGL. Chunk 7 moves it to an npm dependency. r128 is old (2021); upgrading is its own issue after parity.
- **cffdrs_ts is already vendored** as an esbuild bundle at commit `5c58ac9`. Chunk 3 can pin that exact commit, so the reference outputs and the new engine run the same equations.
- **The app uses only these cffdrs_ts calls:** `CF.ffmc`, `CF.dmc`, `CF.dc`, `CF.isi`, `CF.bui`, `CF.fwi`, `CF.fbp`.
- **Name clash in `fmap`:** it declares its own `CF` (a `Uint8Array`) that shadows the cffdrs alias inside that module. Rename it when porting.
- **Two copies of every app function.** Any fix in the legacy file had to be made twice; diffs between the copies are a place to look if FR and EN ever disagree in chunk 3's reference outputs.
- **`syncUI` polls every 150 ms** to mirror control values. The store makes it unnecessary.
- **Large blocks:** `FWIGRID` is 2.6 MB of the 3.6 MB file. Chunk 4 should split it out and load it only when a map mode opens.

## Script 1: cffdrs_ts bundle

| Name | Tag | Lines | Note |
|---|---|---|---|
| `CFFDRS` | engine | 1510–2334 | esbuild IIFE of cffdrs_ts (`src/index.ts`), commit `5c58ac9`, GPL-3.0-or-later. Exports: FUELS, accAlpha, be, bros, bui, cfb, cfc, crownBaseHeight, crownFuelConsumption, dc, distanceAtTime, dmc, fbp, ffmc, fi, fmc, foliarMoistureContentMinimum, fros, ft, fwi, getFuel, isf, isi, lb, lbAtTime, ros, rosAtTheta, rosAtTime, sf, sfc, tfc |

## Script 2: the app

### Shared prologue

Outside the language copies, so these have one line range.

| Name | Tag | Lines | Note |
|---|---|---|---|
| `MAPVEC` | data | 2342 | Base map vectors: provinces, other land, lakes (Natural Earth), delta-encoded · object literal, 1 line, 161 KB |
| `HOTSPOTS` | data | 2343 | 2026 satellite hotspots, 78,470 points clustered into 5,271 roots, delta-encoded · object literal, 1 line, 308 KB |
| `FWIGRID` | data | 2344 | Daily 2026 FWI grid, 354 x 305 cells x 183 days, gzip + base64 (decoded with DecompressionStream) · object literal, 1 line, 2,660 KB |
| `FIRES2026` | data | 2345 | 2026 reported fires: lat, lon, hectares, start day, cause, agency · array literal, 1 line, 19 KB |
| `LANG` | UI | 2347–2349 | Language pick: #lang= hash, then localStorage fwp-lang, then browser language · IIFE value, 3 lines, 299 B |
| _3 statements_ | UI | 2350–2355 | Event wiring and start-up calls · statement, 6 lines, 598 B |

### App core

Top level of each language copy, in file order. Statement rows group consecutive top-level statements (event wiring and start-up calls).

| Name | Tag | EN lines | FR lines | Note |
|---|---|---|---|---|
| `$` | UI | 4077 | 2358 | getElementById shorthand · function, 1 line, 33 B |
| `CF` | engine | 4078 | 2359 | Alias of window.CFFDRS · value, 1 line, 16 B |
| `reduce` | UI | 4079 | 2360 | prefers-reduced-motion flag · value, 1 line, 91 B |
| `N`, `MON` | engine | 4080 | 2361 | Season length (183 days, Apr 1 to Sep 30) and month names · 2 declarations, 1 line, 82 B |
| `YEAR` | engine | 4081 | 2362 | Season year used for date maths · value, 1 line, 9 B |
| `dateOf` | engine | 4082 | 2363 | Season day index to date / day of year · function, 1 line, 46 B |
| `doy` | engine | 4083 | 2364 | Season day index to date / day of year · function, 1 line, 57 B |
| `label` | UI | 4084 | 2365 | Day index to display label · function, 1 line, 76 B |
| `MADE_SITE` | data | 4085 | 2366 | Default site (lat, lon, elevation) for invented seasons · object literal, 1 line, 36 B |
| `SITE` | engine | 4086 | 2367 | Current season's site · value, 1 line, 14 B |
| `CLASSES` | engine | 4087 | 2368 | FWI danger class thresholds, names and colours · array literal, 1 line, 200 B |
| `cls` | engine | 4088 | 2369 | FWI value to danger class · function, 1 line, 31 B |
| `f1` | UI | 4089 | 2370 | Formatting helper · function, 1 line, 38 B |
| `sgn` | UI | 4090 | 2371 | Formatting helper · function, 1 line, 37 B |
| `clamp` | UI | 4091 | 2372 | Numeric clamp helper (used everywhere) · function, 1 line, 44 B |
| `num` | UI | 4092 | 2373 | Formatting helper · function, 1 line, 44 B |
| `esc` | UI | 4094 | 2375 | Formatting helper · function, 1 line, 75 B |
| `dist` | UI | 4095 | 2376 | Formatting helper · function, 1 line, 59 B |
| `dn` | UI | — | 2377 | French only: decimal comma formatter · function, 1 line, 32 B |
| `MLAB` | UI | — | 2378 | French only: French code abbreviations (IFM, ICL, ...) · object literal, 1 line, 64 B |
| `css` | renderer | 4096 | 2379 | Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int) · function, 1 line, 76 B |
| `hex` | renderer | 4098 | 2381 | Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int) · function, 1 line, 144 B |
| `mix` | renderer | 4099 | 2382 | Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int) · function, 1 line, 71 B |
| `shade` | renderer | 4100 | 2383 | Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int) · function, 1 line, 35 B |
| `pack` | renderer | 4101 | 2384 | Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int) · function, 1 line, 61 B |
| `onResize` | UI | 4103 | 2386 | ResizeObserver / colour-scheme listener helper · function, 1 line, 134 B |
| `onTheme` | UI | 4105 | 2388 | ResizeObserver / colour-scheme listener helper · function, 1 line, 216 B |
| `days`, `series`, `orig`, `ghost`, `sel`, `metric`, `brush`, `undo`, `timer` | UI | 4108 | 2391 | Shared app state: season days, computed series, edit snapshot, ghost line, selected day, metric, brush, undo stack, play timer · 9 declarations, 1 line, 80 B |
| `REAL` | data | 4111–4137 | 2394–2420 | Bundled real past seasons (ERA5 via Open-Meteo): daily T, RH, wind, rain · object literal, 27 lines, 15 KB |
| `rng` | engine | 4138 | 2421 | Seeded random / Gaussian / rounding for season generators · function, 1 line, 92 B |
| `gauss` | engine | 4139 | 2422 | Seeded random / Gaussian / rounding for season generators · function, 1 line, 83 B |
| `r1` | engine | 4140 | 2423 | Seeded random / Gaussian / rounding for season generators · function, 1 line, 25 B |
| `MADE` | data | 4143 | 2426 | Names of the invented seasons · object literal, 1 line, 93 B |
| `made` | engine | 4144–4158 | 2427–2441 | Invented season generator · function, 15 lines, 759 B |
| `NORMALS` | data | 4161–4165 | 2444–2448 | ECCC 1991-2020 climate normals per place, monthly · object literal, 5 lines, 682 B |
| `MLEN` | engine | 4166 | 2449 | Monthly-normal interpolation helpers · array literal, 1 line, 24 B |
| `monthPos` | engine | 4167 | 2450 | Monthly-normal interpolation helpers · function, 1 line, 116 B |
| `interp` | engine | 4168 | 2451 | Monthly-normal interpolation helpers · function, 1 line, 133 B |
| `typical` | engine | 4169–4181 | 2452–2464 | Typical season generator from climate normals · function, 13 lines, 623 B |
| `real` | data | 4182 | 2465 | Expands a REAL entry into day objects · function, 1 line, 85 B |
| `src` | UI | 4185 | 2468 | Current season source (kind, id, seed, edited) · object literal, 1 line, 49 B |
| `seasonFor` | engine | 4186–4191 | 2469–2474 | Builds the day list for a source · function, 6 lines, 311 B |
| `srcName` | UI | 4192–4196 | 2475–2479 | Display name of a source · function, 5 lines, 192 B |
| `startDay` | engine | 4199 | 2482 | Code start rule: third day in a row at 12 C or warmer · value, 1 line, 10 B |
| `startOf` | engine | 4200 | 2483 | Code start rule: third day in a row at 12 C or warmer · function, 1 line, 145 B |
| `compute` | engine | 4201–4211 | 2484–2494 | Season builder: runs FFMC, DMC, DC, ISI, BUI, FWI day by day · function, 11 lines, 503 B |
| `START_VALS` | engine | 4212 | 2495 | Standard start values (FFMC 85, DMC 6, DC 15) / previous day's codes · object literal, 1 line, 32 B |
| `prevOf` | engine | 4213 | 2496 | Standard start values (FFMC 85, DMC 6, DC 15) / previous day's codes · function, 1 line, 36 B |
| `beginEdit` | UI | 4214 | 2497 | Edit bookkeeping / recompute then re-render · function, 1 line, 222 B |
| `recompute` | UI | 4215 | 2498 | Edit bookkeeping / recompute then re-render · function, 1 line, 55 B |
| `renderHeader` | UI | 4218–4226 | 2501–2509 | Season panels and story text · function, 9 lines, 581 B |
| `renderWeather` | UI | 4227–4233 | 2510–2516 | Season panels and story text · function, 7 lines, 334 B |
| `lagText` | UI | 4234–4239 | 2517–2522 | Season panels and story text · function, 6 lines, 291 B |
| `renderStory` | UI | 4240–4253 | 2523–2536 | Season panels and story text · function, 14 lines, 1652 B |
| `CODE_INFO` | UI | 4256–4262 | 2539–2545 | Codes tab text per code · object literal, 7 lines, 656 B |
| `tile` | UI | 4263–4269 | 2546–2552 | Codes tab · function, 7 lines, 720 B |
| `renderCodes` | UI | 4270–4275 | 2553–2558 | Codes tab · function, 6 lines, 455 B |
| `MSTART` | renderer | 4278 | 2561 | Season timeline chart geometry · array literal, 1 line, 27 B |
| `geom` | renderer | 4279 | 2562 | Season timeline chart geometry · function, 1 line, 84 B |
| `xOf` | renderer | 4280 | 2563 | Season timeline chart geometry · function, 1 line, 38 B |
| `idxAt` | renderer | 4281 | 2564 | Season timeline chart geometry · function, 1 line, 173 B |
| `renderChart` | renderer | 4282–4314 | 2565–2597 | Season timeline SVG chart and weather strip · function, 33 lines, 4013 B |
| `drawStart` | renderer | 4315 | 2598 | Season timeline SVG chart and weather strip · value, 1 line, 11 B |
| `drawIn` | renderer | 4316–4317 | 2599–2600 | Season timeline SVG chart and weather strip · function, 2 lines, 287 B |
| `renderStrip` | renderer | 4318–4330 | 2601–2613 | Season timeline SVG chart and weather strip · function, 13 lines, 1186 B |
| `dayEdited` | UI | 4333–4334 | 2616–2617 | Edited-day markers · function, 2 lines, 194 B |
| `markEdited` | UI | 4335–4341 | 2618–2624 | Edited-day markers · function, 7 lines, 561 B |
| _1 statement_ | UI | 4342–4345 | 2625–2628 | Top-level statement: resetEdits · statement, 4 lines, 291 B |
| `renderAll` | UI | 4346 | 2629 | Re-render all / select day / stop playback · function, 1 line, 112 B |
| `select` | UI | 4347 | 2630 | Re-render all / select day / stop playback · function, 1 line, 51 B |
| `stop` | UI | 4350 | 2633 | Re-render all / select day / stop playback · function, 1 line, 126 B |
| _5 statements_ | UI | 4351–4360 | 2634–2643 | Event wiring and start-up calls: prev, next, play, data-metric · statement, 10 lines, 932 B |
| `BRUSH` | engine | 4361 | 2644 | Weather brush presets (rain, drizzle, heat ...) as day transforms · object literal, 1 line, 283 B |
| `setBrush` | UI | 4362–4366 | 2645–2649 | Brush and hover interaction · function, 5 lines, 375 B |
| _3 statements_ | UI | 4367–4376 | 2650–2659 | Event wiring and start-up calls: data-brush, paintDone, chart, strip · statement, 10 lines, 823 B |
| `hoverDay` | UI | 4378–4386 | 2661–2669 | Brush and hover interaction · function, 9 lines, 925 B |
| `editing` | UI | 4387 | 2670 | Brush and hover interaction · value, 1 line, 13 B |
| _3 statements_ | UI | 4388–4392 | 2671–2675 | Event wiring and start-up calls: undo, clearGhost · statement, 5 lines, 499 B |
| `FOCUS` | data | 4394 | 2677 | Default selected day per real season · object literal, 1 line, 64 B |
| _2 statements_ | UI | 4395–4396 | 2678–2679 | Event wiring and start-up calls: realList, typPlace · statement, 2 lines, 340 B |
| `loadSource` | UI | 4397–4404 | 2680–2687 | Load a season source / Pick season tab · function, 8 lines, 442 B |
| `renderSource` | UI | 4405–4421 | 2688–2704 | Load a season source / Pick season tab · function, 17 lines, 1521 B |
| _1 statement_ | UI | 4422 | 2705 | Top-level statement: data-real · statement, 1 line, 111 B |
| `LIVE_NOTE` | UI | 4424 | 2707 | Live-weather status text · value, 1 line, 119 B |
| `thisYear` | UI | 4425 | 2708 | Live-weather form state · value, 1 line, 36 B |
| _1 statement_ | UI | 4426 | 2709 | Top-level statement: liveYear · statement, 1 line, 121 B |
| `livePlaces` | UI | 4427 | 2710 | Live-weather form state · array literal, 1 line, 13 B |
| `liveMsg` | UI | 4428 | 2711 | Live-weather form state · function, 1 line, 95 B |
| `getJSON` | data | 4429–4433 | 2712–2716 | fetch with 20 s timeout; used for Open-Meteo requests · function, 5 lines, 257 B |
| `BLOCKED` | UI | 4434 | 2717 | Live-weather status text · value, 1 line, 143 B |
| _6 statements_ | UI | 4435–4475 | 2718–2758 | Event wiring and start-up calls: liveFind, liveQ, liveLoad, data-made, typLoad, typPlace ... · statement, 41 lines, 3428 B |
| `mode` | UI | 4479 | 2762 | Mode and panel-tab switching · value, 1 line, 13 B |
| `lastTab` | UI | 4480 | 2763 | Mode and panel-tab switching · object literal, 1 line, 86 B |
| `openTab` | UI | 4481–4487 | 2764–2770 | Mode and panel-tab switching · function, 7 lines, 331 B |
| `setMode` | UI | 4488–4507 | 2771–2790 | Mode and panel-tab switching · function, 20 lines, 2195 B |
| _3 statements_ | UI | 4508–4513 | 2791–2796 | Event wiring and start-up calls: data-mode, data-ptab · statement, 6 lines, 782 B |
| `store` | UI | 4516 | 2799 | localStorage helpers (fwp-panel, fwp-dock, fwp-guides) · function, 1 line, 152 B |
| `flags` | UI | 4517 | 2800 | localStorage helpers (fwp-panel, fwp-dock, fwp-guides) · function, 1 line, 82 B |
| `shut` | UI | 4518 | 2801 | Panel and dock open/closed state · value, 1 line, 23 B |
| `appEl` | UI | 4519 | 2802 | Panel and dock open/closed state · value, 1 line, 36 B |
| `panelShut` | UI | 4520 | 2803 | Panel and dock open/closed state · function, 1 line, 49 B |
| `setPanel` | UI | 4521–4523 | 2804–2806 | Panel and dock open/closed state · function, 3 lines, 345 B |
| _1 statement_ | UI | 4524 | 2807 | Top-level statement: pToggle · statement, 1 line, 47 B |
| `setDock` | UI | 4525 | 2808 | Panel and dock open/closed state · function, 1 line, 208 B |
| _5 statements_ | UI | 4526–4531 | 2809–2814 | Event wiring and start-up calls: dToggle, qEt, et, qGrow, grow, qSweep ... · statement, 6 lines, 327 B |
| `syncUI` | UI | 4532–4538 | 2815–2821 | Polls every 150 ms to mirror control values · function, 7 lines, 755 B |
| _2 statements_ | UI | 4539 | 2822 | Event wiring and start-up calls · statement, 1 line, 101 B |
| `tipEl` | UI | 4541 | 2824 | Tooltip · value, 1 line, 14 B |
| `tip` | UI | 4542–4543 | 2825–2826 | Tooltip · function, 2 lines, 281 B |
| `untip` | UI | 4544 | 2827 | Tooltip · function, 1 line, 36 B |
| _1 statement_ | UI | 4545 | 2828 | Top-level statement · statement, 1 line, 45 B |
| `GLOSS` | UI | 4547–4561 | 2830–2844 | Glossary text for [data-term] tooltips · object literal, 15 lines, 2248 B |
| `gtip` | UI | 4562 | 2845 | Glossary tooltip · function, 1 line, 159 B |
| `gT`, `gEl` | UI | 4563 | 2846 | Glossary tooltip · 2 declarations, 1 line, 12 B |
| _5 statements_ | UI | 4564–4572 | 2847–2855 | Event wiring and start-up calls: data-term, data-metric, data-pane · statement, 9 lines, 1215 B |
| `ABOUT` | UI | 4574 | 2857 | About section HTML (credits, licences, not-official notice) · value, 1 line, 3041 B |
| _2 statements_ | UI | 4575–4576 | 2858–2859 | Event wiring and start-up calls: data-pane · statement, 2 lines, 194 B |
| `dlg` | UI | 4578 | 2861 | How-to-use dialog per mode · value, 1 line, 17 B |
| `seenGuide` | UI | 4579 | 2862 | How-to-use dialog per mode · value, 1 line, 29 B |
| `showGuide` | UI | 4580–4585 | 2863–2868 | How-to-use dialog per mode · function, 6 lines, 442 B |
| `autoGuide` | UI | 4586 | 2869 | How-to-use dialog per mode · function, 1 line, 53 B |
| _1 statement_ | UI | 4587 | 2870 | Top-level statement: helpBtn · statement, 1 line, 41 B |
| `closeGuide` | UI | 4588 | 2871 | How-to-use dialog per mode · function, 1 line, 75 B |
| _3 statements_ | UI | 4589–4591 | 2872–2874 | Event wiring and start-up calls: guideX, guideOk, data-goto · statement, 3 lines, 238 B |
| `floor` | renderer | 4594–4791 | 2877–3074 | Module: Season forest-floor pixel scene (canvas 2D); members below · IIFE value, 198 lines, 19 KB |
| `lab` | renderer | 4794–5031 | 3077–3314 | Module: Fire lab 3D hillside (three.js r128 + OrbitControls) and FBP panel; members below · IIFE value, 238 lines, 19 KB |
| `explore` | UI | 5034–5235 | 3317–3518 | Module: What drives what experiments (SVG charts); members below · IIFE value, 202 lines, 19 KB |
| `fmap` | renderer | 5243–5784 | 3526–4067 | Module: Fire map and Danger vs fires (canvas 2D); members below · IIFE value, 542 lines, 50 KB |
| _6 statements_ | UI | 5787–5791 | 4070–4074 | Event wiring and start-up calls: srcRole, chart · statement, 5 lines, 186 B |

### Module `floor` (Season scene)

Module-level declarations inside the module's IIFE. Nested function bodies are not listed.

| Name | Tag | EN lines | FR lines | Note |
|---|---|---|---|---|
| `cv`, `ctx` | renderer | 4595 | 2878 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 2 declarations, 1 line, 42 B |
| `H` | renderer | 4596 | 2879 | Pixel scene: canvas, palette, layout, procedural trees and terrain · value, 1 line, 5 B |
| `W`, `img`, `px32`, `pal`, `raf`, `sm`, `lastT`, `lastDraw` | renderer | 4596 | 2879 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 8 declarations, 1 line, 59 B |
| `pk` | renderer | 4598 | 2881 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 61 B |
| `WHITEHOT`, `DEEP`, `SPLASH` | renderer | 4599 | 2882 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 3 declarations, 1 line, 58 B |
| `palette` | renderer | 4600 | 2883 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 432 B |
| `size` | renderer | 4601 | 2884 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 279 B |
| `hs` | renderer | 4603 | 2886 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 77 B |
| `far`, `mid`, `TREES`, `TUFTS`, `CRACKS`, `BOLT` | renderer | 4604 | 2887 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 6 declarations, 1 line, 48 B |
| `build` | renderer | 4605–4620 | 2888–2903 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 16 lines, 1542 B |
| `DEER` | renderer | 4622–4623 | 2905–2906 | Pixel sprite data · array literal, 2 lines, 225 B |
| `BAY`, `dith` | renderer | 4624 | 2907 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 2 declarations, 1 line, 80 B |
| `place` | renderer | 4625 | 2908 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 122 B |
| `put` | renderer | 4626 | 2909 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 153 B |
| `rect` | renderer | 4627 | 2910 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 1 line, 81 B |
| `GY` | renderer | 4628 | 2911 | Pixel scene: canvas, palette, layout, procedural trees and terrain · value, 1 line, 5 B |
| `tree` | renderer | 4630–4635 | 2913–2918 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 6 lines, 384 B |
| `ASPEN_BARK`, `ASPEN_MARK` | renderer | 4637 | 2920 | Pixel scene: canvas, palette, layout, procedural trees and terrain · 2 declarations, 1 line, 48 B |
| `aspen` | renderer | 4638–4643 | 2921–2926 | Pixel scene: canvas, palette, layout, procedural trees and terrain · function, 6 lines, 432 B |
| `draw` | renderer | 4644–4785 | 2927–3068 | Main frame: sky, trees, fuel layers, flames, smoke, rain · function, 142 lines, 14 KB |
| `wake` | renderer | 4786 | 3069 | Starts the animation loop (called by setMode) · function, 1 line, 64 B |
| _4 statements_ | renderer | 4787–4790 | 3070–3073 | Event wiring and start-up calls · statement, 4 lines, 142 B |

### Module `lab` (Fire lab)

Module-level declarations inside the module's IIFE. Nested function bodies are not listed.

| Name | Tag | EN lines | FR lines | Note |
|---|---|---|---|---|
| `FUELS` | data | 4795 | 3078 | FBP fuel types and names · array literal, 1 line, 559 B |
| `FT` | data | 4796 | 3079 | Fire type labels (surface, intermittent crown, crown) · object literal, 1 line, 54 B |
| _1 statement_ | UI | 4797 | 3080 | Top-level statement: fuel · statement, 1 line, 120 B |
| `st`, `ovr` | UI | 4798 | 3081 | Lab inputs (fuel, curing, slope, wind dir, elapsed time) and overrides · 2 declarations, 1 line, 76 B |
| `res`, `E`, `growing` | UI | 4799 | 3082 | Last FBP result, ellipse scale, grow animation handle · 3 declarations, 1 line, 22 B |
| `dayv` | engine | 4800 | 3083 | Inputs from the selected Season day, with overrides · function, 1 line, 69 B |
| `eff` | engine | 4801 | 3084 | Inputs from the selected Season day, with overrides · function, 1 line, 37 B |
| `run` | engine | 4802 | 3085 | Calls CF.fbp for the lab inputs · function, 1 line, 239 B |
| `update` | UI | 4803–4814 | 3086–3097 | Lab panel · function, 12 lines, 614 B |
| `labels` | UI | 4815–4824 | 3098–3107 | Lab panel · function, 10 lines, 926 B |
| `fuelList` | UI | 4825–4830 | 3108–3113 | Lab panel · function, 6 lines, 642 B |
| _2 statements_ | UI | 4831–4832 | 3114–3115 | Event wiring and start-up calls: fuelList, data-ptab · statement, 2 lines, 196 B |
| `pick` | UI | 4833 | 3116 | Lab panel · function, 1 line, 65 B |
| _4 statements_ | UI | 4834–4837 | 3117–3120 | Event wiring and start-up calls: fuel, useDay · statement, 4 lines, 468 B |
| `stopGrow` | UI | 4838 | 3121 | Lab panel · function, 1 line, 114 B |
| _1 statement_ | UI | 4839–4844 | 3122–3127 | Top-level statement: grow · statement, 6 lines, 356 B |
| `cv` | renderer | 4847 | 3130 | three.js renderer, scene objects, pools and per-fuel tree styles · value, 1 line, 17 B |
| `T`, `renderer`, `scene`, `camera`, `controls`, `need`, `raf`, `ok` | renderer | 4847 | 3130 | three.js renderer, scene objects, pools and per-fuel tree styles · 8 declarations, 1 line, 55 B |
| `tilt`, `tiles`, `trunks`, `crowns`, `logs`, `flames`, `smoke`, `embers`, `wind`, `glow`, `arrow`, `ign`, `G`, `trees`, `base`, `idle` | renderer | 4848 | 3131 | three.js renderer, scene objects, pools and per-fuel tree styles · 16 declarations, 1 line, 85 B |
| `MAXF`, `MAXS`, `MAXE`, `MAXW` | renderer | 4849 | 3132 | three.js renderer, scene objects, pools and per-fuel tree styles · 4 declarations, 1 line, 32 B |
| `init` | renderer | 4850–4894 | 3133–3177 | three.js scene setup · function, 45 lines, 5 KB |
| `s` | renderer | 4895 | 3178 | three.js renderer, scene objects, pools and per-fuel tree styles · function, 1 line, 9 B |
| `STYLE` | renderer | 4896 | 3179 | three.js renderer, scene objects, pools and per-fuel tree styles · object literal, 1 line, 115 B |
| `build` | renderer | 4897–4914 | 3180–3197 | three.js renderer, scene objects, pools and per-fuel tree styles · function, 18 lines, 1149 B |
| `ell` | renderer | 4915–4919 | 3198–3202 | Fire ellipse geometry from FBP output · function, 5 lines, 310 B |
| `rOf` | renderer | 4920 | 3203 | Fire ellipse geometry from FBP output · function, 1 line, 151 B |
| `ver`, `drawnV`, `K`, `live`, `ringIdx`, `litT` | renderer | 4923 | 3206 | three.js renderer, scene objects, pools and per-fuel tree styles · 6 declarations, 1 line, 44 B |
| `frame` | renderer | 4924–5028 | 3207–3311 | three.js animation frame: fire spread, flames, smoke, embers · function, 105 lines, 8 KB |
| `wake` | renderer | 5029 | 3312 | Module entry: init + start animation loop · function, 1 line, 69 B |
| _1 statement_ | UI | 5030 | 3313 | Module's public API (return) · statement, 1 line, 163 B |

### Module `explore` (What drives what)

Module-level declarations inside the module's IIFE. Nested function bodies are not listed.

| Name | Tag | EN lines | FR lines | Note |
|---|---|---|---|---|
| `svg` | renderer | 5035 | 3318 | SVG chart drawing · value, 1 line, 16 B |
| `FNAME` | data | 5036 | 3319 | Fuel names / default fuel set · value, 1 line, 69 B |
| `SET6` | data | 5037 | 3320 | Fuel names / default fuel set · array literal, 1 line, 42 B |
| `P` | UI | 5038 | 3321 | Experiment inputs · object literal, 1 line, 62 B |
| `SPEC` | UI | 5039–5047 | 3322–3330 | Slider specs per input · object literal, 9 lines, 492 B |
| `DAMP` | engine | 5048 | 3331 | Fixed weather for the rain experiments · object literal, 1 line, 27 B |
| `after` | engine | 5049 | 3332 | Experiment maths (calls CF.ffmc / dmc / dc / fbp) · function, 1 line, 144 B |
| `rainPct` | engine | 5050 | 3333 | Experiment maths (calls CF.ffmc / dmc / dc / fbp) · function, 1 line, 86 B |
| `ros` | engine | 5051 | 3334 | Experiment maths (calls CF.ffmc / dmc / dc / fbp) · function, 1 line, 142 B |
| `x2` | UI | 5052 | 3335 | Formatting helper · function, 1 line, 44 B |
| `TOPICS` | engine | 5053–5097 | 3336–3380 | Experiment definitions: curve functions, axes and text · array literal, 45 lines, 6 KB |
| `fuelSet` | engine | 5098 | 3381 | Experiment maths (calls CF.ffmc / dmc / dc / fbp) · function, 1 line, 60 B |
| `topic`, `sweeping`, `cache`, `trail`, `drawT` | UI | 5099 | 3382 | Topic picker, controls, sweep animation and pointer reading · 5 declarations, 1 line, 64 B |
| `drawIn` | renderer | 5101 | 3384 | SVG chart drawing · function, 1 line, 200 B |
| _2 statements_ | UI | 5104–5105 | 3387–3388 | Event wiring and start-up calls: exList, data-q · statement, 2 lines, 283 B |
| `ctlHtml` | UI | 5106–5110 | 3389–3393 | Topic picker, controls, sweep animation and pointer reading · function, 5 lines, 643 B |
| `buildCtls` | UI | 5111–5116 | 3394–3399 | Topic picker, controls, sweep animation and pointer reading · function, 6 lines, 405 B |
| `syncCtls` | UI | 5117 | 3400 | Topic picker, controls, sweep animation and pointer reading · function, 1 line, 131 B |
| `pickTopic` | UI | 5118–5123 | 3401–3406 | Topic picker, controls, sweep animation and pointer reading · function, 6 lines, 329 B |
| `M` | renderer | 5126 | 3409 | SVG chart drawing · object literal, 1 line, 23 B |
| `txt` | renderer | 5127 | 3410 | SVG chart drawing · function, 1 line, 313 B |
| `frame` | renderer | 5128 | 3411 | SVG chart drawing · function, 1 line, 181 B |
| `axes` | renderer | 5129–5138 | 3412–3421 | SVG chart drawing · function, 10 lines, 850 B |
| `nice` | renderer | 5139 | 3422 | SVG chart drawing · function, 1 line, 196 B |
| `lineData` | engine | 5140–5146 | 3423–3429 | Experiment maths (calls CF.ffmc / dmc / dc / fbp) · function, 7 lines, 411 B |
| `drawLine` | renderer | 5147–5169 | 3430–3452 | SVG chart drawing · function, 23 lines, 2513 B |
| `ramp` | renderer | 5170 | 3453 | SVG chart drawing · value, 1 line, 9 B |
| _1 statement_ | UI | 5171 | 3454 | Top-level statement · statement, 1 line, 48 B |
| `rampOf` | renderer | 5172 | 3455 | SVG chart drawing · function, 1 line, 71 B |
| `rampColor` | renderer | 5173 | 3456 | SVG chart drawing · function, 1 line, 185 B |
| `drawHeat` | renderer | 5174–5200 | 3457–3483 | SVG chart drawing · function, 27 lines, 2667 B |
| `render` | renderer | 5201–5207 | 3484–3490 | SVG chart drawing · function, 7 lines, 338 B |
| `down` | UI | 5210 | 3493 | Topic picker, controls, sweep animation and pointer reading · value, 1 line, 10 B |
| `at` | UI | 5211–5214 | 3494–3497 | Topic picker, controls, sweep animation and pointer reading · function, 4 lines, 484 B |
| _4 statements_ | UI | 5215–5217 | 3498–3500 | Event wiring and start-up calls · statement, 3 lines, 269 B |
| `stopSweep` | UI | 5220 | 3503 | Topic picker, controls, sweep animation and pointer reading · function, 1 line, 122 B |
| _3 statements_ | UI | 5221–5232 | 3504–3515 | Event wiring and start-up calls: exSweep, exLoad · statement, 12 lines, 805 B |
| `wake` | UI | 5233 | 3516 | Topic picker, controls, sweep animation and pointer reading · function, 1 line, 207 B |
| _1 statement_ | UI | 5234 | 3517 | Module's public API (return) · statement, 1 line, 14 B |

### Module `fmap` (Fire map, Danger vs fires)

Module-level declarations inside the module's IIFE. Nested function bodies are not listed.

| Name | Tag | EN lines | FR lines | Note |
|---|---|---|---|---|
| `FI`, `V`, `HS`, `D2R` | data | 5244 | 3527 | Aliases of bundled data / province and cause labels · 4 declarations, 1 line, 46 B |
| `PROV` | data | 5245 | 3528 | Aliases of bundled data / province and cause labels · object literal, 1 line, 260 B |
| `CAUSE` | data | 5246 | 3529 | Aliases of bundled data / province and cause labels · object literal, 1 line, 49 B |
| `Y`, `DOY0`, `ND` | data | 5247 | 3530 | Map dataset calendar (2026, Apr 1 = day 91, 183 days) · 3 declarations, 1 line, 19 B |
| `dayLabel` | UI | 5248 | 3531 | Map day label · function, 1 line, 112 B |
| `hash` | renderer | 5249 | 3532 | Base map paths and extent · function, 1 line, 101 B |
| `p1`, `p2`, `p0`, `L0`, `RE` | renderer | 5251 | 3534 | Lambert conformal conic projection · 5 declarations, 1 line, 58 B |
| `NN` | renderer | 5252 | 3535 | Lambert conformal conic projection · value, 1 line, 98 B |
| `FF`, `R0` | renderer | 5253 | 3536 | Lambert conformal conic projection · 2 declarations, 1 line, 99 B |
| `proj` | renderer | 5254 | 3537 | Lambert conformal conic projection · function, 1 line, 142 B |
| `ring` | renderer | 5257 | 3540 | Base map paths and extent · function, 1 line, 118 B |
| `provPaths` | renderer | 5258 | 3541 | Base map paths and extent · value, 1 line, 83 B |
| `otherPath` | renderer | 5259 | 3542 | Base map paths and extent · value, 1 line, 22 B |
| _1 statement_ | UI | 5259 | 3542 | Top-level statement · statement, 1 line, 38 B |
| `lakePath` | renderer | 5260 | 3543 | Base map paths and extent · value, 1 line, 21 B |
| _1 statement_ | UI | 5260 | 3543 | Top-level statement · statement, 1 line, 37 B |
| `CAN` | renderer | 5261 | 3544 | Base map paths and extent · object literal, 1 line, 39 B |
| `fires` | data | 5264 | 3547 | Reported fires projected to map km · value, 1 line, 144 B |
| `N`, `X`, `Yc`, `F1`, `L1`, `CI`, `RT`, `FL`, `ready` | data | 5267 | 3550 | Decoded hotspot arrays · 9 declarations, 1 line, 27 B |
| `dg` | UI | 5268 | 3551 | Is Danger mode active · function, 1 line, 22 B |
| `FW`, `FNC` | data | 5270 | 3553 | FWI grid decode and lookup · 2 declarations, 1 line, 25 B |
| `FWV` | data | 5270 | 3553 | Decoded FWI grid bytes / decode failure fallback · value, 1 line, 8 B |
| `unpack` | data | 5272 | 3555 | FWI grid decode and lookup · function, 1 line, 206 B |
| `unpackFail` | data | 5273 | 3556 | FWI grid decode and lookup · value, 1 line, 38 B |
| `failed` | data | 5273 | 3556 | Decoded FWI grid bytes / decode failure fallback · function, 1 line, 51 B |
| _1 statement_ | data | 5274 | 3557 | Top-level statement · statement, 1 line, 119 B |
| `fwCell` | data | 5275 | 3558 | FWI grid decode and lookup · function, 1 line, 129 B |
| `fwAt` | data | 5276 | 3559 | FWI grid decode and lookup · function, 1 line, 70 B |
| `fcls` | engine | 5277 | 3560 | FWI value to danger class (grid) · function, 1 line, 47 B |
| `DGN` | UI | 5278 | 3561 | Danger class names · array literal, 1 line, 51 B |
| `dgShare`, `dgNew` | engine | 5280 | 3563 | Danger vs fires statistics per day · 2 declarations, 1 line, 18 B |
| `dgReady` | engine | 5280 | 3563 | Danger statistics ready flag · value, 1 line, 13 B |
| `dgStats` | engine | 5281–5284 | 3564–3567 | Danger vs fires statistics per day · function, 4 lines, 391 B |
| `CC`, `REP` | data | 5285 | 3568 | Hotspot decode: roots, sizes, daily new area, active counts · 2 declarations, 1 line, 58 B |
| `nc`, `RX`, `RY`, `SZ`, `CF`, `CL` | data | 5286 | 3569 | Hotspot decode: roots, sizes, daily new area, active counts · 6 declarations, 1 line, 128 B |
| _1 statement_ | data | 5287 | 3570 | Top-level statement · statement, 1 line, 87 B |
| `newKm`, `cumKm`, `activeN`, `pulses`, `cellAt`, `starts`, `BB` | data | 5288 | 3571 | Hotspot decode: roots, sizes, daily new area, active counts · 7 declarations, 1 line, 151 B |
| `load` | data | 5289–5334 | 3572–3617 | Hotspot decode: roots, sizes, daily new area, active counts · function, 46 lines, 4 KB |
| _1 statement_ | data | 5335 | 3618 | Top-level statement · statement, 1 line, 36 B |
| `view`, `base`, `fx`, `bctx`, `fctx` | renderer | 5337 | 3620 | Map canvases, view transform, caches, palette and drawing passes · 5 declarations, 1 line, 97 B |
| `land`, `lctx` | renderer | 5338 | 3621 | Map canvases, view transform, caches, palette and drawing passes · 2 declarations, 1 line, 89 B |
| `dgIdx`, `basePx`, `landIdx`, `cntA`, `pal`, `B`, `vw`, `vh`, `dpr`, `bw`, `bh`, `img`, `landPix`, `prio`, `landKey` | renderer | 5339 | 3622 | Map canvases, view transform, caches, palette and drawing passes · 15 declarations, 1 line, 113 B |
| `cx`, `cy`, `s`, `kz`, `kzFit`, `B0` | renderer | 5340 | 3623 | Map canvases, view transform, caches, palette and drawing passes · 6 declarations, 1 line, 30 B |
| `day`, `playing`, `speed`, `raf`, `last`, `sel`, `hover`, `lastTd`, `selComp`, `hovComp`, `selMask` | UI | 5341 | 3624 | Map playback and selection state · 11 declarations, 1 line, 97 B |
| `PDUR`, `SDUR`, `events` | renderer | 5343 | 3626 | Map canvases, view transform, caches, palette and drawing passes · 3 declarations, 1 line, 32 B |
| `strikes` | renderer | 5343 | 3626 | Map canvases, view transform, caches, palette and drawing passes · array literal, 1 line, 10 B |
| `opt` | UI | 5344 | 3627 | Animation toggles / pointer gesture state · object literal, 1 line, 46 B |
| `palette` | renderer | 5345–5353 | 3628–3636 | Map canvases, view transform, caches, palette and drawing passes · function, 9 lines, 840 B |
| `steps`, `at` | renderer | 5355 | 3638 | Map canvases, view transform, caches, palette and drawing passes · 2 declarations, 1 line, 122 B |
| `EMB`, `HOT`, `RED` | renderer | 5356 | 3639 | Map canvases, view transform, caches, palette and drawing passes · 3 declarations, 1 line, 48 B |
| `NEW`, `LIVE`, `DGLIVE`, `DGNEW`, `DGOLD` | renderer | 5357 | 3640 | Map canvases, view transform, caches, palette and drawing passes · 5 declarations, 1 line, 123 B |
| `size` | renderer | 5360–5368 | 3643–3651 | Map canvases, view transform, caches, palette and drawing passes · function, 9 lines, 587 B |
| `KZMIN` | renderer | 5370 | 3653 | Map canvases, view transform, caches, palette and drawing passes · value, 1 line, 10 B |
| `geom` | renderer | 5371–5377 | 3654–3660 | Map canvases, view transform, caches, palette and drawing passes · function, 7 lines, 381 B |
| `origin` | renderer | 5379 | 3662 | Map canvases, view transform, caches, palette and drawing passes · function, 1 line, 138 B |
| `drawLand` | renderer | 5380–5398 | 3663–3681 | Map canvases, view transform, caches, palette and drawing passes · function, 19 lines, 1383 B |
| `scaleKey`, `hotK`, `dgKey`, `hotC` | renderer | 5400 | 3683 | Map canvases, view transform, caches, palette and drawing passes · 4 declarations, 1 line, 33 B |
| `hotN`, `evA` | renderer | 5400 | 3683 | Map canvases, view transform, caches, palette and drawing passes · 2 declarations, 1 line, 48 B |
| `drawBase` | renderer | 5401–5451 | 3684–3734 | Map canvases, view transform, caches, palette and drawing passes · function, 51 lines, 3904 B |
| `lifts` | renderer | 5454–5466 | 3737–3749 | Map canvases, view transform, caches, palette and drawing passes · function, 13 lines, 1235 B |
| `glowC` | renderer | 5467 | 3750 | Map canvases, view transform, caches, palette and drawing passes · value, 1 line, 10 B |
| `glowSprite` | renderer | 5468–5469 | 3751–3752 | Map canvases, view transform, caches, palette and drawing passes · function, 2 lines, 364 B |
| `drawFx` | renderer | 5470–5496 | 3753–3779 | Map canvases, view transform, caches, palette and drawing passes · function, 27 lines, 2449 B |
| `outline` | renderer | 5497–5506 | 3780–3789 | Map canvases, view transform, caches, palette and drawing passes · function, 10 lines, 706 B |
| `statCache` | engine | 5508 | 3791 | Statistics for a selected fire complex · value, 1 line, 19 B |
| `compStats` | engine | 5509–5511 | 3792–3794 | Statistics for a selected fire complex · function, 3 lines, 315 B |
| `tier` | renderer | 5513 | 3796 | Map canvases, view transform, caches, palette and drawing passes · function, 1 line, 24 B |
| `TREE` | renderer | 5516 | 3799 | Map canvases, view transform, caches, palette and drawing passes · array literal, 1 line, 52 B |
| `scenery` | renderer | 5517–5548 | 3800–3831 | Map canvases, view transform, caches, palette and drawing passes · function, 32 lines, 3691 B |
| `FC` | renderer | 5550 | 3833 | Map canvases, view transform, caches, palette and drawing passes · array literal, 1 line, 76 B |
| `flames` | renderer | 5551–5564 | 3834–3847 | Map canvases, view transform, caches, palette and drawing passes · function, 14 lines, 1186 B |
| `smoke` | renderer | 5566–5573 | 3849–3856 | Map canvases, view transform, caches, palette and drawing passes · function, 8 lines, 793 B |
| `ignitions` | renderer | 5576–5587 | 3859–3870 | Map canvases, view transform, caches, palette and drawing passes · function, 12 lines, 1094 B |
| `glint` | renderer | 5589–5596 | 3872–3879 | Map canvases, view transform, caches, palette and drawing passes · function, 8 lines, 711 B |
| `bolt` | renderer | 5597–5623 | 3880–3906 | Map canvases, view transform, caches, palette and drawing passes · function, 27 lines, 2972 B |
| `frame` | renderer | 5624–5634 | 3907–3917 | Map canvases, view transform, caches, palette and drawing passes · function, 11 lines, 608 B |
| `hudKey` | UI | 5637 | 3920 | Map HUD and Danger panel · value, 1 line, 9 B |
| `renderHud` | UI | 5638–5648 | 3921–3931 | Map HUD and Danger panel · function, 11 lines, 1005 B |
| `segs` | UI | 5650–5651 | 3933–3934 | Map HUD and Danger panel · function, 2 lines, 270 B |
| `pct` | UI | 5652 | 3935 | Map HUD and Danger panel · function, 1 line, 48 B |
| `dgLastD` | UI | 5653 | 3936 | Map HUD and Danger panel · value, 1 line, 10 B |
| `renderDgPanel` | UI | 5654–5661 | 3937–3944 | Map HUD and Danger panel · function, 8 lines, 1192 B |
| `tl` | renderer | 5663 | 3946 | Map canvases, view transform, caches, palette and drawing passes · value, 1 line, 13 B |
| `tlKey`, `tlMove` | renderer | 5663 | 3946 | Map canvases, view transform, caches, palette and drawing passes · 2 declarations, 1 line, 19 B |
| `renderTl` | renderer | 5664–5683 | 3947–3966 | Map canvases, view transform, caches, palette and drawing passes · function, 20 lines, 2890 B |
| `scrub` | UI | 5684 | 3967 | Map controls, zoom, pan, pick and info cards · value, 1 line, 11 B |
| `seek` | UI | 5685 | 3968 | Map controls, zoom, pan, pick and info cards · function, 1 line, 163 B |
| _5 statements_ | UI | 5686–5692 | 3969–3975 | Event wiring and start-up calls · statement, 7 lines, 1093 B |
| `setPlay` | UI | 5693 | 3976 | Map controls, zoom, pan, pick and info cards · function, 1 line, 143 B |
| _3 statements_ | UI | 5694–5696 | 3977–3979 | Event wiring and start-up calls: mapPlay, mapPrev, mapNext · statement, 3 lines, 256 B |
| `SPEEDS` | UI | 5697 | 3980 | Map controls, zoom, pan, pick and info cards · array literal, 1 line, 16 B |
| _5 statements_ | UI | 5698–5700 | 3981–3983 | Event wiring and start-up calls: mapSpeed, dgOpt_pulse, dgOpt_fires · statement, 3 lines, 433 B |
| `setSpot` | UI | 5702 | 3985 | Map controls, zoom, pan, pick and info cards · function, 1 line, 175 B |
| _5 statements_ | UI | 5703–5704 | 3986–3987 | Event wiring and start-up calls: mapSpot, dgOpt_spot, dgOpt_pulse, mapOpt_pulse · statement, 2 lines, 250 B |
| `zoomAt` | UI | 5707 | 3990 | Map controls, zoom, pan, pick and info cards · function, 1 line, 150 B |
| _1 statement_ | UI | 5708 | 3991 | Top-level statement · statement, 1 line, 191 B |
| `ptrs` | UI | 5709 | 3992 | Map controls, zoom, pan, pick and info cards · value, 1 line, 14 B |
| `moved`, `pinch` | UI | 5709 | 3992 | Animation toggles / pointer gesture state · 2 declarations, 1 line, 17 B |
| _2 statements_ | UI | 5710–5717 | 3993–4000 | Event wiring and start-up calls · statement, 8 lines, 709 B |
| `up` | UI | 5718 | 4001 | Map controls, zoom, pan, pick and info cards · function, 1 line, 135 B |
| _6 statements_ | UI | 5719–5723 | 4002–4006 | Event wiring and start-up calls: mapZin, mapZout, mapFit · statement, 5 lines, 361 B |
| `flyToArea` | UI | 5726–5731 | 4009–4014 | Map controls, zoom, pan, pick and info cards · function, 6 lines, 596 B |
| `flyTo` | UI | 5732–5734 | 4015–4017 | Map controls, zoom, pan, pick and info cards · function, 3 lines, 346 B |
| `pick` | UI | 5737–5750 | 4020–4033 | Map controls, zoom, pan, pick and info cards · function, 14 lines, 1414 B |
| `card` | UI | 5751–5760 | 4034–4043 | Map controls, zoom, pan, pick and info cards · function, 10 lines, 815 B |
| `areaCard` | UI | 5761–5771 | 4044–4054 | Map controls, zoom, pan, pick and info cards · function, 11 lines, 1145 B |
| `top` | data | 5774 | 4057 | Largest fires list · value, 1 line, 52 B |
| `BIG` | data | 5775 | 4058 | Largest reported fire · value, 1 line, 10 B |
| _4 statements_ | UI | 5776–5780 | 4059–4063 | Event wiring and start-up calls: mapTop, data-fire, mapTotals · statement, 5 lines, 827 B |
| `wake` | UI | 5781 | 4064 | Module entry · function, 1 line, 96 B |
| _2 statements_ | UI | 5782–5783 | 4065–4066 | Event wiring and start-up calls · statement, 2 lines, 242 B |

## External requests

| Where | Request | When | Tag | Migration |
|---|---|---|---|---|
| Lines 4–6 | `fonts.googleapis.com` stylesheet, `fonts.gstatic.com` font files (Pixelify Sans, IBM Plex Sans, IBM Plex Mono) | Page load | UI | Self-host with Fontsource; no third-party request |
| Line 2337 | `cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js` (SRI) | Page load | renderer | npm `three` |
| Line 2338 | `cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js` (SRI) | Page load | renderer | npm `three` (examples/jsm) |
| EN 4439, FR 2722 | `geocoding-api.open-meteo.com/v1/search` (place search, `language=en` or `fr`) via `getJSON` | Live weather: Find | data | `src/data/live.ts` |
| EN 4453, FR 2736 | `archive-api.open-meteo.com/v1/archive` (hourly T, RH, wind, precipitation, Mar 31 to Sep 30) via `getJSON` | Live weather: Load | data | `src/data/live.ts` |

No other network calls: all `fetch` use goes through `getJSON`. Links in the About text and credits (cwfis.cfs.nrcan.gc.ca, open-meteo.com, climate.weather.gc.ca, naturalearthdata.com, github.com/cffdrs/cffdrs_ts, creativecommons.org, open.canada.ca, threejs.org, fonts.google.com) are plain hyperlinks, not requests.

Browser storage, not requests: `localStorage` keys `fwp-lang`, `fwp-panel`, `fwp-dock`, `fwp-guides`.

## Coverage check

| Check | Result |
|---|---|
| Top-level statements in both scripts (directives and the two wrapper IIFEs excluded, consecutive statements grouped) | 667 |
| Rows in this inventory (EN copy plus shared) | 338 |
| FR rows paired to an EN row | 329 of 331 |
| FR-only rows (listed in App core with an FR line only) | 2: `dn`, `MLAB` |
| Rows by tag | engine 40, data 37, renderer 110, UI 151 |
| FR rows + EN/shared rows add up to all statements | 331 + 336 = 667 (expected 667) |
| Rows tagged by module default instead of an explicit entry | 0 |
| Untagged rows | 0 (every row's tag is one of the four) |
