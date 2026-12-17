// Extract the bundled datasets from legacy/index.html into typed data files (chunk 4).
//
// Reads legacy/index.html (never edits it) and writes:
//   src/data/seasons/real.json      real past seasons: site, year, fire day, focus day, daily T/H/W/R
//   src/data/seasons/normals.json   1991-2020 climate normals per place (station, site, monthly values)
//   src/data/seasons/made-site.json site used for invented seasons
//   src/data/map/basemap.json       provinces, other land and lakes (Natural Earth), delta-encoded
//   src/data/map/fires-2026.json    reported 2026 fires
//   src/data/map/hotspots.json      hotspot metadata + cluster roots;  hotspots.bin: raw deflate bytes
//   src/data/map/fwi-grid.json      daily FWI grid metadata;           fwi-grid.bin: raw deflate bytes
//   src/i18n/seasons.en.json, src/i18n/seasons.fr.json   display names and notes for the seasons
//   src/i18n/guides.en.json, src/i18n/guides.fr.json     the How to use guide for each mode
//
// The .bin files hold exactly the bytes the legacy app kept as base64 text, so decoding them gives
// the same values. Display text goes to src/i18n; numbers go to src/data.
//
// Usage: node scripts/extract-legacy-data.mjs           write the files
//        node scripts/extract-legacy-data.mjs --check   fail if the committed files differ

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import * as acorn from 'acorn'

const ROOT = path.resolve(import.meta.dirname, '..')
const CHECK = process.argv.includes('--check')
const src = fs.readFileSync(path.join(ROOT, 'legacy/index.html'), 'utf8')

const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
const app = scripts[1]
const ast = acorn.parse(app, { ecmaVersion: 'latest', sourceType: 'script' })
const outer = ast.body[0].expression.callee.body.body
const unparen = (n) => (n.type === 'ParenthesizedExpression' ? n.expression : n)
const sw = outer.find(
  (s) => s.type === 'ExpressionStatement' && s.expression.callee?.type === 'ConditionalExpression',
)
const copies = {
  fr: unparen(sw.expression.callee.consequent).body.body,
  en: unparen(sw.expression.callee.alternate).body.body,
}

// Shared data blocks: one `const NAME={...};` (or `[...]`) declaration each, valid JSON.
function sharedBlock(name) {
  for (const st of outer) {
    if (st.type !== 'VariableDeclaration') continue
    const d = st.declarations.find((x) => x.id.name === name)
    if (d) return JSON.parse(app.slice(d.init.start, d.init.end))
  }
  throw new Error(`shared block ${name} not found`)
}

// Per-language object literals, evaluated in a sandbox (they are JS, not JSON).
function copyValues(lang, names) {
  const out = {}
  for (const st of copies[lang]) {
    if (st.type !== 'VariableDeclaration') continue
    for (const d of st.declarations) {
      if (names.includes(d.id.name)) {
        out[d.id.name] = vm.runInNewContext('(' + app.slice(d.init.start, d.init.end) + ')')
      }
    }
  }
  const missing = names.filter((n) => !(n in out))
  if (missing.length) throw new Error(`${lang}: not found: ${missing.join(', ')}`)
  return out
}

const en = copyValues('en', ['REAL', 'NORMALS', 'MADE', 'MADE_SITE', 'FOCUS'])
const fr = copyValues('fr', ['REAL', 'NORMALS', 'MADE', 'MADE_SITE', 'FOCUS'])

// Numbers must be identical in both copies; only text may differ.
const numeric = (o) =>
  JSON.stringify(o, (k, v) => (typeof v === 'string' && k !== '' ? undefined : v))
for (const k of ['REAL', 'NORMALS', 'MADE_SITE', 'FOCUS']) {
  if (numeric(en[k]) !== numeric(fr[k])) throw new Error(`EN and FR ${k} numbers differ`)
}

// ---- seasons
const REAL_TEXT = ['place', 'note', 'fireLabel']
const real = {}
for (const [id, r] of Object.entries(en.REAL)) {
  const known = [...REAL_TEXT, 'year', 'lat', 'lon', 'elev', 'fireDay', 'T', 'H', 'W', 'R']
  const extra = Object.keys(r).filter((k) => !known.includes(k))
  if (extra.length) throw new Error(`REAL.${id}: unexpected keys ${extra}`)
  real[id] = {
    year: r.year,
    lat: r.lat,
    lon: r.lon,
    elev: r.elev,
    fireDay: r.fireDay,
    focusDay: en.FOCUS[id],
    T: r.T,
    H: r.H,
    W: r.W,
    R: r.R,
  }
}
const normals = {}
for (const [id, n] of Object.entries(en.NORMALS)) {
  normals[id] = {
    station: n.station,
    lat: n.lat,
    lon: n.lon,
    elev: n.elev,
    Tx: n.Tx,
    P: n.P,
    Pd: n.Pd,
    RH: n.RH,
  }
}
const strings = (c) => ({
  real: Object.fromEntries(
    Object.entries(c.REAL).map(([id, r]) => [
      id,
      Object.fromEntries(REAL_TEXT.map((k) => [k, r[k]])),
    ]),
  ),
  made: c.MADE,
  normals: Object.fromEntries(Object.entries(c.NORMALS).map(([id, n]) => [id, { place: n.place }])),
})

// Words that changed after the migration (#65). Each must still be found in the legacy text.
const REWORDED = {
  en: [
    ['with Play days or', 'with Run days or'],
    ['There is no season play here', 'There is no season time-lapse here'],
    ['This is the only play button in Fire lab', 'This is the only time-lapse in Fire lab'],
    ['"lead":"Press Play"', '"lead":"Press Run"'],
    ['It replays what satellites saw in 2026', 'It shows what satellites saw in 2026'],
  ],
  fr: [
    [
      'Il rejoue, jour après jour, ce que les satellites ont vu',
      'Il montre, jour après jour, ce que les satellites ont vu',
    ],
  ],
}
function reword(lang, guide) {
  let s = JSON.stringify(guide)
  for (const [was, now] of REWORDED[lang]) {
    if (!s.includes(was)) throw new Error(`${lang} guide: "${was}" not found`)
    s = s.replaceAll(was, now)
  }
  return JSON.parse(s)
}

// ---- how-to-use guides, from the guide dialog in each language's markup
function guides(lang) {
  const dialogs = [...src.matchAll(/<dialog id="guideDlg"[\s\S]*?<\/dialog>/g)].map((m) => m[0])
  if (dialogs.length !== 2) throw new Error('expected 2 guide dialogs')
  const d = lang === 'en' ? dialogs[0] : dialogs[1]
  const text = (html) =>
    html
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  const one = (re, h, what) => {
    const m = h.match(re)
    if (!m) throw new Error(`${lang} guide: ${what} not found`)
    return m[1]
  }
  const out = {
    heading: text(one(/<span id="guideTitle">([\s\S]*?)<\/span>/, d, 'heading')),
    close: one(/id="guideX" aria-label="([^"]+)"/, d, 'close label'),
    ok: text(one(/id="guideOk">([\s\S]*?)<\/button>/, d, 'ok')),
    foot: { lead: '', bold: '', tail: '' },
    modes: {},
  }
  const foot = one(/<div class="gfoot"><span class="help">([\s\S]*?)<\/span>/, d, 'foot')
  const fm = foot.match(/^([\s\S]*?)<b>([\s\S]*?)<\/b>([\s\S]*)$/)
  out.foot = { lead: fm[1], bold: fm[2], tail: fm[3] }
  for (const m of d.matchAll(/<div data-guide="(\w+)" hidden>([\s\S]*?)<\/div>\s*<\/div>/g)) {
    const [, mode, body] = m
    const steps = [...body.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((li) => {
      const lm = li[1].match(/^<b>([\s\S]*?)<\/b>([\s\S]*)$/)
      if (!lm || /<(?!\/?b>)/.test(lm[2]))
        throw new Error(`${lang} ${mode}: unexpected markup in a step`)
      return { lead: lm[1], text: lm[2].trim() }
    })
    const ps = [...body.matchAll(/<p( class="help")?>([\s\S]*?)<\/p>/g)]
    const goto = body.match(/data-goto="([\w-]+)">([\s\S]*?)<\/button>/)
    out.modes[mode] = {
      title: text(one(/<h2>([\s\S]*?)<\/h2>/, body, `${mode} title`)),
      intro: ps.filter((p) => !p[1]).map((p) => text(p[2])),
      steps,
      notes: ps.filter((p) => p[1]).map((p) => text(p[2])),
      goto: goto ? { tab: goto[1], label: text(goto[2]) } : null,
    }
  }
  if (Object.keys(out.modes).length !== 5) throw new Error(`${lang}: expected 5 guides`)
  return out
}

// ---- map
const MAPVEC = sharedBlock('MAPVEC')
const FIRES = sharedBlock('FIRES2026')
const HOTSPOTS = sharedBlock('HOTSPOTS')
const FWIGRID = sharedBlock('FWIGRID')
const { z: hsZ, ...hsMeta } = HOTSPOTS
const { z: fwZ, ...fwMeta } = FWIGRID

// ---- write or check
const files = {
  'src/data/seasons/real.json': json(real),
  'src/data/seasons/normals.json': json(normals),
  'src/data/seasons/made-site.json': json(en.MADE_SITE),
  'src/data/map/basemap.json': json(MAPVEC),
  'src/data/map/fires-2026.json': json({
    columns: ['lat', 'lon', 'hectares', 'startDayOfYear', 'cause', 'agency'],
    rows: FIRES,
  }),
  'src/data/map/hotspots.json': json(hsMeta),
  'src/data/map/hotspots.bin': Buffer.from(hsZ, 'base64'),
  'src/data/map/fwi-grid.json': json(fwMeta),
  'src/data/map/fwi-grid.bin': Buffer.from(fwZ, 'base64'),
  'src/i18n/seasons.en.json': json(strings(en), 2),
  'src/i18n/seasons.fr.json': json(strings(fr), 2),
  'src/i18n/guides.en.json': json(reword('en', guides('en')), 2),
  'src/i18n/guides.fr.json': json(reword('fr', guides('fr')), 2),
}
function json(v, indent) {
  return Buffer.from(JSON.stringify(v, null, indent) + '\n')
}

let bad = 0
for (const [rel, buf] of Object.entries(files)) {
  const p = path.join(ROOT, rel)
  if (CHECK) {
    const same = fs.existsSync(p) && Buffer.compare(fs.readFileSync(p), buf) === 0
    if (!same) {
      bad++
      console.error(`differs from legacy: ${rel}`)
    }
  } else {
    fs.mkdirSync(path.dirname(p), { recursive: true })
    fs.writeFileSync(p, buf)
  }
}
if (CHECK) {
  if (bad) process.exit(1)
  console.log(`all ${Object.keys(files).length} data files match legacy/index.html`)
} else {
  console.log(`wrote ${Object.keys(files).length} files`)
}
