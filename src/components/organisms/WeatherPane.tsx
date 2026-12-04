import { useRef, type ReactNode } from 'react'
import {
  BRUSHES,
  SEASON_DAYS,
  START_VALUES,
  type BrushKey,
  type DayCodes,
  type DayWeather,
} from '../../engine/index.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import type { Strings } from '../../i18n/en.ts'
import { useAppStore } from '../../store/app.ts'
import { EDIT_EPS } from '../../store/season.ts'
import { RangeControl } from '../molecules/RangeControl.tsx'
import { danger } from '../season.ts'

type Layer = 'ffmc' | 'dmc' | 'dc'

/** How long a layer took to recover from the day's rain (legacy `lagText`). */
function lagText(t: Strings, codes: readonly DayCodes[], k: Layer, i: number): string {
  const pre = (i > 0 ? codes[i - 1]! : START_VALUES)[k]
  if (codes[i]![k] >= pre - EDIT_EPS) return t.story.lagBarely
  for (let j = i + 1; j < SEASON_DAYS; j++) if (codes[j]![k] >= pre) return t.story.lagBack(j - i)
  return t.story.lagNever
}

/** "What this day did": the story of the selected day (legacy `renderStory`). */
function Story() {
  const t = useT()
  const { days, codes, sel, startDay, ghost, year } = useAppStore()
  const wx = days[sel] as DayWeather
  const n = codes[sel] as DayCodes
  const p = sel > 0 ? (codes[sel - 1] as DayCodes) : START_VALUES
  const sg = t.num.sgn
  if (n.pre)
    return (
      <p className="notstarted">
        <b>{t.story.notStartedLead}</b>{' '}
        {startDay < SEASON_DAYS
          ? t.story.notStartedOn(dayLabel(t, year, startDay))
          : t.story.notStartedNever}
      </p>
    )
  const b: ReactNode[] = []
  if (wx.R > 0.5) {
    b.push(
      <p key="rain">
        <b>{t.story.rainLead(t.num.dn(wx.R))}</b>{' '}
        {(n.ffmc < p.ffmc ? t.story.litterWetter(sg(n.ffmc - p.ffmc)) : t.story.litterLittle) +
          (wx.R > 1.5
            ? n.dmc < p.dmc
              ? t.story.duffTook(sg(n.dmc - p.dmc))
              : t.story.duffBarely
            : t.story.duffIgnores) +
          (wx.R > 2.8
            ? n.dc < p.dc
              ? t.story.deepRecovered(t.num.f1(p.dc - n.dc))
              : t.story.deepBarely
            : t.story.deepIgnores)}
      </p>,
      <dl className="lag" key="lag">
        <dt>{t.story.lagLitter}</dt>
        <dd>{lagText(t, codes, 'ffmc', sel)}</dd>
        <dt>{t.story.lagDuff}</dt>
        <dd>{lagText(t, codes, 'dmc', sel)}</dd>
        <dt>{t.story.lagDeep}</dt>
        <dd>{lagText(t, codes, 'dc', sel)}</dd>
      </dl>,
    )
  } else
    b.push(
      <p key="dry">
        <b>{t.story.dryLead}</b>
        {t.story.dry(sg(n.ffmc - p.ffmc), sg(n.dmc - p.dmc), sg(n.dc - p.dc))}
      </p>,
    )
  if (sel === startDay) b.push(<p key="start">{t.story.startToday}</p>)
  else {
    const a = danger(t, (codes[sel - 1] as DayCodes).fwi)
    const c = danger(t, n.fwi)
    if (a.i !== c.i) b.push(<p key="class">{t.story.classMoved(a.name, c.name)}</p>)
  }
  const g = ghost?.[sel]
  if (g && !g.pre && Math.abs(g.fwi - n.fwi) > EDIT_EPS)
    b.push(<p key="ghost">{t.story.ghostMoved(t.num.f1(g.fwi), t.num.f1(n.fwi))}</p>)
  return <>{b}</>
}

const BRUSH_KEYS = Object.keys(BRUSHES) as BrushKey[]

/** Season's Edit day tab: the selected day's weather, its story, and brushes for many days. */
export function WeatherPane() {
  const t = useT()
  const s = useAppStore()
  const wx = s.days[s.sel] as DayWeather
  const editing = useRef(false)
  const edit = (k: keyof DayWeather) => (v: number) => {
    const st = useAppStore.getState()
    if (!editing.current) {
      editing.current = true
      st.setPlaying(false)
      st.beginEdit()
    }
    st.setDay(st.sel, { [k]: v })
  }
  const done = () => {
    editing.current = false
  }
  return (
    <>
      <div className="sec">
        <h2 id="wxTitle">{t.weather.title(dayLabel(t, s.year, s.sel))}</h2>
        <p className="help">{t.weather.help}</p>
        <RangeControl
          id="t"
          label={t.weather.T}
          output={t.weather.unitT(wx.T)}
          min={-5}
          max={40}
          step={1}
          value={wx.T}
          onInput={edit('T')}
          onCommit={done}
        />
        <RangeControl
          id="h"
          label={t.weather.H}
          output={t.weather.unitH(wx.H)}
          min={5}
          max={100}
          step={1}
          value={wx.H}
          onInput={edit('H')}
          onCommit={done}
        />
        <RangeControl
          id="w"
          label={t.weather.W}
          output={t.weather.unitW(wx.W)}
          min={0}
          max={60}
          step={1}
          value={wx.W}
          onInput={edit('W')}
          onCommit={done}
        />
        <RangeControl
          id="r"
          label={t.weather.R}
          output={t.weather.unitR(wx.R)}
          min={0}
          max={40}
          step={0.5}
          value={wx.R}
          onInput={edit('R')}
          onCommit={done}
        />
      </div>
      <div className="sec">
        <h2>{t.weather.storyHeading}</h2>
        <div className="story" id="story" aria-live="polite">
          <Story />
        </div>
      </div>
      <div className="sec">
        <h2>{t.weather.brushHeading}</h2>
        <p className="help">{t.weather.brushHelp}</p>
        <div className="tools">
          {BRUSH_KEYS.map((b) => (
            <button
              key={b}
              className="btn sm"
              data-brush={b}
              aria-pressed={s.brush === b}
              onClick={() => s.setBrush(s.brush === b ? null : b)}
            >
              {t.weather.brushes[b]}
            </button>
          ))}
        </div>
        <div className="row">
          <button className="btn sm" id="undo" disabled={!s.undo.length} onClick={s.undoEdit}>
            {t.weather.undo}
          </button>
          <button className="btn sm" id="clearGhost" disabled={!s.ghost} onClick={s.clearGhost}>
            {t.weather.clearGhost}
          </button>
        </div>
      </div>
    </>
  )
}
