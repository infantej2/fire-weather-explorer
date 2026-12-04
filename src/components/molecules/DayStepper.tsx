import { useEffect } from 'react'
import { SEASON_DAYS } from '../../engine/index.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { isDayEdited } from '../../store/season.ts'

/** Milliseconds per day while playing, as in the legacy app. */
export const PLAY_STEP_MS = 180

/** Previous / date / next / play, in the header. */
export function DayStepper() {
  const t = useT()
  const { mode, sel, playing, step, select, setPlaying, year, resetEdits } = useAppStore()
  // the readout says when the values no longer match that day's data (legacy markEdited)
  const edited = useAppStore((s) => isDayEdited(s, s.sel))
  const showReset = (mode === 'season' || mode === 'lab') && edited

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
            {dayLabel(t, year, sel)}
          </span>
          <span className="of" id="hdrOf" hidden={showReset}>
            {t.day.of(sel + 1, SEASON_DAYS)}
          </span>
          <button
            className="resetlink"
            id="resetEdits"
            hidden={!showReset}
            title={t.reset.title}
            onClick={resetEdits}
          >
            {t.reset.text}
          </button>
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
