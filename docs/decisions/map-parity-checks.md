# How Fire map is checked against legacy

Date: 2026-12-04 · Issue: #10

Fire map and Danger vs fires share one legacy module, `fmap`. This first part ports Fire map. Danger vs fires follows in a second pull request that closes #10.

## Data: value for value

`src/data/map/areas.ts` ports the legacy `load()`: hotspot decode, hole-filling, block order, pulses, daily totals, bounding boxes and the reported-fire matching. `src/data/map/danger.ts` ports `dgStats`.

`npm run reference:map` (`scripts/capture-map-reference.mjs`) takes the legacy `fmap` source from its first line to the end of `load()` and runs it in a Node `vm` sandbox with the page's own data blocks, in both the English and the French copy. It fails if the two copies differ. It writes `src/data/map/__fixtures__/areas.json`:

- every daily total as numbers: km² newly seen, the running total, the areas with heat, each day's danger shares and the new area by class;
- every per-block and per-area array (positions, days, areas, pulse timing, roots, sizes, first and last days, causes, matched fires, bounding boxes), the pulses, the starts and the block index as SHA-256 digests.

`src/data/map/areas.test.ts` builds the same arrays from the app's data files and requires equal totals and equal digests, so a single changed value fails.

## Numbers on screen: five fixed dates

`e2e/map-numbers.spec.ts` opens `legacy/index.html` and the app side by side, switches both to Fire map with the mode button, and clicks the timeline at Apr 1, May 2, Jul 12, Aug 29 and Sep 30. For each date it requires exact text equality (`textContent`, so non-breaking spaces count) of:

- the date and the data line;
- the three totals: area seen so far, newly seen today, fire areas with heat;
- the day's danger numbers and the class bar's segment widths;
- the timeline's tip for that day.

It then compares the Map tab's totals and list of the 12 biggest fires, the card for the biggest fire (with its button to Season), the card for the fifth fire (no button), and the day each one moves the map to. Last, it finds a fire area under the pointer at the Fit Canada view and compares its hover tip and its card, and checks that clicking the sea closes the card. Everything runs in English and French. With a plain space in place of the French non-breaking space before `%`, the test fails.

## Play, pause and scrub

`e2e/map-play.spec.ts` runs the same steps on both pages: Play advances the days and Pause holds them, and dragging along the timeline moves the map to the day under the pointer. It also checks that pressing the timeline or an arrow stops playback, that the speed button cycles through 2, 4, 8 and 1 days per second, that Play at Sep 30 starts again from Apr 1, and that leaving the map stops playback. Because the steps pass on the legacy page too, the test describes legacy behaviour rather than a new design.

Test clicks aim a little past the middle of each day's slot on the timeline (0.8 of the slot). Legacy turns the pointer position into a fractional day, so a click at the exact middle can land on the day before after whole-pixel rounding. That happens on both pages alike.

## Picture

`e2e/map-shots.spec.ts` screenshots the whole stage on both pages: map, labels, totals, card and playback bar. It uses the Season method from `season-parity-checks.md` unchanged:

- the fake `requestAnimationFrame` clock (20 frames, two seconds, so the pulses and lightning strikes of the new day are under way);
- local fonts;
- the same tolerance: a channel off by more than 32/255 makes a pixel differ, and the test fails above 0.5 % of pixels;
- nothing masked;
- a guard that each case differs from the one before by more than 5 %.

The four cases are:

- the start-up day at Fit Canada (light EN);
- May 31 (dark FR);
- a close-up 10 wheel steps in toward a large fire burning on Jul 12 (light EN). At that zoom the pixel forest, snags, flames and smoke are drawn;
- Aug 29, two wheel steps in, with a burning fire area clicked, so its card and pulsing outline show (dark EN).

The point to zoom toward is found on the app by moving the pointer until the map shows the pointer cursor and the tip shows heat on the day. The same pointer events then go to both pages.

Result: all four cases within 0.002 % of pixels, so no looser tolerance and no masks were needed.

## Things specific to the map

- **The danger class bar shows on Fire map too.** Legacy forces it visible (`.dgbar { display: flex !important }`) in both map modes, so this part already loads the daily FWI grid, about 2 MB, after the hotspots, and computes the danger statistics. The danger numbers next to it stay hidden on Fire map, as in legacy.
- **Everything map-related loads on demand.** That covers the map's view, Map tab, Sources tab, both renderers, its strings and its data. The first load stays at about 382 KB of the 400 KB budget. Fire map's strings live in `src/i18n/map.{en,fr}.ts` and `map-sources.{en,fr}.json` rather than `en.ts`/`fr.ts` for that reason. `npm run bundle:check` now fails if the map's view, renderer or strings reach the first load.
- **Fly-to animations are not screenshotted.** Picking a fire from the list or "Zoom in here" animates the view with `performance.now()`, which the fake clock does not control. The tests compare those actions' text and day, not their picture.
