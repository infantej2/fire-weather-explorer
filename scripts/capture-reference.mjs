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

// Source text of a top-level `$("<id>").onclick=...` statement.
function handlerSource(body, id) {
  for (const st of body) {
    const t = app.slice(st.start, st.end)
    if (t.startsWith(`$("${id}").onclick=`)) return t
  }
  throw new Error(`handler for #${id} not found`)
}

// Slice of `text` from the first `from` through the end of the first `through` after it.
function between(text, from, through) {
  const a = text.indexOf(from)
  const b = text.indexOf(through, a)
  if (a < 0 || b < 0) throw new Error(`slice not found: ${from} ... ${through}`)
  return text.slice(a, b + through.length)
}

// The live-weather logic, cut from the legacy click handlers into plain functions.
function liveFunctions(body) {
  const find = handlerSource(body, 'liveFind')
  const load = handlerSource(body, 'liveLoad')
  const filter = between(find, 'const rs=', 'livePlaces=rs.filter')
  const filterEnd = find.indexOf(';', find.indexOf('livePlaces=rs.filter')) + 1
  const loop = between(load, 'const h=j.hourly', 'if(T.length<N)throw new Error("short");')
  const idLine = between(load, 'const id=', ';')
  return `
    function __liveFilter(j) { let livePlaces; ${find.slice(find.indexOf(filter), filterEnd)} return livePlaces; }
    function __liveDays(j, p, y) { ${loop} ${idLine} return { T, H, W, R, id }; }
  `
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
    liveFilter(j) { return __liveFilter(j); },
    liveDays(j, p, y) { try { return __liveDays(j, p, y); } catch (e) { return { error: e.message }; } },
    brushes(day) { return Object.keys(BRUSH).map((k) => ({ brush: k, input: day, output: BRUSH[k].f({ ...day }) })); },
    data() { return { REAL, NORMALS, MADE_SITE, classes: CLASSES.map((c) => c.max) }; },
  };
`

// ---- live-weather cases: synthetic Open-Meteo responses (deterministic)
function lcg(seed) {
  let x = seed >>> 0
  return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296
}
function hourly(seed, hours, opts = {}) {
  const r = lcg(seed)
  const h = {
    time: [],
    temperature_2m: [],
    relative_humidity_2m: [],
    wind_speed_10m: [],
    precipitation: [],
  }
  for (let k = 0; k < hours; k++) {
    h.time.push(k)
    h.temperature_2m.push(opts.missingAt === k ? null : Math.round((-5 + r() * 40) * 100) / 100)
    h.relative_humidity_2m.push(Math.round((10 + r() * 90) * 10) / 10)
    h.wind_speed_10m.push(Math.round(r() * 450) / 10)
    h.precipitation.push(r() < 0.1 ? null : r() < 0.8 ? 0 : Math.round(r() * 80) / 10)
  }
  return { hourly: h }
}
const FULL_HOURS = 184 * 24 // Mar 31 to Sep 30
const LIVE_PLACES = [
  {
    id: 5955902,
    name: 'Fort McMurray',
    admin1: 'Alberta',
    latitude: 56.72,
    longitude: -111.38,
    elevation: 370,
    country_code: 'CA',
  },
  {
    id: 6094817,
    name: 'Ottawa',
    latitude: 45.41,
    longitude: -75.7,
    elevation: 70,
    country_code: 'CA',
  },
  { id: 6185377, name: 'Yellowknife', latitude: 62.45, longitude: -114.37, country_code: 'CA' },
  {
    id: 5856195,
    name: 'Honolulu',
    latitude: 21.31,
    longitude: -157.86,
    elevation: 6,
    country_code: 'US',
  },
  { name: 'Berlin', latitude: 52.52, longitude: 13.41, elevation: 34, country_code: 'DE' },
]
const LIVE_CASES = [
  ...LIVE_PLACES.map((p, i) => ({
    place: p,
    year: 2021 + i,
    response: hourly(100 + i, FULL_HOURS),
  })),
  { place: LIVE_PLACES[0], year: 2025, response: hourly(200, FULL_HOURS - 30) }, // short
  {
    place: LIVE_PLACES[1],
    year: 2025,
    response: hourly(201, FULL_HOURS, { missingAt: 24 * 50 + 17 }),
  }, // missing
]
const GEOCODE_CASES = [
  {
    results: [
      { name: 'Paris', latitude: 48.85, longitude: 2.35, country_code: 'FR' },
      { name: 'Paris', admin1: 'Ontario', latitude: 43.2, longitude: -80.38, country_code: 'CA' },
      { name: 'Bad lat', latitude: 95, longitude: 0, country_code: 'CA' },
      { name: 'No coords', country_code: 'CA' },
      { latitude: 1, longitude: 1 },
      null,
      { name: 'Paris', admin1: 'Texas', latitude: 33.66, longitude: -95.56, country_code: 'US' },
      { name: 'Parisville', latitude: 'x', longitude: 2 },
    ],
  },
  {},
  { results: 'nope' },
  null,
]

function runCopy(lang) {
  const body = copies[lang]
  const code = [
    cffdrsBundle,
    'const CF = CFFDRS;',
    ...pick(body, CORE, `${lang} core`),
    ...pick(labBody(body), LAB, `${lang} lab`),
    liveFunctions(body),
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
  const live = {
    places: GEOCODE_CASES.map((j) => ({ response: j, places: api.liveFilter(j) })),
    seasons: LIVE_CASES.map((c) => ({ ...c, result: api.liveDays(c.response, c.place, c.year) })),
  }
  return {
    seasons,
    live,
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
for (const part of ['seasons', 'fbp', 'brushes', 'danger', 'live']) {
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
write('live.json', en.live)
write('inputs.json', {
  real: en.data.REAL,
  normals: en.data.NORMALS,
  madeSite: en.data.MADE_SITE,
  dangerClassMax: en.data.classes,
})

console.log(
  `seasons ${en.seasons.length}, fbp cases ${en.fbp.length}, brushes ${en.brushes.length}, danger ${en.danger.length}; FR and EN agree`,
)
