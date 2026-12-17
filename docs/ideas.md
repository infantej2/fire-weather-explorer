# Ideas

Possible additions, each tied to a need that a published report names. Each idea says if it is built or planned. Nothing is promised. An idea becomes work only when it gets its own issue with a pass/fail check, and anything visual needs an approved mockup first.

Started 2026-12-16 (#45). Ideas 1 to 3 are in version 1.0.0. Their notes describe the app before that work.

## The needs behind them

| Need                                                                               | Source                                       |
| ---------------------------------------------------------------------------------- | -------------------------------------------- |
| Forecasters had no clear way to compare FWI2025 with the older FWI System          | CIFFC fire weather workshop (February 2025)  |
| They asked for visuals that explain what changed                                   | CIFFC fire weather workshop                  |
| Fire weather words are used differently from place to place; a glossary would help | CIFFC fire weather workshop                  |
| Public information officers rarely get fire weather training                       | CIFFC fire weather workshop                  |
| Work should be able to continue through a total communications outage              | CIFFC fire behaviour workshop (2023), p. 9   |
| Good tools fail without training and support                                       | US wildfire technology roadmap (2026), p. 18 |

## The ideas

### 1. FWI1987 beside FWI2025

_Built in #47 and #48._

Run both versions on the same weather and show where and why they differ.

- **Need:** forecasters couldn't easily compare the two versions, and asked for visuals of what changed.
- **Before:** every FWI number used the older daily equations, from noon weather. `src/data/live.ts` already downloaded hourly ERA5 weather, then kept only the noon values and the 24-hour rain.
- **To settle first:**
  - The FWI2025 code. NRCan publishes [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng) in R, C and Python, not TypeScript. A port must match its output, with fixtures, before any screen is built. Check its licence.
  - FWI2025 codes must not feed the Fire lab. FBP is built on the older codes.
  - Made-up and typical seasons have daily weather only, so the comparison would start with real past seasons.
- **Already out there:** NRCan's [guide to the 2025 update](https://canadacommons.ca/artifacts/51809981/the-2025-update-to-the-fwi-system/52708622/), for experienced users, and [a hands-on workshop](https://wildlandfirecanada.com/workshops/). No interactive side-by-side was found on 2026-12-16, which doesn't prove there is none.
- **First step:** a spike that reproduces one published FWI2025 example.

### 2. A fuller glossary

_Built in #49._

- **Need:** fire weather words are used differently from place to place.
- **Before:** 14 terms in English and French, on every Sources tab.
- **Idea:** add terms people meet in the news and in briefings, say which ones are not official terms, and let a word open its meaning where it appears.
- **To settle first:** use a published definition for each term, with its source. Don't write new ones.
- **First step:** list the missing terms and find a source for each.

### 3. A short lesson for non-specialists

_Built in #50. Still to do: try it on someone who doesn't work in fire._

- **Need:** people who explain fire danger to the public rarely get fire weather training.
- **Before:** a "How to use" guide for each mode. #44 proposed a "What would happen?" exercise for the Fire lab.
- **Idea:** a 10-minute path through the app for someone who has to explain fire danger but has no fire training: what the codes mean, what a danger class does and doesn't say, and what changes overnight.
- **To settle first:** #44, so both use one exercise pattern. It is a learning aid, not a certificate or a course.
- **First step:** an outline, tried on one person who doesn't work in fire.

### 4. Working without a connection

_Planned in #51, after launch._

- **Need:** work has to continue when the connection is gone.
- **Today:** the app needs a connection to load. Fire map data loads on demand, and place search and real seasons call Open-Meteo.
- **Idea:** after a first visit, open the app with no signal. Modes that need live data say so plainly.
- **To settle first:** hosting (#13). Offline use must not make it look like a field tool. The "not for operational decisions" notice stays visible.
- **First step:** measure what would have to be stored on the device.

## Left out

- **Forecasts, warnings or live operational use.** The app is a learning tool.
- **Reading FireSTARR maps and testing fuel breaks.** Those belong to the sibling fire growth project.

## Sources

Read on 2026-12-16.

- [Comprehensive Wildfire Technology Roadmap](https://www.doi.gov/sites/default/files/documents/2026-12/comprehensive-wildfire-technology-roadmap.pdf), US Departments of Agriculture and the Interior, October 2026. A US document, so it supports an idea but doesn't prove a Canadian need.
- [CIFFC Research and Innovation Needs](https://ciffc.ca/publications/ciffc-research-and-innovation-need/): the Fire Behaviour, Growth, and Decision-Making Workshop Report (2023) and the Fire Weather Workshop Report (2025).

The fire weather report was read through a page-summary tool and its page numbers were not checked. Read the report itself before relying on a detail. Some of these needs may have been met since the workshops.
