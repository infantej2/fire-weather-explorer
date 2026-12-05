# Rights check 2: CWFIS data

Date: 2026-12-05 · Issue: #2 · Status: **settled**

## Answer

The processed CWFIS files may be republished in this repo and the hosted app, **with attribution under the Open Government Licence – Canada**. They stay in `legacy/index.html` and `src/data/map/`, and nothing is purged from history.

| File in this repo                     | CWFIS source                               | Licence stated by CWFIS                                                 |
| ------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------- |
| `src/data/map/hotspots.json` + `.bin` | Fire M3 hotspots, layer `public:hotspots`  | Open Government Licence – Canada (Datamart metadata `fm3`)              |
| `src/data/map/fires-2026.json`        | National reported fires service            | Open Government Licence – Canada (Datamart metadata `activefires`)      |
| `src/data/map/fwi-grid.json` + `.bin` | Daily FWI maps, layer `public:fwi` (WCS)   | Open Government Licence – Canada (FWI grids metadata, "Use Limitation") |
| `legacy/index.html`                   | The same three datasets, as base64 or JSON | As above                                                                |

## Why

- The [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) lets anyone copy, modify, publish, adapt and distribute the information, for any lawful purpose, worldwide and for free.
- Conditions: credit the source, using the provider's attribution statement if it gives one, and link to the licence where possible. Don't suggest official status or endorsement, and don't use the provider's names, crests or logos beyond crediting.
- All data was downloaded by the maintainer, on his own time, from the public CWFIS web services (`cwfis.cfs.nrcan.gc.ca`), the same way any member of the public can. Nothing came from internal systems or work access.

## How the conditions are met

- **Attribution:** About in the app (EN and FR) says "Contains information licensed under the Open Government Licence – Canada" with a link, and names CWFIS, Natural Resources Canada and each layer. The Fire map and Danger vs fires source panes give the dates, layers and counts. `ATTRIBUTION.md` repeats this for the repo (from #12).
- **Changes made are described:** both source panes list what the app does to the data (1 km blocks, fire areas, the 15 km FWI sample, rounding).
- **No endorsement:** see `rights-publishing.md`.

## Things checked and set aside

- **End-User Agreement:** some older CWFIS metadata PDFs also mention an end-user agreement for accessing the data. The current Datamart metadata for each of these products names only the Open Government Licence. This decision follows the Datamart. If CWFIS ever says otherwise, the fallback is the purge plan in #12.
- **Third-party rights:** the licence does not cover rights the provider can't license. The hotspots come from satellite sensors run by NASA and NOAA, which release that data openly, and CWFIS republishes it under the licence above. The reported fires come from provincial and territorial agencies through CWFIS, which publishes them under the licence above. About credits both.

## If this ever changes

Remove the three datasets from `src/data/map/` and `legacy/index.html`, then purge them from history with `git filter-repo` (#12 has the steps). That is irreversible and needs the maintainer's OK.
