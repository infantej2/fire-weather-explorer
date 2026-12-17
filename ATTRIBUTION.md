# Attribution

Fire Weather Playground is an unofficial, personal, non-profit project. It is not made, checked or endorsed by Natural Resources Canada, the Canadian Forest Service, Environment and Climate Change Canada, or any fire agency. Agency names below only credit sources.

The app's **About** pane carries the same credits in English and French, and each mode's **Sources and method** pane says what the app does with the data.

## Data

| Data                                                                        | Source                                                                                                                                                                              | Licence                                                                                      | Used in                        |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------ |
| Satellite hotspots, April to September 2026 (layer `public:hotspots`)       | Canadian Wildland Fire Information System (CWFIS), Natural Resources Canada, Canadian Forest Service, Northern Forestry Centre, Edmonton, Alberta. <https://cwfis.cfs.nrcan.gc.ca/> | [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) | Fire map, Danger vs fires      |
| Reported fires of 200 ha or more, as of October 28, 2026                    | CWFIS national reported fires service, from provincial, territorial and federal fire agencies                                                                                       | Open Government Licence – Canada                                                             | Fire map                       |
| Daily Fire Weather Index maps, April to September 2026 (layer `public:fwi`) | CWFIS                                                                                                                                                                               | Open Government Licence – Canada                                                             | Danger vs fires                |
| Canadian Climate Normals 1991–2020                                          | Environment and Climate Change Canada                                                                                                                                               | Open Government Licence – Canada                                                             | Season (typical seasons)       |
| ERA5 hourly reanalysis                                                      | Copernicus Climate Change Service (C3S), ECMWF; Hersbach et al. (2020)                                                                                                              | Copernicus licence                                                                           | Season (real and live seasons) |
| ERA5 delivery and place search                                              | [Open-Meteo](https://open-meteo.com/) Historical Weather and Geocoding APIs                                                                                                         | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)                                    | Season                         |
| Provinces, territories and lakes, 1:50m                                     | [Natural Earth](https://www.naturalearthdata.com/), through [sane-topojson](https://github.com/scottcheng/sane-topojson)                                                            | Public domain (Natural Earth), MIT (sane-topojson)                                           | Fire map, Danger vs fires      |

Notices the licences ask for:

- Contains information licensed under the Open Government Licence – Canada.
- Contains modified Copernicus Climate Change Service information 2026. Neither the European Commission nor ECMWF is responsible for any use that may be made of the Copernicus information or data it contains.
- Weather data by Open-Meteo.com (CC BY 4.0). Changed here: daily seasons keep only the noon values, with rain summed over the 24 hours before noon. The old vs new FWI view uses every hour, unchanged, from `src/data/hourly/`.
- The detections behind the CWFIS hotspots come from satellite sensors such as MODIS (NASA) and VIIRS (NASA and NOAA).

The CWFIS files in `src/data/map/` and `legacy/index.html` are processed copies: binned, grouped and sampled as each mode's **Sources and method** pane describes. `docs/decisions/rights-data.md` records why they may be republished.

## Science

- Van Wagner, C.E. (1987). [_Development and structure of the Canadian Forest Fire Weather Index System._](https://ostrnrcan-dostrncan.canada.ca/handle/1845/228434) Canadian Forestry Service, Forestry Technical Report 35.
- Forestry Canada Fire Danger Group (1992). [_Development and structure of the Canadian Forest Fire Behavior Prediction System._](https://ostrnrcan-dostrncan.canada.ca/handle/1845/235421) Information Report ST-X-3.
- Wotton, B.M., Alexander, M.E. and Taylor, S.W. (2009). [_Updates and revisions to the 1992 Canadian Forest Fire Behavior Prediction System._](https://publications.gc.ca/site/eng/9.565261/publication.html) Information Report GLC-X-10.
- Canadian Forest Service Fire Danger Group. _FWI2025_, the first module of the Next Generation CFFDRS: [code](https://github.com/nrcan-cfs-fire/cffdrs-ng) and [information report](https://ostrnrcan-dostrncan.canada.ca/handle/1845/347500).
- The older FWI's late-afternoon estimate is shown against FWI2025 at 17:00 daylight time, after the same information report (p. 30). See `docs/decisions/compare-hour.md`.
- Hersbach, H. et al. (2020). The ERA5 global reanalysis. _Quarterly Journal of the Royal Meteorological Society_ 146(730), 1999–2049.

## Glossary

- Canadian Interagency Forest Fire Centre (CIFFC), [Canadian Wildland Fire Glossary](https://glossary.ciffc.ca), English and French, read on 2026-12-16. The glossary entries marked "CIFFC glossary" take their terms and meanings from it. The meanings are paraphrased in plain words, not copied. The French name for "Crossover" is this project's own, because the CIFFC glossary gives no short French term.

## Software shipped with the app

| Library                                                                                                                     | Licence                   | Use                                             |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------- |
| [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts), commit `5c58ac9`                                                          | GPL-3.0-or-later          | Every older FWI and FBP number                  |
| [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng), commit `ed143d7`, ported to TypeScript in `src/engine/fwi2025.ts` | MPL-2.0                   | FWI2025 numbers in Season's old vs new FWI view |
| [React](https://react.dev/) and React DOM                                                                                   | MIT                       | The interface                                   |
| [three.js](https://threejs.org/) r128                                                                                       | MIT                       | Fire lab's 3D hillside                          |
| [Fontsource](https://fontsource.org/): Pixelify Sans, IBM Plex Sans, IBM Plex Mono                                          | SIL Open Font License 1.1 | Type                                            |

Build and test tools (Vite, TypeScript, Oxlint, Prettier, Vitest, Testing Library, Playwright, axe-core) are not shipped with the app. Their licences are listed in `package-lock.json`.
