# How the numbers are made

This page explains the science behind every number Fire Weather Explorer shows: where its inputs come from, which published equations turn them into results, where that happens in the code, and how it is checked. The app adds no new science. It runs published equations on published data and shows the results.

To find the code behind one number, start with [Trace a number](#trace-a-number).

## Contents

1. [The system in one picture](#the-system-in-one-picture)
2. [Weather in](#1-weather-in)
3. [The season start](#2-the-season-start)
4. [The FWI System, day by day](#3-the-fwi-system-day-by-day)
5. [Danger classes](#4-danger-classes)
6. [Fire behaviour (Fire lab)](#5-fire-behaviour-fire-lab)
7. [One input at a time (What drives what)](#6-one-input-at-a-time-what-drives-what)
8. [FWI2025 and the old vs new view](#7-fwi2025-and-the-old-vs-new-view)
9. [The 2026 maps](#8-the-2026-maps)
10. [Exercises and the lesson](#9-exercises-and-the-lesson)
11. [How the numbers are checked](#10-how-the-numbers-are-checked)
12. [Known limits](#11-known-limits)
13. [Trace a number](#trace-a-number)
14. [References](#references)

## The system in one picture

The app covers the two main parts of the Canadian Forest Fire Danger Rating System (CFFDRS): the **Fire Weather Index (FWI) System** and the **Fire Behaviour Prediction (FBP) System**.

```text
 noon weather: temperature, humidity, wind, 24 h rain
        │
        ├──► FFMC  litter on top        (hours to days) ─┐
        ├──► DMC   duff under it        (about 2 weeks)  ├─► BUI  fuel available ──┐
        └──► DC    deep, compact layer  (about 7 weeks) ─┘                         ├─► FWI ─► danger class
                                                                                   │
             FFMC + wind ─────────────────────────────► ISI  spread potential ─────┘

 FFMC, BUI, wind + fuel type, slope, site, date ─► FBP ─► spread rate, intensity, fire type, fire size
```

Each moisture code feeds the next day's value of the same code, so a season is built one day after another. That is why one wet day can calm the litter (FFMC) while the deep layer (DC) stays dry.

## 1. Weather in

Every FWI number starts from one reading a day: **temperature (°C), relative humidity (%) and 10 m wind (km/h) at noon local standard time, and rain (mm) over the 24 hours before noon.** That is the standard reading time for the FWI System. The type is `DayWeather` in `src/engine/types.ts`.

| Season kind | Where its weather comes from                                                                                                                                                                                                                    | Code                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Real        | Five past seasons from the ERA5 reanalysis (Hersbach et al. 2020), downloaded through the Open-Meteo Historical Weather API. Hourly values are reduced to the noon reading and the 24-hour rain.                                                | `src/data/seasons/real.json`, `src/engine/seasons.ts`                       |
| Live        | Any place and year since 1980, downloaded from the same API when the user asks, and reduced the same way.                                                                                                                                       | `src/data/live.ts`                                                          |
| Typical     | Random weather drawn around the 1991–2020 Canadian Climate Normals (ECCC) for three places. Rain days follow a two-state Markov chain fitted to the monthly number of rain days, and temperature carries a slowly changing (red-noise) anomaly. | `typicalSeason` in `src/engine/seasons.ts`, `src/data/seasons/normals.json` |
| Made-up     | Four invented seasons (ordinary, June heat wave, only drizzle, wet summer), from a fixed random seed. They are not real weather, and the app says so.                                                                                           | `madeSeason` in `src/engine/seasons.ts`                                     |

The four weather brushes in Season (10 mm rain, 2 mm drizzle, hot and dry, mild day) replace one day's reading with fixed values. They are in `src/engine/brush.ts`.

The hourly weather behind the five real seasons is kept in `src/data/hourly/` for the FWI2025 view. A test checks that its noon values equal the daily values on every day.

## 2. The season start

The codes do not run through winter. Each season starts on **the day after the first three days in a row at 12 °C or warmer**, from the usual start values **FFMC 85, DMC 6 and DC 15**. Before that day the codes hold their start values, and ISI, BUI and FWI are 0.

This is a simple form of the spring start-up rule. Agencies' own rules also look at snow cover and their station records; snow cover is not tracked here. The code is `startDayOf` and `START_VALUES` in `src/engine/fwi.ts`.

## 3. The FWI System, day by day

`computeSeason` in `src/engine/fwi.ts` runs the six FWI System equations in order for each day. The equations are those of Van Wagner (1987), as coded in [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts), the TypeScript version of the `cffdrs` package, pinned to commit `5c58ac9` (see `docs/decisions/cffdrs-ts-pin.md`).

| Code or index                 | What it tracks                                               | Inputs                                                        | Responds over |
| ----------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- | ------------- |
| FFMC, Fine Fuel Moisture Code | Dryness of the litter and fine fuels on the surface          | Yesterday's FFMC, temperature, humidity, wind, rain           | Hours to days |
| DMC, Duff Moisture Code       | Dryness of the loosely packed organic layer under the litter | Yesterday's DMC, temperature, humidity, rain, latitude, month | About 2 weeks |
| DC, Drought Code              | Dryness of the deep, compact organic layers and large logs   | Yesterday's DC, temperature, rain, latitude, month            | About 7 weeks |
| ISI, Initial Spread Index     | How fast a fire would spread, from fine fuels and wind       | FFMC, wind                                                    | Same day      |
| BUI, Buildup Index            | How much fuel is available to burn                           | DMC, DC                                                       | Same day      |
| FWI, Fire Weather Index       | How intense a fire would be if one started                   | ISI, BUI                                                      | Same day      |

Latitude and month set the day-length adjustment that DMC and DC use. Rain only counts above a threshold for each moisture code: **0.5 mm for FFMC, 1.5 mm for DMC and 2.8 mm for DC.** What drives what shows these thresholds as the step at the start of each rain curve.

Higher codes always mean drier fuel. The FWI does not say whether a fire will start; it says how hard one could burn if it did.

## 4. Danger classes

The app colours the FWI in five general bands:

| Class     | FWI       |
| --------- | --------- |
| Low       | under 5   |
| Moderate  | 5 to 10   |
| High      | 10 to 20  |
| Very high | 20 to 30  |
| Extreme   | 30 and up |

These are general bands for learning. **Each fire agency sets its own class limits**, so the same FWI can have a different class name in another province. The code is `DANGER_CLASSES` in `src/engine/danger.ts`.

## 5. Fire behaviour (Fire lab)

Fire lab runs the FBP System (Forestry Canada Fire Danger Group 1992, with the Wotton et al. 2009 update) through `fbp` in cffdrs_ts. The call is `runFbp` in `src/engine/fbp.ts`, and `runLab` in `src/store/lab.ts` gathers its inputs.

**Inputs:**

- Fuel type: one of the 15 standard FBP fuel types (C-1 to C-7, D-1, M-1, M-2, O-1a, O-1b, S-1 to S-3).
- FFMC, BUI and wind speed: from the day picked in the loaded season, or the user's own values.
- Wind direction, and one even slope that rises toward the north.
- Percent conifer for M-1 and M-2, and percent curing for O-1a and O-1b. Grass fuel load is fixed at 0.35 kg/m².
- The loaded season's site (latitude, longitude, elevation) and the day of the year. FBP uses them to work out foliar moisture content.
- Time since ignition.

**The fire:** a point-source fire that starts small and speeds up toward its steady rate (the FBP acceleration equations), on one fuel, one even slope and one day's weather.

**Outputs:** head fire spread rate (m/min), head fire intensity (kW/m), crown fraction burned and fire type (surface, intermittent crown or continuous crown), and the size and shape of the fire's ellipse after the chosen time. The 3D hillside (`src/renderers/hillside.ts`) draws that ellipse; the trees, flames and smoke around it are illustration.

Fire lab does not grow fires across real landscapes, mix fuels or change terrain. Fire growth models such as Prometheus or FireSTARR do that, and are not used here.

## 6. One input at a time (What drives what)

What drives what runs the same equations while holding every input still except the ones being moved. Its maths is in `src/engine/explore.ts`.

| Experiment | What moves                                                      | What it shows                                                               |
| ---------- | --------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `wind`     | Wind speed                                                      | ISI against wind, at the chosen FFMC                                        |
| `dry`      | FFMC                                                            | ISI against FFMC, at the chosen wind                                        |
| `rain`     | Rain on one cool, damp June day (15 °C, 80 % humidity, 10 km/h) | How much lower each moisture code is the next day, with the rain thresholds |
| `bui`      | DMC and DC                                                      | BUI as a heat map                                                           |
| `fwi`      | ISI and BUI                                                     | FWI as a heat map, coloured by danger class                                 |
| `fuel`     | Wind speed, for seven fuel types                                | Head fire spread rate from FBP                                              |

The fuel experiment uses one fixed site and date: 55° N, 115° W, 600 m, June 1, flat ground, 50 % conifer and 80 % curing. The sentences under the chart are built from the computed numbers; none is typed in.

## 7. FWI2025 and the old vs new view

FWI2025 is the Canadian Forest Service's update to the FWI System. It works hour by hour, so it can show what happens overnight, and it adds grass fuel moisture and solar radiation. `src/engine/fwi2025.ts` is a TypeScript port of the hourly code and daily summary in [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng), version 2026-08-13 (commit `ed143d7`, MPL-2.0).

Season's **Old vs new FWI** view (`src/engine/compare.ts`) runs both versions on the same hourly ERA5 weather:

- Both start from 85, 6 and 15 at the same moment, the noon reading of the day before the codes start, so they count the same rain from then on.
- The older FWI uses one reading near 13:00 daylight time to estimate the late afternoon. The two are compared at **17:00 daylight time**, because the FWI2025 information report says training material often used 16:00 or 17:00 for that estimate (p. 30). FWI2025's own daily peak is shown separately.
- FWI2025's burning day runs from 05:00 to 04:00 the next morning, as in its daily summary.

**FWI2025 never feeds Fire lab.** The cffdrs-ng README says FWI2025 should not be used as an input to the FBP System. `fwi2025.ts` is not exported from `src/engine/index.ts`, and a test fails if Fire lab's code can reach it.

The details and limits are in `docs/decisions/fwi2025-port.md` and `docs/decisions/compare-hour.md`.

## 8. The 2026 maps

Both map modes show April to September 2026 across Canada. The data comes from the Canadian Wildland Fire Information System (CWFIS) and is republished under the Open Government Licence – Canada (see `docs/decisions/rights-data.md`).

**Fire map** (`src/data/map/areas.ts`):

- 989,751 satellite hotspots (layer `public:hotspots`) are put into 1 km squares. Each square keeps the first and last day heat was seen there.
- Squares within 2 km of each other form one **fire area**. Fires that burned into each other become one area.
- Small holes inside a burned area are filled in the picture only. The km² numbers count real detections.
- An area is linked to a reported fire (the CWFIS national reported fires service: 593 fires of 200 ha or more) if one of its squares lies within 6 km of the report and within 10 days of its date.

**Danger vs fires** (`src/data/map/danger.ts`):

- One FWI map per day (layer `public:fwi`), sampled at about 15 km per cell from the 2 km original, moved onto the app's map projection and rounded down to a whole number. The service returned an error for May 10, so that day is grey.
- "Map rated High or above" is the share of the day's mapped cells in those classes. New fire area counts each 1 km square once, on the day heat was first seen there, in the class of the FWI cell it falls in that day.

This mode puts two published datasets side by side and counts. It does not test whether danger ratings work. Hotspot area runs larger than official burned area, clouds and smoke can hide heat, and the 15 km sample can miss local highs and lows.

## 9. Exercises and the lesson

The **What would happen?** exercises (`src/store/try.ts`) set up a fixed scene, ask for a prediction, then run the engine on the changed scene. No answer is typed in: each question says how to read the right option from the engine's result, and a unit test checks that for every question.

The **10-minute lesson** (`src/store/lesson.ts`) picks its days and nights from the engine's results, such as the first quiet day after a high one, or a night that stays active in FWI2025. Every number in its text comes from the engine at run time.

## 10. How the numbers are checked

| Check                   | What it compares                                                                                                                                | Where                                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Engine parity           | Every code, index and danger class in 24 seasons, and 342 FBP cases, against fixtures captured by running the original app, to 6 decimal places | `src/engine/engine.test.ts`                    |
| What drives what parity | Every curve at sampled points, against the original app                                                                                         | `src/engine/explore.test.ts`                   |
| FWI2025                 | All 17 hourly columns over 2,623 hours, and every daily column over 109 days, against the results published with cffdrs-ng, to 4 decimals       | `src/engine/fwi2025.test.ts`                   |
| cffdrs_ts itself        | Its own test suite, at the pinned commit, whenever the pin changes                                                                              | `.github/workflows/cffdrs.yml`                 |
| Map data                | Fire areas and danger statistics against the original app's own set-up, as numbers and SHA-256 digests                                          | `src/data/map/areas.test.ts`                   |
| Bundled data            | Every data file against `legacy/index.html`                                                                                                     | `npm run data:check`                           |
| Exercises               | Each question's right option against the engine's result                                                                                        | `src/store/try.test.ts`                        |
| In the browser          | Numbers, texts and screenshots of each mode against the original app, side by side                                                              | `e2e/*-numbers.spec.ts`, `e2e/*-shots.spec.ts` |

`legacy/index.html` is the original single-file app. It is never edited, so every one of these checks compares against the same reference. The fixtures are regenerated with `npm run reference:capture`, `reference:map` and `reference:explore`, never by hand.

## 11. Known limits

- **Not a forecast or a warning.** For real fire information, use CWFIS and your province or territory.
- **ERA5 is a grid about 25 km across.** It smooths out local extremes, most of all wind gusts and mountain weather, so these codes will not match official station or CWFIS values.
- **The season start is simplified.** Snow cover is not tracked, and there is no overwintering adjustment of DC.
- **Danger classes are general.** Agencies set their own limits.
- **FBP here is one point fire on even ground.** No landscape, mixed fuels, spotting or suppression.
- **FWI2025 uses its defaults.** Fixed start values, grass fuel load and curing curve; solar radiation is estimated. See `docs/decisions/fwi2025-port.md`.
- **The pictures are illustrations.** The forest floor, the hillside's trees and the map's flames, smoke and storms are drawn to make the numbers easier to see. Only the numbers and the coloured map blocks are data.

## Trace a number

| On screen                                         | Worked out in                                                      | Equations or data from                               |
| ------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Season: a day's weather                           | `src/engine/seasons.ts`, `src/data/live.ts`, `src/engine/brush.ts` | ERA5 through Open-Meteo; ECCC normals                |
| Season: FFMC, DMC, DC, ISI, BUI, FWI              | `computeSeason` in `src/engine/fwi.ts`                             | Van Wagner 1987, through cffdrs_ts                   |
| Danger class and its colour                       | `src/engine/danger.ts`                                             | General bands (section 4)                            |
| Old vs new FWI                                    | `src/engine/compare.ts`, `src/engine/fwi2025.ts`                   | cffdrs-ng, commit `ed143d7`                          |
| Fire lab: spread rate, intensity, fire type, size | `runLab` in `src/store/lab.ts`, then `src/engine/fbp.ts`           | FCFDG 1992 and Wotton et al. 2009, through cffdrs_ts |
| What drives what: curves and sentences            | `src/engine/explore.ts`                                            | Van Wagner 1987; FCFDG 1992                          |
| Fire map: areas and totals                        | `src/data/map/areas.ts`                                            | CWFIS hotspots and reported fires                    |
| Danger vs fires: shares and bars                  | `src/data/map/danger.ts`                                           | CWFIS daily FWI maps and hotspots                    |
| What would happen?: the right option              | `src/store/try.ts`                                                 | The engine, at run time                              |
| 10-minute lesson: days, nights and numbers        | `src/store/lesson.ts`                                              | The engine, at run time                              |

The text around each number lives in `src/i18n/`, in English and French. Numbers are put into it at run time, never typed into it.

## References

- Van Wagner, C.E. (1987). [_Development and structure of the Canadian Forest Fire Weather Index System._](https://ostrnrcan-dostrncan.canada.ca/handle/1845/228434) Canadian Forestry Service, Forestry Technical Report 35.
- Forestry Canada Fire Danger Group (1992). [_Development and structure of the Canadian Forest Fire Behavior Prediction System._](https://ostrnrcan-dostrncan.canada.ca/handle/1845/235421) Information Report ST-X-3.
- Wotton, B.M., Alexander, M.E. and Taylor, S.W. (2009). [_Updates and revisions to the 1992 Canadian Forest Fire Behavior Prediction System._](https://publications.gc.ca/site/eng/9.565261/publication.html) Information Report GLC-X-10.
- Canadian Forest Service Fire Danger Group. FWI2025: [code (cffdrs-ng)](https://github.com/nrcan-cfs-fire/cffdrs-ng) and [information report](https://ostrnrcan-dostrncan.canada.ca/handle/1845/347500).
- Hersbach, H. et al. (2020). [The ERA5 global reanalysis.](https://doi.org/10.1002/qj.3803) _Quarterly Journal of the Royal Meteorological Society_ 146(730), 1999–2049.
- [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts), the TypeScript version of the cffdrs package.
- Natural Resources Canada, [FWI System background](https://cwfis.cfs.nrcan.gc.ca/background/summary/fwi), CWFIS.

Every data source, licence and required notice is listed in [ATTRIBUTION.md](../ATTRIBUTION.md).
