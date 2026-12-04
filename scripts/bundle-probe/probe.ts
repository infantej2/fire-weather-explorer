// Imports the data layer the way the app will: seasons up front, map data on demand.
// scripts/check-bundle.mjs builds this page and checks that map data stays out of its first load.
import { SEASON_DATA } from '../../src/data/index.ts'

console.log(Object.keys(SEASON_DATA.real).length)
document.addEventListener('click', async () => {
  const map = await import('../../src/data/map/index.ts')
  const [base, fires, hotspots, grid] = await Promise.all([
    map.loadBaseMap(),
    map.loadReportedFires(),
    map.loadHotspots(),
    map.loadFwiGrid(),
  ])
  console.log(base.ids.length, fires.rows.length, hotspots.meta.N, grid.meta.days)
})
