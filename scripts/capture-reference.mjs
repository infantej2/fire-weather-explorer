// Capture reference outputs from the legacy app for the engine parity tests (chunk 3).
//
// Reads legacy/index.html (never edits it), pulls out the exact legacy source of the
// cffdrs_ts bundle and the engine functions, runs that code in an isolated Node `vm`
// sandbox, and writes JSON fixtures to src/engine/__fixtures__/.
//
// It runs the English and the French copies of the engine code and fails if their
// numbers differ, so the fixtures stand for both.
//
// Usage: npm run reference:capture   (on Linux with Node 24, as CI runs: other Node versions and
// operating systems can differ in the last bits of some Math functions, up to about 1e-11, which
// the tests tolerate but which would show up as noise in the fixture diff)

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import * as acorn from 'acorn'

const ROOT = path.resolve(import.meta.dirname, '..')
const LEGACY = path.join(ROOT, 'legacy/index.html')
const OUT = path.join(ROOT, 'src/engine/__fixtures__')
const src = fs.readFileSync(LEGACY, 'utf8')

// ---- 1. the two inline scripts
const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
if (scripts.length !== 2) throw new Error(`expected 2 inline scripts, found ${scripts.length}`)
const [cffdrsBundle, app] = scripts

// ---- 2. find the FR and EN copies inside the app script
const ast = acorn.parse(app, { ecmaVersion: 'latest', sourceType: 'script' })
const outerBody = ast.body[0].expression.callee.body.body // (function(){ ... })()
const switchStmt = outerBody.find(
  (s) => s.type === 'ExpressionStatement' && s.expression.callee?.type === 'ConditionalExpression',
)
const unparen = (n) => (n.type === 'ParenthesizedExpression' ? n.expression : n)
const copies = {
  fr: unparen(switchStmt.expression.callee.consequent).body.body,
  en: unparen(switchStmt.expression.callee.alternate).body.body,
}

// Names to pull from the core of each copy, and from the lab module.
const CORE = [
  'N',
  'YEAR',
  'dateOf',
  'doy',
  'MADE_SITE',
  'SITE',
  'CLASSES',
  'cls',
  'clamp',
  'REAL',
  'rng',
  'gauss',
  'r1',
  'MADE',
  'made',
  'NORMALS',
  'MLEN',
  'monthPos',
  'interp',
  'typical',
  'real',
  'seasonFor',
  'startDay',
  'startOf',
  'compute',
  'BRUSH',
]
const LAB = ['FUELS', 'dayv', 'eff', 'run']

function declNames(stmt) {
  if (stmt.type === 'FunctionDeclaration') return [stmt.id.name]
  if (stmt.type === 'VariableDeclaration') return stmt.declarations.map((d) => d.id.name)
  return []
}

function pick(body, wanted, what) {
  const found = new Map()
  for (const st of body) {
    for (const n of declNames(st)) {
      if (wanted.includes(n)) found.set(st, app.slice(st.start, st.end))
    }
  }
  const have = new Set([...found.keys()].flatMap(declNames))
  const missing = wanted.filter((n) => !have.has(n))
  if (missing.length) throw new Error(`${what}: not found in legacy source: ${missing.join(', ')}`)
  return [...found.values()]
}

function labBody(body) {
  for (const st of body) {
    if (st.type !== 'VariableDeclaration') continue
    const d = st.declarations.find((x) => x.id.name === 'lab')
    if (d) return d.init.callee.body.body
  }
  throw new Error('lab module not found')
}

// ---- 3. the reference cases
const FBP_WEATHER = [
  { ffmc: 85, bui: 40, ws: 10 },
  { ffmc: 90, bui: 60, ws: 20 },
  { ffmc: 93, bui: 90, ws: 30 },
  { ffmc: 96, bui: 120, ws: 45 },
]
const FBP_LAB = { pc: 50, cur: 80, ps: 15, wd: 0 } // the lab's default inputs
const FBP_DAY = 102 // Jul 12 in the 2026 season (the lab reads jd from the selected day)
const TYPICAL_SEEDS = [1, 2, 3, 4, 5]
// Two days so both sides of each brush's min/max are exercised.
const BRUSH_DAYS = [
  { T: 24, H: 40, W: 15, R: 0 },
  { T: 10, H: 95, W: 5, R: 3 },
]
// Values at and around the danger class bounds, plus the odd ones.
const DANGER_EDGES = [
  -1,
  0,
  4.999999,
  5,
  5.000001,
  9.999999,
  10,
  19.999999,
  20,
  29.999999,
  30,
  1000,
  'Infinity',
  'NaN',
]
// Extra Fire lab cases that vary the inputs the main grid holds fixed.
const FBP_EXTRA_WEATHER = { ffmc: 90, bui: 60, ws: 20 }
const FBP_WIND_DIRS = [-90, 45, 270]
const FBP_DAYS = [10, 170] // Apr 11 and Sep 18: spring and autumn foliar moisture
const FBP_PC = [0, 25, 100] // M-1, M-2
const FBP_CUR = [40, 60, 100] // O-1a, O-1b
const FBP_REAL_SITE = 'jas2024' // a real site, with a different latitude, longitude and elevation

// Harness appended inside the sandboxed script, so it sees the legacy `let`/`const` bindings.
const HARNESS = `
  let series = [], days = [], sel = 0;
  const st = { fuel: 'C2', pc: ${FBP_LAB.pc}, cur: ${FBP_LAB.cur}, ps: ${FBP_LAB.ps}, wd: ${FBP_LAB.wd}, et: 60 };
  const ovr = { ws: null, ffmc: null, bui: null };
  globalThis.__api = {
    sources() {
      const out = [];
      for (const id of Object.keys(REAL)) out.push({ kind: 'real', id });
      for (const id of Object.keys(MADE)) out.push({ kind: 'made', id });
      for (const id of Object.keys(NORMALS)) for (const seed of ${JSON.stringify(TYPICAL_SEEDS)}) out.push({ kind: 'typical', id, seed });
      return out;
    },
    season(s) {
      const ds = seasonFor(s);
      const codes = compute(ds);
      return { source: s, year: YEAR, site: { ...SITE }, startDay, days: ds,
        codes: codes.map((c) => ({ ...c, dangerClass: CLASSES.indexOf(cls(c.fwi)) })) };
    },
    fbp(fuel, w, flat, et, o = {}) {
      SITE = o.site ? { lat: REAL[o.site].lat, lon: REAL[o.site].lon, elev: REAL[o.site].elev } : MADE_SITE;
      YEAR = 2026; sel = o.day ?? ${FBP_DAY};
      st.pc = o.pc ?? ${FBP_LAB.pc}; st.cur = o.cur ?? ${FBP_LAB.cur}; st.wd = o.wd ?? ${FBP_LAB.wd}; st.ps = ${FBP_LAB.ps};
      ovr.ffmc = w.ffmc; ovr.bui = w.bui; ovr.ws = w.ws;
      return { input: { fuel, ...w, flat, et, site: { ...SITE }, day: sel, jd: doy(sel), pc: st.pc, cur: st.cur, ps: st.ps, wd: st.wd },
        output: run(fuel, et, flat) };
    },
    danger(values) {
      return values.map((v) => { const x = v === 'NaN' ? NaN : v === 'Infinity' ? Infinity : v; return { fwi: v, dangerClass: CLASSES.indexOf(cls(x)) }; });
    },
    fuels() { return FUELS.map((f) => f[0]); },
    brushes(day) { return Object.keys(BRUSH).map((k) => ({ brush: k, input: day, output: BRUSH[k].f({ ...day }) })); },
    data() { return { REAL, NORMALS, MADE_SITE, classes: CLASSES.map((c) => c.max) }; },
  };
`

function runCopy(lang) {
  const body = copies[lang]
  const code = [
    cffdrsBundle,
    'const CF = CFFDRS;',
    ...pick(body, CORE, `${lang} core`),
    ...pick(labBody(body), LAB, `${lang} lab`),
    HARNESS,
  ].join('\n')
  const ctx = vm.createContext({ Math, Date, JSON, Object, Array, Number, String, Infinity, NaN })
  vm.runInContext(code, ctx, { filename: `legacy-${lang}.js` })
  const api = ctx.__api
  const seasons = api.sources().map((s) => api.season(s))
  const fbp = []
  for (const fuel of api.fuels())
    for (const w of FBP_WEATHER)
      for (const flat of [true, false])
        for (const et of [60, 120]) fbp.push(api.fbp(fuel, w, flat, et))
  const x = FBP_EXTRA_WEATHER
  for (const fuel of api.fuels()) {
    for (const wd of FBP_WIND_DIRS) fbp.push(api.fbp(fuel, x, false, 60, { wd }))
    for (const day of FBP_DAYS) fbp.push(api.fbp(fuel, x, false, 60, { day }))
    fbp.push(api.fbp(fuel, x, false, 60, { site: FBP_REAL_SITE }))
    if (fuel === 'M1' || fuel === 'M2')
      for (const pc of FBP_PC) fbp.push(api.fbp(fuel, x, false, 60, { pc }))
    if (fuel === 'O1a' || fuel === 'O1b')
      for (const cur of FBP_CUR) fbp.push(api.fbp(fuel, x, false, 60, { cur }))
  }
  return {
    seasons,
    fbp,
    brushes: BRUSH_DAYS.flatMap((d) => api.brushes(d)),
    danger: api.danger(DANGER_EDGES),
    data: api.data(),
  }
}

const en = runCopy('en')
const fr = runCopy('fr')

// ---- 4. FR and EN must agree on every number (display names differ, so compare numbers only)
const numbersOnly = (x) =>
  JSON.stringify(x, (k, v) =>
    typeof v === 'number' && !Number.isFinite(v)
      ? String(v)
      : typeof v === 'string' &&
          k !== 'kind' &&
          k !== 'id' &&
          k !== 'ft' &&
          k !== 'fuel' &&
          k !== 'brush'
        ? undefined
        : v,
  )
for (const part of ['seasons', 'fbp', 'brushes', 'danger']) {
  if (numbersOnly(en[part]) !== numbersOnly(fr[part]))
    throw new Error(`FR and EN copies differ in ${part}`)
}

// ---- 5. write fixtures
fs.mkdirSync(OUT, { recursive: true })
const meta = {
  generatedBy: 'scripts/capture-reference.mjs',
  legacyFile: 'legacy/index.html',
  cffdrsCommit: (cffdrsBundle.match(/commit (\w+)/) ?? [])[1],
  note: 'Do not edit. Regenerate with `node scripts/capture-reference.mjs`.',
}
// JSON has no NaN or Infinity: store them as strings so they survive the round trip.
const nonFinite = (_k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)
const write = (name, value) =>
  fs.writeFileSync(path.join(OUT, name), JSON.stringify({ meta, ...value }, nonFinite) + '\n')

write('seasons.json', { seasons: en.seasons })
write('fbp.json', { cases: en.fbp })
write('brushes.json', { cases: en.brushes })
write('danger.json', { cases: en.danger })
write('inputs.json', {
  real: en.data.REAL,
  normals: en.data.NORMALS,
  madeSite: en.data.MADE_SITE,
  dangerClassMax: en.data.classes,
})

console.log(
  `seasons ${en.seasons.length}, fbp cases ${en.fbp.length}, brushes ${en.brushes.length}, danger ${en.danger.length}; FR and EN agree`,
)
