import { useState } from 'react'
import { MADE_SEASONS, SEASON_DAYS } from '../../engine/index.ts'
import {
  LiveSeasonError,
  NORMALS,
  REAL_SEASONS,
  loadLiveSeason,
  searchPlaces,
  type Place,
} from '../../data/index.ts'
import { dayLabel, useSeasonStrings, useSources, useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { Html } from '../atoms/Html.tsx'
import { realPlace, sourceName, stationOf } from '../season.ts'

const NORMAL_IDS = Object.keys(NORMALS)
const REAL_IDS = Object.keys(REAL_SEASONS)
/** The year list runs from last year back to this one, as in the legacy app. */
const FIRST_LIVE_YEAR = 1979
const THIS_YEAR = new Date().getUTCFullYear()
const placeName = (p: Place) => p.name + (p.admin1 ? ', ' + p.admin1 : '')

/** Search Open-Meteo for any place and load one of its past seasons. */
function LiveSource() {
  const t = useT()
  const lang = useAppStore((s) => s.lang)
  const addLive = useAppStore((s) => s.addLive)
  const [q, setQ] = useState('')
  const [places, setPlaces] = useState<Place[]>([])
  const [pick, setPick] = useState(0)
  const years = Array.from({ length: THIS_YEAR - FIRST_LIVE_YEAR }, (_, i) => THIS_YEAR - 1 - i)
  const [year, setYear] = useState(THIS_YEAR - 1)
  const [msg, setMsg] = useState<{ text: string; bad: boolean }>({ text: '', bad: false })
  const [busy, setBusy] = useState(false)

  const find = async () => {
    const query = q.trim()
    if (query.length < 2) return setMsg({ text: t.source.live.tooShort, bad: true })
    setMsg({ text: t.source.live.searching, bad: false })
    setPlaces([])
    try {
      const ps = await searchPlaces(query, lang)
      if (!ps.length) return setMsg({ text: t.source.live.none(query), bad: true })
      setPlaces(ps)
      setPick(0)
      setMsg({ text: t.source.live.pick, bad: false })
    } catch {
      setMsg({ text: t.source.live.blocked, bad: true })
    }
  }
  const load = async () => {
    const p = places[pick]
    if (!p) return
    setMsg({ text: t.source.live.loading(p.name, year), bad: false })
    setBusy(true)
    try {
      const s = await loadLiveSeason(p, year)
      addLive(s.id, {
        place: placeName(p),
        year,
        ...s.site,
        T: s.days.map((d) => d.T),
        H: s.days.map((d) => d.H),
        W: s.days.map((d) => d.W),
        R: s.days.map((d) => d.R),
      })
      setMsg({ text: t.source.live.loaded, bad: false })
    } catch (e) {
      setMsg({
        text: e instanceof LiveSeasonError ? t.source.live.incomplete : t.source.live.blocked,
        bad: true,
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sec srcopt" data-kind="live">
      <h3>
        <span className="kind live">{t.source.kind.live}</span>
        {t.source.live.title}
      </h3>
      <p className="help">{t.source.live.help}</p>
      <div className="row nowrap">
        <input
          id="liveQ"
          type="search"
          placeholder={t.source.live.placeholder}
          aria-label={t.source.live.queryLabel}
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void find()
          }}
        />
        <button className="btn sm" id="liveFind" onClick={() => void find()}>
          {t.source.live.search}
        </button>
      </div>
      <div id="livePick" className="livepick" hidden={!places.length}>
        <div className="ctl">
          <label htmlFor="livePlace">{t.source.live.place}</label>
          <select id="livePlace" value={pick} onChange={(e) => setPick(+e.currentTarget.value)}>
            {places.map((p, i) => (
              <option key={i} value={i}>
                {placeName(p) + ', ' + (p.country_code ?? '')}
              </option>
            ))}
          </select>
        </div>
        <div className="ctl">
          <label htmlFor="liveYear">{t.source.live.year}</label>
          <select id="liveYear" value={year} onChange={(e) => setYear(+e.currentTarget.value)}>
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="row">
          <button className="btn sm hot" id="liveLoad" disabled={busy} onClick={() => void load()}>
            {t.source.live.load}
          </button>
        </div>
      </div>
      <p className={'help livemsg' + (msg.bad ? ' bad' : '')} id="liveMsg" aria-live="polite">
        {msg.text}
      </p>
    </div>
  )
}

/** Season's Pick season tab: what is loaded, and the four kinds of season to load. */
export function SourcePane() {
  const t = useT()
  const ss = useSeasonStrings()
  const src = useSources()
  const { source, live, startDay, year, loadSource } = useAppStore()
  const k = source.kind
  // the place list follows a loaded typical season, until the user picks another place
  const [picked, setTypPlace] = useState<string | null>(null)
  const typPlace = picked ?? (k === 'typical' ? source.id : (NORMAL_IDS[0] ?? ''))

  const name = sourceName(t, ss, source, live)
  let what: string
  if (k === 'real') {
    const r = realPlace(ss, source.id, live)
    what = t.source.nowReal(r.place, r.year, r.note ?? t.source.live.note)
  } else if (k === 'typical') what = t.source.nowTypical(stationOf(source.id), source.seed)
  else what = t.source.nowMade

  const normals = ss.normals as Record<string, { place: string }>
  return (
    <>
      <div className="sec">
        <h2>{t.source.heading}</h2>
        <div className="srcnow" id="srcNow">
          <span className="lbl">{t.source.nowLabel}</span>
          <b>{name}</b>
          <span>{what}</span>
          {source.edited && <span className="help">{t.source.nowEdited}</span>}
          <span className="help">
            {t.source.startsOn(
              startDay < SEASON_DAYS ? dayLabel(t, year, startDay) : t.source.noStartDay,
            )}
          </span>
        </div>
      </div>
      <LiveSource />
      <div className={'sec srcopt' + (k === 'real' ? ' on' : '')} data-kind="real">
        <h3>
          <span className="kind">{t.source.kind.real}</span>
          {t.source.real.title}
        </h3>
        <p className="help">{t.source.real.help}</p>
        <div className="reallist" id="realList">
          {REAL_IDS.map((id) => {
            const r = realPlace(ss, id, live)
            return (
              <button
                key={id}
                className="realbtn"
                data-real={id}
                aria-pressed={k === 'real' && source.id === id}
                onClick={() => loadSource({ kind: 'real', id })}
              >
                {r.place} {r.year}
                <small>{r.note}</small>
              </button>
            )
          })}
          {Object.entries(live).map(([id, l]) => (
            <button
              key={id}
              className="realbtn"
              data-real={id}
              aria-pressed={k === 'real' && source.id === id}
              onClick={() => loadSource({ kind: 'real', id })}
            >
              {l.place} {l.year} <span className="kind live">{t.source.kind.live}</span>
              <small>{t.source.live.listNote}</small>
            </button>
          ))}
        </div>
        <Html as="p" className="help" html={src.realCredit} />
      </div>
      <div className={'sec srcopt' + (k === 'typical' ? ' on' : '')} data-kind="typical">
        <h3>
          <span className="kind">{t.source.kind.typical}</span>
          {t.source.typical.title}
        </h3>
        <p className="help">{t.source.typical.help}</p>
        <div className="ctl">
          <label htmlFor="typPlace">{t.source.typical.place}</label>
          <select
            id="typPlace"
            value={typPlace}
            onChange={(e) => setTypPlace(e.currentTarget.value)}
          >
            {NORMAL_IDS.map((id) => (
              <option key={id} value={id}>
                {t.source.typical.option(normals[id]?.place ?? id, stationOf(id))}
              </option>
            ))}
          </select>
        </div>
        <div className="row">
          <button
            className="btn sm"
            id="typLoad"
            onClick={() => loadSource({ kind: 'typical', id: typPlace, seed: 1 })}
          >
            {t.source.typical.load}
          </button>
          <button
            className="btn sm"
            id="typRoll"
            onClick={() =>
              loadSource({
                kind: 'typical',
                id: typPlace,
                seed: source.kind === 'typical' && source.id === typPlace ? source.seed + 1 : 2,
              })
            }
          >
            {t.source.typical.roll}
          </button>
        </div>
        <p className="help">{t.source.typical.note}</p>
      </div>
      <div className={'sec srcopt' + (k === 'made' ? ' on' : '')} data-kind="made">
        <h3>
          <span className="kind">{t.source.kind.made}</span>
          {t.source.made.title}
        </h3>
        <p className="help">{t.source.made.help}</p>
        <div className="row">
          {MADE_SEASONS.map((id) => (
            <button
              key={id}
              className="btn sm"
              data-made={id}
              aria-pressed={k === 'made' && source.id === id}
              onClick={() => loadSource({ kind: 'made', id })}
            >
              {ss.made[id]}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
