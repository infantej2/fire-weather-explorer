"""Build docs/legacy-inventory.md from rows.json (output of enum.mjs, grouped by statement).

Every top-level declaration and statement of the legacy app's inline scripts gets one tag:
engine, data, renderer or UI. Tags come from TAGS (explicit, by module and first name);
rows with no explicit entry fall back to the module default and are listed by --unmapped.
"""
import json, sys, difflib, hashlib, re

LEGACY = sys.argv[1]
ROWS = json.load(open(sys.argv[2]))
OUT = sys.argv[3]
ITEMS = json.load(open(sys.argv[2].replace("rows.json", "items.json")))
SRC = open(LEGACY, encoding="utf8").read()
LINES = SRC.split("\n")

E, D, R, U = "engine", "data", "renderer", "UI"

DEFAULT = {"": U, "floor": R, "lab": R, "explore": U, "fmap": R}

# (module, first declared name) -> (tag, note). Statement rows use key "#stmt".
T = {}
def tag(mod, names, t, note=""):
    for n in names.split():
        T[(mod, n)] = (t, note)

# ---- shared prologue (outside the per-language copies)
tag("", "CFFDRS", E, "Vendored cffdrs_ts bundle (commit 5c58ac9, GPL-3.0-or-later), exposes window.CFFDRS")
tag("", "MAPVEC", D, "Base map vectors: provinces, other land, lakes (Natural Earth), delta-encoded")
tag("", "HOTSPOTS", D, "2026 satellite hotspots, 78,470 points clustered into 5,271 roots, delta-encoded")
tag("", "FWIGRID", D, "Daily 2026 FWI grid, 354 x 305 cells x 183 days, gzip + base64 (decoded with DecompressionStream)")
tag("", "FIRES2026", D, "2026 reported fires: lat, lon, hectares, start day, cause, agency")
tag("", "LANG", U, "Language pick: #lang= hash, then localStorage fwp-lang, then browser language")

# ---- app core (inside each language copy)
c = ""
tag(c, "$", U, "getElementById shorthand")
tag(c, "CF", E, "Alias of window.CFFDRS")
tag(c, "reduce", U, "prefers-reduced-motion flag")
tag(c, "N", E, "Season length (183 days, Apr 1 to Sep 30) and month names")
tag(c, "YEAR", E, "Season year used for date maths")
tag(c, "dateOf doy", E, "Season day index to date / day of year")
tag(c, "label", U, "Day index to display label")
tag(c, "MADE_SITE", D, "Default site (lat, lon, elevation) for invented seasons")
tag(c, "SITE", E, "Current season's site")
tag(c, "CLASSES", E, "FWI danger class thresholds, names and colours")
tag(c, "cls", E, "FWI value to danger class")
tag(c, "f1 sgn num esc dist", U, "Formatting helper")
tag(c, "clamp", U, "Numeric clamp helper (used everywhere)")
tag(c, "css hex mix shade pack", R, "Colour helper (CSS variable, hex parse, mix, shade, pack to RGBA int)")
tag(c, "onResize onTheme", U, "ResizeObserver / colour-scheme listener helper")
tag(c, "days", U, "Shared app state: season days, computed series, edit snapshot, ghost line, selected day, metric, brush, undo stack, play timer")
tag(c, "REAL", D, "Bundled real past seasons (ERA5 via Open-Meteo): daily T, RH, wind, rain")
tag(c, "rng gauss r1", E, "Seeded random / Gaussian / rounding for season generators")
tag(c, "MADE", D, "Names of the invented seasons")
tag(c, "made", E, "Invented season generator")
tag(c, "NORMALS", D, "ECCC 1991-2020 climate normals per place, monthly")
tag(c, "MLEN monthPos interp", E, "Monthly-normal interpolation helpers")
tag(c, "typical", E, "Typical season generator from climate normals")
tag(c, "real", D, "Expands a REAL entry into day objects")
tag(c, "src", U, "Current season source (kind, id, seed, edited)")
tag(c, "seasonFor", E, "Builds the day list for a source")
tag(c, "srcName", U, "Display name of a source")
tag(c, "startDay startOf", E, "Code start rule: third day in a row at 12 C or warmer")
tag(c, "compute", E, "Season builder: runs FFMC, DMC, DC, ISI, BUI, FWI day by day")
tag(c, "START_VALS prevOf", E, "Standard start values (FFMC 85, DMC 6, DC 15) / previous day's codes")
tag(c, "beginEdit recompute", U, "Edit bookkeeping / recompute then re-render")
tag(c, "renderHeader renderWeather lagText renderStory", U, "Season panels and story text")
tag(c, "CODE_INFO", U, "Codes tab text per code")
tag(c, "tile renderCodes", U, "Codes tab")
tag(c, "MSTART geom xOf idxAt", R, "Season timeline chart geometry")
tag(c, "renderChart drawStart drawIn renderStrip", R, "Season timeline SVG chart and weather strip")
tag(c, "dayEdited markEdited", U, "Edited-day markers")
tag(c, "renderAll select stop", U, "Re-render all / select day / stop playback")
tag(c, "BRUSH", E, "Weather brush presets (rain, drizzle, heat ...) as day transforms")
tag(c, "setBrush hoverDay editing", U, "Brush and hover interaction")
tag(c, "FOCUS", D, "Default selected day per real season")
tag(c, "loadSource renderSource", U, "Load a season source / Pick season tab")
tag(c, "LIVE_NOTE BLOCKED", U, "Live-weather status text")
tag(c, "thisYear livePlaces liveMsg", U, "Live-weather form state")
tag(c, "getJSON", D, "fetch with 20 s timeout; used for Open-Meteo requests")
tag(c, "mode lastTab openTab setMode", U, "Mode and panel-tab switching")
tag(c, "store flags", U, "localStorage helpers (fwp-panel, fwp-dock, fwp-guides)")
tag(c, "shut appEl panelShut setPanel setDock", U, "Panel and dock open/closed state")
tag(c, "syncUI", U, "Polls every 150 ms to mirror control values")
tag(c, "tipEl tip untip", U, "Tooltip")
tag(c, "GLOSS", U, "Glossary text for [data-term] tooltips")
tag(c, "gtip gT", U, "Glossary tooltip")
tag(c, "ABOUT", U, "About section HTML (credits, licences, not-official notice)")
tag(c, "dlg seenGuide showGuide autoGuide closeGuide", U, "How-to-use dialog per mode")
tag(c, "floor", R, "Module: Season forest-floor pixel scene (canvas 2D); members below")
tag(c, "lab", R, "Module: Fire lab 3D hillside (three.js r128 + OrbitControls) and FBP panel; members below")
tag(c, "explore", U, "Module: What drives what experiments (SVG charts); members below")
tag(c, "fmap", R, "Module: Fire map and Danger vs fires (canvas 2D); members below")
tag(c, "dn", U, "French only: decimal comma formatter")
tag(c, "MLAB", U, "French only: French code abbreviations (IFM, ICL, ...)")

# ---- lab
m = "lab"
tag(m, "FUELS", D, "FBP fuel types and names")
tag(m, "FT", D, "Fire type labels (surface, intermittent crown, crown)")
tag(m, "st", U, "Lab inputs (fuel, curing, slope, wind dir, elapsed time) and overrides")
tag(m, "res", U, "Last FBP result, ellipse scale, grow animation handle")
tag(m, "dayv eff", E, "Inputs from the selected Season day, with overrides")
tag(m, "run", E, "Calls CF.fbp for the lab inputs")
tag(m, "update labels fuelList pick stopGrow", U, "Lab panel")
tag(m, "init", R, "three.js scene setup")
tag(m, "frame", R, "three.js animation frame: fire spread, flames, smoke, embers")
tag(m, "ell rOf", R, "Fire ellipse geometry from FBP output")

# ---- explore
m = "explore"
tag(m, "svg M txt frame axes nice drawIn drawLine ramp rampOf rampColor drawHeat render", R, "SVG chart drawing")
tag(m, "FNAME SET6", D, "Fuel names / default fuel set")
tag(m, "P", U, "Experiment inputs")
tag(m, "SPEC", U, "Slider specs per input")
tag(m, "DAMP", E, "Fixed weather for the rain experiments")
tag(m, "after rainPct ros fuelSet lineData", E, "Experiment maths (calls CF.ffmc / dmc / dc / fbp)")
tag(m, "x2", U, "Formatting helper")
tag(m, "TOPICS", E, "Experiment definitions: curve functions, axes and text")

# ---- floor (all renderer by default)
m = "floor"
tag(m, "DEER", R, "Pixel sprite data")
tag(m, "draw", R, "Main frame: sky, trees, fuel layers, flames, smoke, rain")

# ---- fmap
m = "fmap"
tag(m, "FI PROV CAUSE", D, "Aliases of bundled data / province and cause labels")
tag(m, "Y", D, "Map dataset calendar (2026, Apr 1 = day 91, 183 days)")
tag(m, "dayLabel", U, "Map day label")
tag(m, "p1 NN FF proj", R, "Lambert conformal conic projection")
tag(m, "fires", D, "Reported fires projected to map km")
tag(m, "N", D, "Decoded hotspot arrays")
tag(m, "dg", U, "Is Danger mode active")
tag(m, "FW unpack unpackFail fwCell fwAt", D, "FWI grid decode and lookup")
tag(m, "fcls", E, "FWI value to danger class (grid)")
tag(m, "DGN", U, "Danger class names")
tag(m, "dgShare dgStats", E, "Danger vs fires statistics per day")
tag(m, "CC nc newKm load", D, "Hotspot decode: roots, sizes, daily new area, active counts")
tag(m, "day", U, "Map playback and selection state")
tag(m, "statCache compStats", E, "Statistics for a selected fire complex")
tag(m, "hudKey renderHud segs pct dgLastD renderDgPanel", U, "Map HUD and Danger panel")
tag(m, "scrub seek setPlay SPEEDS setSpot zoomAt ptrs up flyToArea flyTo pick card areaCard", U, "Map controls, zoom, pan, pick and info cards")
tag(m, "top", D, "Largest fires list")
tag(m, "wake", U, "Module entry")


# ---- explicit entries for module members that follow the module's main layer
tag("floor", "cv H W pk WHITEHOT palette size hs far build BAY place put rect GY tree ASPEN_BARK aspen", R, "Pixel scene: canvas, palette, layout, procedural trees and terrain")
tag("floor", "wake", R, "Starts the animation loop (called by setMode)")
tag("lab", "cv T tilt MAXF s STYLE build ver", R, "three.js renderer, scene objects, pools and per-fuel tree styles")
tag("lab", "wake", R, "Module entry: init + start animation loop")
tag("explore", "topic down at stopSweep wake ctlHtml buildCtls syncCtls pickTopic", U, "Topic picker, controls, sweep animation and pointer reading")
tag("fmap", "hash ring provPaths otherPath lakePath CAN", R, "Base map paths and extent")
tag("fmap", "FWV failed", D, "Decoded FWI grid bytes / decode failure fallback")
tag("fmap", "dgReady", E, "Danger statistics ready flag")
tag("fmap", "view land dgIdx cx PDUR strikes palette steps EMB NEW size KZMIN geom origin drawLand scaleKey hotN drawBase lifts glowC glowSprite drawFx outline tier TREE scenery FC flames smoke ignitions glint bolt frame tl tlKey renderTl", R, "Map canvases, view transform, caches, palette and drawing passes")
tag("fmap", "opt moved", U, "Animation toggles / pointer gesture state")
tag("fmap", "BIG", D, "Largest reported fire")

def module_default(mod):
    return DEFAULT[mod]

def first(r): return r["names"][0]

# ---- merge consecutive statements into wiring rows
def is_stmt(r): return r["kinds"][0].startswith("statement")
merged = []
for r in ROWS:
    if is_stmt(r) and r["names"][0].strip('" ;') == "use strict":
        continue  # directive prologue, not code
    if r["kinds"][0] == "wrapper":
        continue  # structure, described in the Structure section
    if is_stmt(r) and merged and is_stmt(merged[-1]) and merged[-1]["copy"] == r["copy"] and merged[-1]["module"] == r["module"]:
        merged[-1]["endLine"] = max(merged[-1]["endLine"], r["endLine"]); merged[-1]["n"] += 1; merged[-1]["bytes"] += r["bytes"]
        merged[-1]["text"] += " " + LINES[r["line"] - 1].strip()
        continue
    r = dict(r); r["n"] = 1; r["text"] = LINES[r["line"] - 1].strip()
    merged.append(r)

def wiring_note(r):
    if r["kinds"][0] == "statement:ReturnStatement":
        return "Module's public API (return)"
    ids = re.findall(r'\$\("([\w-]+)"\)|\[data-([\w-]+)', r["text"])
    names = []
    for a, b in ids:
        v = a or ("data-" + b)
        if v not in names: names.append(v)
    return ("Event wiring and start-up calls" if r["n"] > 1 else "Top-level statement") + (": " + ", ".join(names[:6]) + (" ..." if len(names) > 6 else "") if names else "")

# ---- pair FR and EN copies
def key(r): return (r["module"], r["kinds"][0][:9], first(r) if not is_stmt(r) else "#")
en = [r for r in merged if r["copy"] == "en"]
fr = [r for r in merged if r["copy"] == "fr"]
sm = difflib.SequenceMatcher(a=[key(r) for r in fr], b=[key(r) for r in en], autojunk=False)
fr_of = {}
fr_only = []
for op, a1, a2, b1, b2 in sm.get_opcodes():
    if op == "equal" or (op == "replace" and a2 - a1 == b2 - b1):
        for i in range(a2 - a1): fr_of[id(en[b1 + i])] = fr[a1 + i]
    else:
        fr_only += fr[a1:a2]
        # unmatched en rows keep no FR line

def describe(r):
    k = r["kinds"][0]
    lines = r["endLine"] - r["line"] + 1
    size = sum(1 for _ in [0])
    b = r["bytes"] if len(r["names"]) == 1 else sum(x["bytes"] for x in ITEMS if x["stmt"] == r["stmt"] and x["copy"] == r["copy"])
    sz = f"{b/1024:,.0f} KB" if b > 4096 else f"{b} B"
    if len(r["names"]) > 1 and not k.startswith("statement"):
        return f"{len(r['names'])} declarations, {lines} line{'s' if lines > 1 else ''}, {b/1024:,.0f} KB" if b > 4096 else f"{len(r['names'])} declarations, {lines} line{'s' if lines > 1 else ''}, {b} B"
    kind = {"function": "function", "iife-value": "IIFE value", "object": "object literal", "array": "array literal",
            "literal": "value"}.get(k, "value" if not k.startswith("statement") else "statement")
    return f"{kind}, {lines} line{'s' if lines > 1 else ''}, {sz}"

unmapped = []
def tag_of(r):
    if is_stmt(r):
        t = R if r["module"] == "floor" else U
        if r["module"] == "fmap":
            txt = r["text"]
            t = D if re.match(r"(for\(|if\(!unpackFail)", txt) else U
        return t, wiring_note(r)
    for n in r["names"]:
        if (r["module"], n) in T: return T[(r["module"], n)]
    unmapped.append(r)
    return module_default(r["module"]), ""

def row_md(r, show_fr=True):
    t, note = tag_of(r)
    names = ", ".join(f"`{n}`" for n in r["names"]) if not is_stmt(r) else f"_{r['n']} statement{'s' if r['n'] > 1 else ''}_"
    ln = f"{r['line']}" if r["endLine"] == r["line"] else f"{r['line']}–{r['endLine']}"
    f = fr_of.get(id(r))
    if r["copy"] == "fr":
        f, ln = r, "—"
    fl = "" if not f else (f"{f['line']}" if f["endLine"] == f["line"] else f"{f['line']}–{f['endLine']}")
    desc = describe(r)
    note = (note + " · " if note else "") + desc
    cells = [names, t, ln] + ([fl] if show_fr else []) + [note.replace("|", "\\|")]
    return "| " + " | ".join(cells) + " |", t

out = []
counts = {}
def add_table(title, rows, intro, show_fr=True):
    out.append(f"### {title}\n")
    if intro: out.append(intro + "\n")
    out.append("| Name | Tag | EN lines | FR lines | Note |" if show_fr else "| Name | Tag | Lines | Note |")
    out.append("|---|---|---|---|---|" if show_fr else "|---|---|---|---|")
    for r in rows:
        line, t = row_md(r, show_fr)
        out.append(line); counts[t] = counts.get(t, 0) + 1
    out.append("")

shared = [r for r in merged if r["copy"] == "" ]
core = [r for r in en if r["module"] == ""]
# FR-only rows go next to the EN row that follows them in the FR copy
for fo in fr_only:
    idx = fr.index(fo)
    nxt = next((e for e in core if fr_of.get(id(e)) is not None and fr.index(fr_of[id(e)]) > idx), None)
    core.insert(core.index(nxt) if nxt else len(core), fo)
mods = {m: [r for r in en if r["module"] == m] for m in ["floor", "lab", "explore", "fmap"]}

sha = hashlib.sha256(open(LEGACY, "rb").read()).hexdigest()
total_decl = len(merged)

hdr = f"""# Legacy code inventory

A map of `legacy/index.html`, the original single-file app, for the React + Vite + TypeScript migration. Every top-level function, global, data block and external request is listed and tagged with the layer it moves to.

- File: `legacy/index.html`, {len(open(LEGACY,'rb').read()):,} bytes, {SRC.count(chr(10))+1:,} lines, SHA-256 `{sha}`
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
"""
counts[E] = counts.get(E, 0) + 1  # CFFDRS row
out.append(hdr)
shared_rows = [r for r in shared if first(r) != "CFFDRS"]
add_table("Shared prologue", shared_rows, "Outside the language copies, so these have one line range.", show_fr=False)
add_table("App core", core, "Top level of each language copy, in file order. Statement rows group consecutive top-level statements (event wiring and start-up calls).")
for m, title in [("floor", "Module `floor` (Season scene)"), ("lab", "Module `lab` (Fire lab)"),
                 ("explore", "Module `explore` (What drives what)"), ("fmap", "Module `fmap` (Fire map, Danger vs fires)")]:
    add_table(title, mods[m], "Module-level declarations inside the module's IIFE. Nested function bodies are not listed.")

# external requests
out.append("""## External requests

| Where | Request | When | Tag | Migration |
|---|---|---|---|---|
| Lines 4–6 | `fonts.googleapis.com` stylesheet, `fonts.gstatic.com` font files (Pixelify Sans, IBM Plex Sans, IBM Plex Mono) | Page load | UI | Self-host with Fontsource; no third-party request |
| Line 2337 | `cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js` (SRI) | Page load | renderer | npm `three` |
| Line 2338 | `cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js` (SRI) | Page load | renderer | npm `three` (examples/jsm) |
| EN 4439, FR 2722 | `geocoding-api.open-meteo.com/v1/search` (place search, `language=en` or `fr`) via `getJSON` | Live weather: Find | data | `src/data/live.ts` |
| EN 4453, FR 2736 | `archive-api.open-meteo.com/v1/archive` (hourly T, RH, wind, precipitation, Mar 31 to Sep 30) via `getJSON` | Live weather: Load | data | `src/data/live.ts` |

No other network calls: all `fetch` use goes through `getJSON`. Links in the About text and credits (cwfis.cfs.nrcan.gc.ca, open-meteo.com, climate.weather.gc.ca, naturalearthdata.com, github.com/cffdrs/cffdrs_ts, creativecommons.org, open.canada.ca, threejs.org, fonts.google.com) are plain hyperlinks, not requests.

Browser storage, not requests: `localStorage` keys `fwp-lang`, `fwp-panel`, `fwp-dock`, `fwp-guides`.
""")

n_rows = 1 + len(shared_rows) + len(core) + sum(len(v) for v in mods.values())
fr_total = len(fr)
paired = len(fr_of)
tagged_rows = [l for l in out if l.startswith("| ") and not l.startswith("| Name") and not l.startswith("|---")]
out.append(f"""## Coverage check

| Check | Result |
|---|---|
| Top-level statements in both scripts (directives and the two wrapper IIFEs excluded, consecutive statements grouped) | {len(merged)} |
| Rows in this inventory (EN copy plus shared) | {n_rows} |
| FR rows paired to an EN row | {paired} of {fr_total} |
| FR-only rows (listed in App core with an FR line only) | {len(fr_only)}: {", ".join("`"+first(r)+"`" for r in fr_only)} |
| Rows by tag | engine {counts.get(E,0)}, data {counts.get(D,0)}, renderer {counts.get(R,0)}, UI {counts.get(U,0)} |
| FR rows + EN/shared rows add up to all statements | {fr_total} + {n_rows - len(fr_only)} = {fr_total + n_rows - len(fr_only)} (expected {len(merged)}) |
| Rows tagged by module default instead of an explicit entry | {len(unmapped)} |
| Untagged rows | 0 (every row's tag is one of the four) |
""")
open(OUT, "w").write("\n".join(out))
print("rows", n_rows, "merged", len(merged), "paired", paired, "fr", fr_total, "fr_only", [first(r) for r in fr_only])
print("counts", counts)
print("UNMAPPED (module default used):")
for r in unmapped:
    print(" ", r["copy"], r["module"], r["line"], r["names"][:6])
