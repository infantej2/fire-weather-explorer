# How accessibility and the phone layout are checked

Date: 2026-12-05 · Issues: #11, #32

Chunk 10 audits the whole app with axe, a layout check at three widths and a keyboard check. Before any change, the app's axe findings were exactly legacy's: every finding was inherited.

## Fixed here (no change to the look)

| Finding                                                                              | Fix                                                                                                                                                                      |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `aria-required-children` (critical): the panel's tab list also held the panel toggle | The tabs sit in their own `role="tablist"` wrapper with `display: contents` (`src/styles/a11y.css`), so legacy's layout of `.tabs` is unchanged                          |
| `label-content-name-mismatch`: `#langBtn`, `#play`, `#mapSpeed`                      | The language button's name is now "FR, Français" / "EN, English". Play and the map speed keep their visible text as their name; the old label becomes `aria-description` |
| `scrollable-region-focusable`: `#pbody` on Season's Codes tab                        | `#pbody` is in the Tab order (`tabindex="0"`) so it can be scrolled from the keyboard                                                                                    |
| `label` (critical, below 1000 px only): Fire lab's quick-bar time slider `#qEt`      | Its label word is hidden at that width, so the slider gets `aria-label`                                                                                                  |

There are also two keyboard additions, neither of them in legacy:

- **The map:** arrows pan an eighth of the view, + and − zoom about the centre, and 0 fits Canada.
- **The Fire lab hillside:** arrows turn and tilt it, and + and − zoom, within the same limits as dragging.

Both canvases are in the Tab order, with `role="img"`, their existing label and the keys as `aria-description` (EN and FR). A view that uses an arrow key marks the event as handled, and the global ← / → day stepping skips it. Everywhere else, ← and → still step the day.

## Left for #32 (they change the look: mockup first)

- **Colour contrast:** white text on orange, green and blue (hot buttons, the FWI pill, the danger cell, the source kind badges): 2.5 to 4.0:1 against the 4.5:1 AA asks.
- **Phone, French, panel closed:** in What drives what, the long question title pushes the stage bar's Sweep button past the stage bar's clipped edge.

Each test keeps a `TRACKED` list for these. The findings are still scanned and printed, but they don't fail the test. #32 empties the list.

## The checks

- **`e2e/a11y-axe.spec.ts`:** runs axe (`@axe-core/playwright`) at 1440×900, 900×1000 and 390×844, light and dark, English and French. That's 12 runs of 19 scans each:
  - the first-visit guide;
  - every panel tab of every mode;
  - each mode with the panel closed;
  - the map with a fire's card open.

  _Pass:_ no serious or critical finding outside `TRACKED`.

- **`e2e/layout.spec.ts`:** at the same three widths, EN and FR, in every mode, with the panel open and closed.
  - _Against legacy:_ the header, stage, panel, timeline and every control, canvas and SVG with an id are at the same position and size, within 1 px. Legacy hides the Live weather option when it can't reach Open-Meteo, as in these offline tests; the app always shows it, so it is set aside while comparing.
  - _On its own:_
    - no sideways scrolling;
    - header, stage and panel visible and not overlapping;
    - no control past the page's edge, unless it sits in a strip that scrolls sideways (the panel's tab strip does on a phone);
    - no control covered by another element once scrolled to;
    - no button text cut off.

  It waits for the panel's slide to end before measuring. A 200 px-wide panel toggle makes it fail.

- **`e2e/keyboard.spec.ts`:**
  - At each width, it presses Tab from the top of the page until focus comes round again, in every mode and panel tab and with the panel closed. _Pass:_ every visible, enabled control (native controls, ARIA widgets and elements with `tabindex`) is reached, and each shows an outline or box shadow while focused. Giving the map's Fit button `tabindex="-1"` makes it fail.
  - A second test works the controls by keyboard: a mode button, the guide, a slider, the fuel select, a panel tab, the panel toggle, Play/Pause with Space, ← / → for the day, and a What drives what question.
  - A third test focuses the map and the hillside, presses arrows and + / −, and requires each key to change more than 5 % of the view's pixels. It also requires two frames without a key to differ by less than 5 % (on the shared fake clock), and the day not to move.

## Not in this chunk

- **Target size** (WCAG 2.2's 24 px minimum) is not among axe's serious or critical rules, and some small legacy buttons would fail it. Enlarging them is a design change for a later issue.
- **The tab strips** have the ARIA roles but not arrow-key movement between tabs: each tab stays a Tab stop, as in legacy.
