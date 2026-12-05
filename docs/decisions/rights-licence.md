# Rights check 1: licence

Date: 2026-12-05 · Issue: #2 · Status: **settled** (one question asked upstream, not blocking)

## Answer

This repo stays **GPL-3.0-or-later**.

## Why

- Every FWI and FBP number comes from [cffdrs_ts](https://github.com/cffdrs/cffdrs_ts), pinned at commit `5c58ac9` (see `cffdrs-ts-pin.md`). Its `package.json` declares `GPL-3.0-or-later`, and `package-lock.json` records the same. GPL-3.0-or-later code can be combined with this repo's GPL-3.0-or-later code.
- The other code dependencies are permissive: three.js (MIT), React (MIT), sane-topojson (MIT), and the fonts (SIL Open Font License). None of them limits the choice.
- The app shows its own source link and licence in About (`src/i18n/sources.*.json`), as GPL section 6 asks for a hosted copy.

## Open question (upstream, not ours to settle)

The R package [cffdrs](https://CRAN.R-project.org/package=cffdrs) is listed on CRAN as **GPL-2**, and cffdrs_ts is its TypeScript version, listed as GPL-3.0-or-later. If cffdrs_ts was ported from the R code, the move from GPL-2 to GPL-3-or-later is the upstream authors' call. Both packages live under the same `cffdrs` GitHub organization, so it is likely intended, but neither CRAN nor the pinned package metadata says so.

- What we do: ask on the cffdrs_ts repo, as a GitHub issue that the maintainer approves before it is posted.
- Why it doesn't block: this repo uses cffdrs_ts under the licence cffdrs_ts states, and doesn't copy any R code. If upstream ever changed the licence, the fix is to follow it in a new pin (see `cffdrs-ts-pin.md`).

## Record

| Date       | What                                             |
| ---------- | ------------------------------------------------ |
| 2026-12-05 | Licences checked; question drafted for cffdrs_ts |
|            | Issue posted: (link)                             |
|            | Upstream answer: (summary)                       |
