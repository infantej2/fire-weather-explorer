# How Fire map is checked against legacy

Date: 2026-12-04 · Issue: #10

Fire map and Danger vs fires share one legacy module, `fmap`. The first pull request (#26) ported Fire map; the second ports Danger vs fires and closes #10. Both modes use the same view, renderer, timeline and store: the mode decides what `drawBase`, `drawFx`, the hover tip and the timeline draw, as in legacy.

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

## Danger vs fires

`src/data/map/danger.ts` already ported `dgStats` value for value (above). The renderer now keeps the FWI grid itself and ports the danger branches of `drawBase` (class colours per FWI byte, the blend into the next day in sixths while playing, the spotlight's faded colours and 8-neighbour spread), the danger colours in `palette()` and the FWI hover tip. In this mode, as in legacy, the glow, flames, smoke, pixel forest and lightning are not drawn; pulses, jostling, picking and the card work as on Fire map.

`e2e/danger-numbers.spec.ts` opens both pages in Danger vs fires and clicks the timeline at Apr 1, May 10, Jul 12, Aug 29 and Sep 30. May 10 is the day the FWI service returned no map. For each date it requires exact text equality of:

- the date and the data line (on May 10: "no FWI map was published for this day");
- the day's three danger numbers and the class bar's segment widths;
- the tab's two bars (each segment's width and title), the summary and the table;
- the timeline's tip.

It then compares, on the start-up day, every heading, paragraph, table cell, label and key entry of the tab, and the Sources tab the same way. Legacy's markup is indented, so runs of ASCII white space count as one space there; non-breaking spaces still count. It compares two map tips: over rated land with no fire (the FWI line alone) and over a burning fire area (the FWI line, then the area's lines). It also compares the legend and the spotlight button's text and title. Last, it runs the same clicks on both pages to show the spotlight button and the boxes stay in step: the spotlight turns the fires back on, and the tab's pulse box is the same option as Fire map's. Everything runs in English and French.

`e2e/danger-shots.spec.ts` screenshots the whole stage with the Fire map method and tolerance unchanged. Its six cases:

- the start-up day at Fit Canada (light EN);
- May 10, the day with no map (dark FR);
- the spotlight on Aug 29 at Fit Canada, where each burning block also paints its eight neighbours (light EN);
- the spotlight three wheel steps in toward a large burning fire (dark EN);
- fires switched off, Jun 15 (light FR);
- playing: Play pressed on Jul 12 and eight frames drawn, so the map is 0.6 into a day and the next day's colours are blending in (dark EN).

Result: all six cases within 0.002 % of pixels (four at 0.000 %), so no looser tolerance and no masks were needed.

### Things specific to Danger vs fires

- **The grid is kept, not only its statistics.** The loader returns the grid and the statistics together, and the renderer reads the grid through its host. The FWI grid's cell index for each land block waits for the grid, which loads after the map. Legacy builds it in `drawLand`, from metadata it always has. The picture is the same once the grid is in.
- **The panel is computed, not patched.** Legacy rebuilt the tab's bars and table with `innerHTML` when the day changed. Here the tab renders from the store's day, with the same text. The table gets a `<tbody>`, which the browser also inserts in legacy.
