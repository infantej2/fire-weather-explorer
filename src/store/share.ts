// Links that carry an exact setup (#56). Loads on demand: when a link is made, or when one is opened.
//
// The page's own address stays `#mode=…&lang=…`. A shared link adds the parts that differ by person:
//   src=real~on2026 | typical~<place>~<seed> | made~<id> | live~<lat>~<lon>~<elev>~<year>~<id>~<name>
//   day=102  view=compare  metric=dc
//   wx=80_12.5_30_10_4~81_…           edited days: day, temperature, humidity, wind, rain
//   lab=C2~50~80~15~0~60              fuel, % conifer, % cured, slope, wind direction, minutes
//   ws=33  ffmc=90  bui=60            the user's own Fire lab values
//   q=wind  ex=20~90~40~300~10~60~5~C2
//   mday=102  fires=0  spot=1  fire=<id>
// Every value is checked when a link is opened: one that is missing or out of range is skipped.
import {
  EXPLORE_DEFAULTS,
  FUEL_TYPES,
  MADE_SEASONS,
  SEASON_DAYS,
  type DayWeather,
  type ExploreKey,
  type FuelType,
  type SeasonSource,
  type TopicId,
} from '../engine/index.ts'
import { loadLiveSeason, NORMALS, REAL_SEASONS } from '../data/index.ts'
import { MAP_DAYS } from '../data/map-calendar.ts'
import { useAppStore, type AppState, type Metric } from './app.ts'
import { LAB_START, NO_OVERRIDES, type LabOverrides, type LabSetup } from './lab.ts'
import { FIRST_TAB } from './modes.ts'
import { liveEntry } from './season.ts'
import { readHash, writeHash } from './url.ts'

const METRICS: readonly Metric[] = ['fwi', 'ffmc', 'dmc', 'dc', 'isi', 'bui']
const TOPICS: readonly TopicId[] = ['wind', 'dry', 'rain', 'bui', 'fwi', 'fuel']
const EX_KEYS: readonly ExploreKey[] = ['ws', 'ffmc', 'dmc', 'dc', 'isi', 'bui', 'rain']
/** Largest value read for each: past the sliders' ends, because a season's own values can be. */
const EX_MAX: Record<ExploreKey, number> = {
  ws: 200,
  ffmc: 101,
  dmc: 1000,
  dc: 2000,
  isi: 300,
  bui: 1000,
  rain: 500,
}
/** Longest place name a link may carry. */
const NAME_LIMIT = 80

/** The setup a link is made from: the user's own, also while a Try it exercise or the lesson has the scene. */
type Setup = Omit<AppState, 'trySaved'>
const own = (s: AppState): Setup => ({ ...s, ...s.trySaved, ...s.lesson?.back })

/** Numbers of the days whose weather no longer matches the loaded season. */
const editedDays = (s: Setup): number[] =>
  s.days.flatMap((d, i) => {
    const o = s.orig.days[i]
    return o && (d.T !== o.T || d.H !== o.H || d.W !== o.W || d.R !== o.R) ? [i] : []
  })

function sourcePart(s: Setup): string {
  const { source, live } = s
  if (source.kind === 'typical') return `typical~${source.id}~${source.seed}`
  if (source.kind === 'made') return `made~${source.id}`
  const l = live[source.id]
  if (!l) return `real~${source.id}`
  const name = encodeURIComponent(l.place.slice(0, NAME_LIMIT).replaceAll('~', ' '))
  return `live~${l.lat}~${l.lon}~${l.elev}~${l.year}~${source.id}~${name}`
}

/** The `#…` part of a link to the setup on screen, with only what the current mode shows. */
export function shareHash(state: AppState): string {
  const s = own(state)
  const p: string[] = []
  const add = (k: string, v: string | number) => p.push(`${k}=${v}`)
  if (s.mode === 'season' || s.mode === 'lab') {
    add('src', sourcePart(s))
    add('day', s.sel)
    const edits = editedDays(s).map((i) => {
      const d = s.days[i]!
      return [i, d.T, d.H, d.W, d.R].join('_')
    })
    if (edits.length) add('wx', edits.join('~'))
  }
  if (s.mode === 'season') {
    if (s.seasonView === 'compare') add('view', 'compare')
    if (s.metric !== 'fwi') add('metric', s.metric)
  }
  if (s.mode === 'lab') {
    const { fuel, pc, cur, ps, wd, et } = s.lab
    add('lab', [fuel, pc, cur, ps, wd, et].join('~'))
    for (const k of ['ws', 'ffmc', 'bui'] as const) if (s.ovr[k] !== null) add(k, s.ovr[k])
  }
  if (s.mode === 'explore') {
    add('q', s.exTopic)
    add('ex', [...EX_KEYS.map((k) => s.exInputs[k]), s.exInputs.fuel].join('~'))
  }
  if (s.mode === 'map' || s.mode === 'danger') {
    add('mday', Math.floor(s.mapDay))
    if (s.mode === 'danger') {
      if (!s.mapOpt.fires) add('fires', 0)
      if (s.mapOpt.spot) add('spot', 1)
    }
    if (s.mapCard?.kind === 'fire') add('fire', s.mapCard.id)
  }
  return writeHash(s.mode, s.lang) + p.map((x) => '&' + x).join('')
}

// ---- reading
/** A finite number from `lo` to `hi`, or null. An empty string is not a number. */
function num(v: string | null | undefined, lo: number, hi: number, whole = false): number | null {
  if (v == null || v.trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) && n >= lo && n <= hi && (!whole || Number.isInteger(n)) ? n : null
}
const has = (o: object, k: string | undefined): k is string =>
  k !== undefined && Object.hasOwn(o, k)
const isFuel = (v: string | undefined): v is FuelType =>
  (FUEL_TYPES as readonly string[]).includes(v ?? '')

interface LiveLink {
  lat: number
  lon: number
  elev: number
  year: number
  id: string
  name: string
}

function readSource(v: string | null): SeasonSource | { kind: 'live'; at: LiveLink } | null {
  const [kind, a, b, c, d, id, name] = (v ?? '').split('~')
  if (kind === 'real' && has(REAL_SEASONS, a)) return { kind, id: a }
  if (kind === 'typical' && has(NORMALS, a)) {
    const seed = num(b, 1, 1e6, true)
    return seed === null ? null : { kind, id: a, seed }
  }
  if (kind === 'made') {
    const made = MADE_SEASONS.find((m) => m === a)
    return made ? { kind, id: made } : null
  }
  if (kind === 'live') {
    const lat = num(a, -90, 90)
    const lon = num(b, -180, 180)
    const elev = num(c, -500, 9000)
    const year = num(d, 1940, new Date().getUTCFullYear(), true)
    if (lat === null || lon === null || elev === null || year === null) return null
    if (!/^live_\d{1,12}_\d{4}$/.test(id ?? '') || !name) return null
    return { kind, at: { lat, lon, elev, year, id: id!, name: name.slice(0, NAME_LIMIT) } }
  }
  return null
}

function readEdits(v: string | null): [number, DayWeather][] {
  return (v ?? '').split('~').flatMap((part): [number, DayWeather][] => {
    const f = part.split('_')
    const day = num(f[0], 0, SEASON_DAYS - 1, true)
    const T = num(f[1], -60, 60)
    const H = num(f[2], 0, 100)
    const W = num(f[3], 0, 200)
    const R = num(f[4], 0, 500)
    return f.length === 5 && day !== null && T !== null && H !== null && W !== null && R !== null
      ? [[day, { T, H, W, R }]]
      : []
  })
}

function readLab(v: string | null): LabSetup | null {
  const f = (v ?? '').split('~')
  const pc = num(f[1], 0, 100)
  const cur = num(f[2], 0, 100)
  const ps = num(f[3], 0, 60)
  const wd = num(f[4], -180, 180)
  const et = num(f[5], 1, 120)
  if (!isFuel(f[0]) || pc === null || cur === null || ps === null || wd === null || et === null)
    return null
  return { fuel: f[0], pc, cur, ps, wd, et }
}

/** What happened when a link was opened. `failed` means its live weather did not load. */
export type Opened = 'ok' | 'failed'

/** Puts a shared link's setup in the store. `onLoading` runs if it has to download weather first. */
export async function openShared(
  hash: string,
  onLoading: (place: string, year: number) => void = () => {},
): Promise<Opened> {
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  const st = useAppStore.getState
  const { mode, lang } = readHash(hash)
  // an open exercise or lesson must not put the old setup back over this one
  useAppStore.setState({ lesson: null, trySaved: null, tryPick: null, tab: { ...FIRST_TAB } })
  if (mode) st().setMode(mode)
  if (lang && lang !== st().lang) st().setLang(lang)

  const src = readSource(p.get('src'))
  if (src?.kind === 'live') {
    const { at } = src
    onLoading(at.name, at.year)
    try {
      const place = { name: at.name, latitude: at.lat, longitude: at.lon, elevation: at.elev }
      const s = await loadLiveSeason(place, at.year)
      st().addLive(at.id, liveEntry(at.name, s))
    } catch {
      return 'failed'
    }
  } else if (src) st().loadSource(src)
  if (src) {
    const edits = readEdits(p.get('wx'))
    if (edits.length) {
      st().beginEdit()
      for (const [i, d] of edits) st().setDay(i, d)
      st().clearGhost()
    }
    const day = num(p.get('day'), 0, SEASON_DAYS - 1, true)
    if (day !== null) st().select(day)
  }
  if (mode === 'season') {
    st().setSeasonView(p.get('view') === 'compare' ? 'compare' : 'floor')
    st().setMetric(METRICS.find((m) => m === p.get('metric')) ?? 'fwi')
  }
  if (mode === 'lab') {
    const ovr: LabOverrides = {
      ...NO_OVERRIDES,
      ws: num(p.get('ws'), 0, 60),
      ffmc: num(p.get('ffmc'), 60, 99),
      bui: num(p.get('bui'), 0, 200),
    }
    useAppStore.setState({ lab: readLab(p.get('lab')) ?? { ...LAB_START }, ovr })
  }
  if (mode === 'explore') {
    const topic = TOPICS.find((x) => x === p.get('q'))
    if (topic) st().pickExTopic(topic)
    const f = (p.get('ex') ?? '').split('~')
    const fuel = f[EX_KEYS.length]
    const inputs = { ...EXPLORE_DEFAULTS }
    EX_KEYS.forEach((k, i) => (inputs[k] = num(f[i], 0, EX_MAX[k]) ?? inputs[k]))
    if (isFuel(fuel)) inputs.fuel = fuel
    st().setExInputs(inputs)
  }
  if (mode === 'map' || mode === 'danger') {
    const day = num(p.get('mday'), 0, MAP_DAYS - 1, true)
    if (day !== null) st().setMapDay(day)
    if (mode === 'danger') {
      st().setMapOpt('fires', p.get('fires') !== '0')
      st().setMapOpt('spot', p.get('spot') === '1')
    }
    const fire = num(p.get('fire'), 0, 1e6, true)
    st().setMapCard(fire === null ? null : { kind: 'fire', id: fire })
  }
  return 'ok'
}
