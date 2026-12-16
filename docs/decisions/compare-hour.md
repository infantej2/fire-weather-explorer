# How the older FWI and FWI2025 are compared

Date: 2026-12-16 · Issue: #48

## Decision

Season's "Old vs new FWI" view puts the older FWI beside FWI2025 **at 17:00 daylight time**. FWI2025's own daily peak is shown separately.

## Why 17:00

- The older FWI takes one reading at about 13:00 daylight time and estimates the late-afternoon peak from it.
- The FWI2025 information report says the older system never defined one exact hour for that estimate, and that training material often used 16:00 or 17:00 (p. 30).
- Comparing the older FWI with FWI2025 at 13:00 would be too low, and with FWI2025's own peak would mix in a different time of day.

## Same weather, same start

- Both versions use the same hourly ERA5 weather. The older one reads noon standard time, as the app always has.
- Both start from the same values (85, 6, 15) at the noon reading of the day before codes start, so they count the same rain from then on.
- Daylight time here is one hour ahead of the standard time the app works out from longitude. Real time zones can differ by an hour.
- Edits to a day change one reading, which FWI2025 can't use. The view keeps the weather as loaded and says so.

## Data

- `src/data/hourly/*.bin` holds the hours behind the five real seasons. `scripts/fetch-hourly.mjs` rebuilds it.
- `src/engine/compare.test.ts` checks that its noon values equal the daily values in `seasons/real.json` for every day. Two seasons needed a ground height in the request for that, because their coordinates had been rounded.
- Live seasons keep the hours they download. Typical and invented seasons have one reading a day, so the view offers a real season instead.
