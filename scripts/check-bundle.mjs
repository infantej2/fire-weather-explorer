// Pass/fail check for chunk 4: the first-load bundle excludes map data.
// Chunk 7 adds: three.js (Fire lab's hillside) loads on demand, not in the first load.
// Chunk 9 adds: Fire map's view, renderers and strings load on demand with the map data.
// Chunk 8 adds: What drives what's view, panes, chart renderer and strings load on demand.
//
// Builds the app plus a probe page that imports the data layer the way the app will
// (seasons statically, map loaders dynamically), then reads Vite's manifest:
//  - every map data file must be a separate, dynamically imported chunk or asset
//  - no entry's static import graph may contain map data
//  - each entry's first-load JavaScript must stay under a size budget
//
// Usage: node scripts/check-bundle.mjs   (exits 1 on failure)

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { build } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'fwp-bundle-'))
const ENTRIES = ['index.html', 'scripts/bundle-probe/index.html']
const MAP_DATA = [
  'src/data/map/basemap.json',
  'src/data/map/fires-2026.json',
  'src/data/map/hotspots.json',
  'src/data/map/fwi-grid.json',
]
const MAP_ASSETS = ['src/data/map/hotspots.bin', 'src/data/map/fwi-grid.bin']
const LAZY_MODULES = ['src/renderers/hillside.ts']
// the UI of Fire map and Danger vs fires: each is an on-demand chunk, and none of their code or text is in the first load
const MAP_UI = [
  'src/components/organisms/MapView.tsx',
  'src/components/organisms/MapPane.tsx',
  'src/components/organisms/AboutMapPane.tsx',
  'src/components/organisms/DangerPane.tsx',
  'src/components/organisms/AboutDangerPane.tsx',
  'src/renderers/map.ts',
]
// distinctive text of the map renderer (a property name) and of the map strings, EN and FR
const MAP_UI_MARKERS = [
  'lightningLabel',
  'Pixel map of Canada',
  'Carte du Canada en pixels',
  'Was the danger high where fires burned?',
  'Le danger était-il élevé là où les feux ont brûlé?',
]
// the UI of What drives what: each is an on-demand chunk, and none of its code or text is in the first load
const EXPLORE_UI = [
  'src/components/organisms/ExploreView.tsx',
  'src/components/organisms/ExplorePane.tsx',
  'src/components/organisms/AboutExplorePane.tsx',
]
// distinctive text of the chart renderer and of the mode's strings and Sources tab, EN and FR
const EXPLORE_UI_MARKERS = [
  'stroke-dasharray="4 4"',
  'How much does wind push ISI?',
  'À quel point le vent fait-il monter l’IPI?',
  'Sources and method: What drives what',
  'Sources et méthode : Qui influe sur quoi',
]
const FIRST_LOAD_BUDGET = 400 * 1024 // bytes of JS before any user action

await build({
  root: ROOT,
  logLevel: 'warn',
  build: {
    outDir: OUT,
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      input: Object.fromEntries(ENTRIES.map((e, i) => [`e${i}`, path.join(ROOT, e)])),
    },
  },
})

const manifest = JSON.parse(fs.readFileSync(path.join(OUT, '.vite/manifest.json'), 'utf8'))
const fail = []

function staticGraph(key, seen = new Set()) {
  if (seen.has(key)) return seen
  seen.add(key)
  for (const k of manifest[key]?.imports ?? []) staticGraph(k, seen)
  return seen
}

for (const entry of ENTRIES) {
  if (!manifest[entry]) {
    fail.push(`${entry}: missing from manifest`)
    continue
  }
  const graph = staticGraph(entry)
  const files = [...graph].map((k) => manifest[k].file)
  const bytes = files.reduce((n, f) => n + fs.statSync(path.join(OUT, f)).size, 0)
  const leaked = [...graph].filter((k) => k.startsWith('src/data/map/'))
  const assets = [...graph].flatMap((k) => manifest[k].assets ?? [])
  if (leaked.length) fail.push(`${entry}: map modules in the first load: ${leaked.join(', ')}`)
  if (assets.some((a) => a.endsWith('.bin')))
    fail.push(`${entry}: map binary referenced by the first load`)
  if (bytes > FIRST_LOAD_BUDGET)
    fail.push(`${entry}: first-load JS ${bytes} B over budget ${FIRST_LOAD_BUDGET} B`)
  const three = [...graph].filter(
    (k) => k.includes('node_modules/three/') || LAZY_MODULES.includes(k),
  )
  if (three.length) fail.push(`${entry}: three.js in the first load: ${three.join(', ')}`)
  // Map data must not be inlined into a first-load file either: look for a distinctive marker.
  const text = files.map((f) => fs.readFileSync(path.join(OUT, f), 'utf8')).join('\n')
  for (const marker of ['"lakes"', '"roots"', '"miss"', '"startDayOfYear"']) {
    if (text.includes(marker)) fail.push(`${entry}: first load contains map data (${marker})`)
  }
  for (const marker of MAP_UI_MARKERS) {
    if (text.includes(marker)) fail.push(`${entry}: first load contains Fire map UI (${marker})`)
  }
  for (const marker of EXPLORE_UI_MARKERS) {
    if (text.includes(marker))
      fail.push(`${entry}: first load contains What drives what UI (${marker})`)
  }
  // three.js's own messages name its classes; none may be in a first-load file
  if (text.includes('THREE.WebGLRenderer'))
    fail.push(`${entry}: first load contains three.js (THREE.WebGLRenderer)`)
  console.log(`${entry}: first load ${files.length} file(s), ${(bytes / 1024).toFixed(1)} KB`)
}

for (const key of MAP_DATA) {
  const m = manifest[key]
  if (!m) fail.push(`${key}: not emitted as its own chunk`)
  else if (!m.isDynamicEntry) fail.push(`${key}: not loaded on demand`)
  else
    console.log(
      `${key}: own chunk ${m.file}, ${(fs.statSync(path.join(OUT, m.file)).size / 1024).toFixed(0)} KB, on demand`,
    )
}
for (const key of LAZY_MODULES) {
  const m = manifest[key]
  if (!m) fail.push(`${key}: not emitted as its own chunk`)
  else if (!m.isDynamicEntry) fail.push(`${key}: not loaded on demand`)
  else {
    const kb = fs.statSync(path.join(OUT, m.file)).size / 1024
    const hasThree = fs.readFileSync(path.join(OUT, m.file), 'utf8').includes('THREE.WebGLRenderer')
    if (!hasThree) fail.push(`${key}: three.js is not in its chunk`)
    console.log(`${key}: own chunk ${m.file} with three.js, ${kb.toFixed(0)} KB, on demand`)
  }
}
for (const key of [...MAP_UI, ...EXPLORE_UI]) {
  const m = manifest[key]
  if (!m) fail.push(`${key}: not emitted as its own chunk`)
  else if (!m.isDynamicEntry) fail.push(`${key}: not loaded on demand`)
  else
    console.log(
      `${key}: own chunk ${m.file}, ${(fs.statSync(path.join(OUT, m.file)).size / 1024).toFixed(0)} KB, on demand`,
    )
}
const allAssets = new Set(Object.values(manifest).flatMap((m) => [m.file, ...(m.assets ?? [])]))
for (const key of MAP_ASSETS) {
  const m = manifest[key]
  if (!m || !allAssets.has(m.file)) fail.push(`${key}: not emitted as an asset`)
  else
    console.log(
      `${key}: asset ${m.file}, ${(fs.statSync(path.join(OUT, m.file)).size / 1024).toFixed(0)} KB, fetched on demand`,
    )
}

fs.rmSync(OUT, { recursive: true, force: true })
if (fail.length) {
  console.error('FAIL\n' + fail.map((f) => '  ' + f).join('\n'))
  process.exit(1)
}
console.log(
  'PASS: first-load bundle excludes map data, the map UI, the What drives what UI and three.js',
)
