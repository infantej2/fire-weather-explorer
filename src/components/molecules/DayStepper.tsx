import { useEffect } from 'react'
import { SEASON_DAYS, seasonDate } from '../../engine/index.ts'
import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'

/** Milliseconds per day while playing, as in the legacy app. */
export const PLAY_STEP_MS = 180

/** Year shown until a season is loaded (chunk 6 passes the season's year). */
const DEFAULT_YEAR = 2026

/** Previous / date / next / play, in the header. */
export function DayStepper({ year = DEFAULT_YEAR }: { year?: number }) {
  const t = useT()
  const { mode, sel, playing, step, select, setPlaying } = useAppStore()
  const d = seasonDate(year, sel)

  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const s = useAppStore.getState()
      if (s.sel >= SEASON_DAYS - 1) s.setPlaying(false)
      else s.select(s.sel + 1)
    }, PLAY_STEP_MS)
    return () => clearInterval(id)
  }, [playing])

  const play = () => {
    if (playing) return setPlaying(false)
    if (sel >= SEASON_DAYS - 1) select(0)
    setPlaying(true)
  }

  return (
    <div className="daybox">
      <div className="row nowrap">
        <button
          className="btn sm sq"
          id="prev"
          aria-label={t.day.previous}
          onClick={() => {
            setPlaying(false)
            step(-1)
          }}
        >
          ◀
        </button>
        <div className="dateread" aria-live="polite">
          <span className="dl" id="dayLbl">
            {mode === 'lab' ? t.day.weatherFrom : t.day.selected}
          </span>
          <span className="date" id="hdrDate">
            {t.day.date(t.day.months[d.getUTCMonth()] ?? '', d.getUTCDate())}
          </span>
          <span className="of" id="hdrOf">
            {t.day.of(sel + 1, SEASON_DAYS)}
          </span>
        </div>
        <button
          className="btn sm sq"
          id="next"
          aria-label={t.day.next}
          onClick={() => {
            setPlaying(false)
            step(1)
          }}
        >
          ▶
        </button>
        <button className="btn sm hot" id="play" aria-label={t.day.playLabel} onClick={play}>
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span> {playing ? t.day.stop : t.day.play}
        </button>
      </div>
    </div>
  )
}
