// Capture reference outputs of the legacy Fire map set-up for the map data parity test (chunk 9).
//
// Reads legacy/index.html (never edits it), takes the exact legacy source of the `fmap` module from
// its start to the end of `load()` (the hotspot decode, hole-filling, pulses, daily totals, the
// reported-fire matching and the daily danger statistics `dgStats`), runs it in an isolated Node `vm` sandbox with the page's own data blocks,
// and writes src/data/map/__fixtures__/areas.json. It runs the English and the French copies and
// fails if they differ.
//
// Daily totals are stored as numbers; the long per-block arrays are stored as SHA-256 digests of
// their bytes, so the fixture stays small and still catches any single changed value.
//
// Usage: npm run reference:map   (Node 22.12 or later: needs DecompressionStream)

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import * as acorn from 'acorn'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'src/data/map/__fixtures__/areas.json')
const src = fs.readFileSync(path.join(ROOT, 'legacy/index.html'), 'utf8')
const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
const app = scripts[1]
const ast = acorn.parse(app, { ecmaVersion: 'latest', sourceType: 'script' })
const outer = ast.body[0].expression.callee.body.body

function sharedBlock(name) {
  for (const st of outer) {
    if (st.type !== 'VariableDeclaration') continue
    const d = st.declarations.find((x) => x.id.name === name)
    if (d) return app.slice(d.init.start, d.init.end)
  }
  throw new Error(`shared block ${name} not found`)
}
const blocks = ['FIRES2026', 'MAPVEC', 'HOTSPOTS', 'FWIGRID'].map(
  (n) => `const ${n}=${sharedBlock(n)};`,
)

// The fmap module's source from its first statement to the line that starts load(), per copy.
const START = 'const fmap=(function(){'
const END = 'if(!unpackFail)load().catch(failed);'
function fmapSetup(copyIndex) {
  let at = -1
  for (let k = 0; k <= copyIndex; k++) at = app.indexOf(START, at + 1)
  if (at < 0) throw new Error('fmap not found')
  const end = app.indexOf(END, at)
  if (end < 0) throw new Error('fmap load() call not found')
  return app.slice(at + START.length, end)
}

const digest = (a) =>
  crypto
    .createHash('sha256')
    .update(Buffer.from(a.buffer, a.byteOffset, a.byteLength))
    .digest('hex')
const jdigest = (v) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex')

class Path2D {
  moveTo() {}
  lineTo() {}
  closePath() {}
}

async function run(copyIndex) {
  const code = `${blocks.join('\n')}
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],mode="map";
function renderHud(){}
(async function(){${fmapSetup(copyIndex)}
await load();
while(!dgReady)await new Promise(r=>setTimeout(r,5));
return {dgShare,dgNew,N,X,Yc,F1,L1,CI,FL,RT,RX,RY,SZ,CF,CL,CC,REP,newKm,cumKm,activeN,pulses,starts,BB,cellAt:[...cellAt]};
})()`
  const sandbox = {
    window: { DecompressionStream },
    Path2D,
    atob,
    Blob,
    Response,
    DecompressionStream,
    Uint8Array,
    console,
    setTimeout,
  }
  return vm.runInNewContext(code, sandbox)
}

function summary(r) {
  return {
    N: r.N,
    nc: r.CF.length,
    newKm: Array.from(r.newKm),
    cumKm: Array.from(r.cumKm),
    activeN: Array.from(r.activeN),
    // danger: each day's share of rated cells per class (null: no map), and new km² by class (5: no rating)
    dgShare: r.dgShare.map((v) => (v ? Array.from(v) : null)),
    dgNew: r.dgNew.map((v) => Array.from(v)),
    digests: {
      X: digest(r.X),
      Yc: digest(r.Yc),
      F1: digest(r.F1),
      L1: digest(r.L1),
      CI: digest(r.CI),
      FL: digest(r.FL),
      RT: digest(r.RT),
      RX: digest(r.RX),
      RY: digest(r.RY),
      SZ: digest(r.SZ),
      CF: digest(r.CF),
      CL: digest(r.CL),
      CC: digest(r.CC),
      REP: digest(r.REP),
      BB: digest(r.BB),
      pulses: jdigest(r.pulses.map((day) => day.map((p) => [p.c, p.R, p.n, p.x, p.y]))),
      starts: jdigest(r.starts),
      cellAt: jdigest(r.cellAt),
    },
  }
}

// the FR copy comes first in the page, then the EN copy
const fr = summary(await run(0))
const en = summary(await run(1))
if (JSON.stringify(fr) !== JSON.stringify(en)) throw new Error('EN and FR map set-up differ')
fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(en) + '\n')
console.log(`wrote ${path.relative(ROOT, OUT)}: N=${en.N}, ${en.nc} areas`)
