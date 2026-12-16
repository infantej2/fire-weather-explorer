# Port FWI2025 from cffdrs-ng

Date: 2026-12-16 · Issue: #47

## Decision

`src/engine/fwi2025.ts` is a TypeScript port of the hourly FWI2025 code and its daily summary, from [cffdrs-ng](https://github.com/nrcan-cfs-fire/cffdrs-ng) version 2026-08-13, commit `ed143d7`.

## Why a port

- cffdrs-ng is published in C, Python and R, not TypeScript, and the app runs in the browser.
- cffdrs_ts, which the app uses for the older FWI and for FBP, was not used: the published cffdrs-ng code is the reference for FWI2025.

## Licence

- cffdrs-ng moved from GPL-2.0 to MPL-2.0 on 2026-08-13. The port is made from that version, so MPL-2.0 applies.
- `fwi2025.ts` stays under MPL-2.0 and says so at the top. The rest of the repo stays GPL-3.0-or-later. MPL-2.0 section 3.3 allows the two to ship together.
- The two result files in `src/engine/__fixtures__/fwi2025/` are unchanged copies from the same repo.

## Limits

- **Not an FBP input.** The cffdrs-ng README (February 2026 notice) says FWI2025 should not be used as an input to the FBP System. The module is not exported from `index.ts`, and a test fails if the Fire lab's code can reach it.
- **Defaults only.** Start values (85, 6, 15), grass fuel load (0.35 kg/m²), the Boreal Plains curing curve and the July 1 switch from matted to standing grass are fixed at the cffdrs-ng defaults. Solar radiation is estimated, as cffdrs-ng does when none is given.
- **No spring start-up rule.** The older-FWI season builder waits for three warm days. `src/engine/compare.ts` starts both versions at the same noon reading (see `compare-hour.md`).
- **Hourly weather only.** The cffdrs-ng scripts that estimate hourly weather from daily values are not ported.

## Checks

- All 17 calculated hourly columns over 2,623 hours, and every daily column over 109 days, match the published results to 4 decimals (Petawawa, 2007).
- The published daily file was made from hourly results rounded to 4 decimals, so the test rounds them too. Without that, two smoothed columns differ by up to 0.0003.

## Updating

Compare the new cffdrs-ng version with commit `ed143d7`, change the port, replace the two result files and update the commit here, in the file header and in `ATTRIBUTION.md`.
