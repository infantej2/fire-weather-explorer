// Capture reference curves from the legacy What drives what mode for the engine parity test (chunk 8).
//
// Reads legacy/index.html (never edits it), pulls the experiment maths out of the `explore`
// module (P, SPEC, DAMP, after, rainPct, ros, TOPICS, fuelSet) with the cffdrs_ts bundle and
// the core helpers they call, runs it in an isolated Node `vm` sandbox and writes
// src/engine/__fixtures__/explore.json: for two input sets, every curve of every experiment at
// 10 evenly spaced points across its x range (heat maps: 10 points along each axis pair).
//
// It runs the English and the French copies and fails if their numbers differ.
//
// Usage: npm run reference:explore   (Linux, Node 24, as for reference:capture)

import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import * as acorn from 'acorn'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'src/engine/__fixtures__/explore.json')
const src = fs.readFileSync(path.join(ROOT, 'legacy/index.html'), 'utf8')

const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
if (scripts.length !== 2) throw new Error(`expected 2 inline scripts, found ${scripts.length}`)
const [cffdrsBundle, app] = scripts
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

const declNames = (st) =>
  st.type === 'FunctionDeclaration'
    ? [st.id.name]
    : st.type === 'VariableDeclaration'
      ? st.declarations.map((d) => d.id.name)
      : []

function pick(body, wanted, what, optional = []) {
  const out = []
  const have = new Set()
  for (const st of body) {
    const names = declNames(st)
    if (names.some((n) => wanted.includes(n) || optional.includes(n))) {
      out.push(app.slice(st.start, st.end))
      names.forEach((n) => have.add(n))
    }
  }
  const missing = wanted.filter((n) => !have.has(n))
  if (missing.length) throw new Error(`${what}: not found: ${missing.join(', ')}`)
  return out
}

function moduleBody(body, name) {
  for (const st of body) {
    if (st.type !== 'VariableDeclaration') continue
    const d = st.declarations.find((x) => x.id.name === name)
    if (d) return d.init.callee.body.body
  }
  throw new Error(`module ${name} not found`)
}

const CORE = ['CLASSES', 'cls', 'f1', 'clamp']
const EXPLORE = ['SET6', 'P', 'SPEC', 'DAMP', 'after', 'rainPct', 'ros', 'x2', 'TOPICS', 'fuelSet']

/** Inputs other than the legacy defaults: a fuel outside the default set of seven, and every input moved. */
export const INPUT_SETS = [
  null, // legacy defaults
  { ws: 35, ffmc: 94.5, dmc: 80, dc: 500, isi: 22, bui: 120, rain: 12, fuel: 'C7' },
]

const HARNESS = `
  globalThis.__api = {
    defaults: { ...P },
    run(set) {
      if (set) Object.assign(P, set);
      const out = TOPICS.map((t) => {
        const sx = SPEC[t.x], xs = [];
        for (let i = 0; i < 10; i++) xs.push(sx.min + (sx.max - sx.min) * i / 9);
        if (t.kind === 'heat') {
          // both diagonals of the map: 10 points rising, 10 falling
          const sy = SPEC[t.y], ys = xs.map((_, i) => sy.min + (sy.max - sy.min) * i / 9);
          const points = xs.flatMap((a, i) => [[a, ys[i], t.f(a, ys[i])], [a, ys[9 - i], t.f(a, ys[9 - i])]]);
          return { id: t.id, kind: 'heat', x: t.x, y: t.y, points };
        }
        return { id: t.id, kind: 'line', x: t.x, ys: t.ys(), vlines: (t.vlines || []).map((v) => v[0]),
          lines: t.lines().map((l) => ({ w: l.w, c: l.c, values: xs.map((x) => [x, l.v(x)]) })) };
      });
      Object.assign(P, this.defaults);
      return { input: set ? { ...this.defaults, ...set } : { ...this.defaults }, topics: out };
    },
  };
`

function runCopy(lang) {
  const body = copies[lang]
  const lab = moduleBody(body, 'lab')
  const code = [
    cffdrsBundle,
    'const CF = CFFDRS;',
    // the French copy labels the rain lines with its code abbreviations (MLAB)
    ...pick(body, CORE, `${lang} core`, ['MLAB']),
    ...pick(lab, ['FUELS'], `${lang} lab`),
    'const lab = { FUELS };',
    'const FNAME = Object.fromEntries(lab.FUELS.map((f) => [f[0], f[1].split(" ")[0]]));',
    ...pick(moduleBody(body, 'explore'), EXPLORE, `${lang} explore`),
    HARNESS,
  ].join('\n')
  const ctx = vm.createContext({ Math, JSON, Object, Array, Number, String, Infinity, NaN })
  vm.runInContext(code, ctx, { filename: `legacy-explore-${lang}.js` })
  return INPUT_SETS.map((s) => ctx.__api.run(s))
}

const en = runCopy('en')
const fr = runCopy('fr')
if (JSON.stringify(en) !== JSON.stringify(fr)) throw new Error('FR and EN copies differ')

const meta = {
  generatedBy: 'scripts/capture-explore-reference.mjs',
  legacyFile: 'legacy/index.html',
  note: 'Do not edit. Regenerate with `npm run reference:explore`.',
}
fs.writeFileSync(OUT, JSON.stringify({ meta, cases: en }) + '\n')
const n = en.reduce(
  (a, c) =>
    a +
    c.topics.reduce((b, t) => b + (t.kind === 'heat' ? t.points.length : t.lines.length * 10), 0),
  0,
)
console.log(`explore: ${en.length} input sets, ${n} sampled values; FR and EN agree`)
