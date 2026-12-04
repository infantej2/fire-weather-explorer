import { useEffect, useRef } from 'react'
import { useT } from '../../i18n/index.ts'
import { createFloor, FLOOR_H, HUD_ROWS, type FloorRenderer } from '../../renderers/floor.ts'
import { useAppStore } from '../../store/app.ts'
import { isDayEdited } from '../../store/season.ts'
import { reduceMotion } from '../season.ts'
import { useFlash } from '../useFlash.ts'

const top = (row: number) => ({ top: `${(row / FLOOR_H) * 100}%` })

function LayerHud({
  id,
  term,
  row,
  small,
  code,
  valueId,
  value,
}: {
  id: string
  term: string
  row: number
  small: string
  code: string
  valueId: string
  value: string
}) {
  const ref = useFlash<HTMLSpanElement>(value)
  return (
    <div className="hud layerhud" id={id} data-term={term} style={top(row)}>
      <small>{small}</small>
      {code}{' '}
      <span id={valueId} ref={ref}>
        {value}
      </span>
    </div>
  )
}

/** Season mode's stage: the forest-floor scene and its labels. */
export function FloorView({ hidden }: { hidden: boolean }) {
  const t = useT()
  const canvas = useRef<HTMLCanvasElement>(null)
  const floor = useRef<FloorRenderer | null>(null)
  const hiddenRef = useRef(hidden)
  useEffect(() => {
    hiddenRef.current = hidden
  }, [hidden])
  const { codes, days, sel, year } = useAppStore()
  const edited = useAppStore((s) => isDayEdited(s, s.sel))
  const c = codes[sel]
  const wx = days[sel]

  useEffect(() => {
    const cv = canvas.current
    if (!cv) return
    const f = createFloor(cv, { isHidden: () => hiddenRef.current, reduce: reduceMotion })
    floor.current = f
    f.start()
    return () => {
      f.dispose()
      floor.current = null
    }
  }, [])

  useEffect(() => {
    if (c && wx) floor.current?.update({ codes: c, day: wx, year, sel })
  }, [c, wx, year, sel, hidden])

  const v = (k: 'ffmc' | 'dmc' | 'dc') => (!c || c.pre ? t.floor.none : t.num.f1(c[k]))
  return (
    <div className="view" id="floorView" hidden={hidden}>
      <canvas id="floorCanvas" ref={canvas} aria-label={t.floor.canvasLabel} />
      <div className="hud tl">
        <small id="floorWxL">{edited ? t.floor.wxLabelEdited : t.floor.wxLabel}</small>
        <span id="floorWx">{wx ? t.floor.wx(wx.T, wx.H, wx.W, wx.R) : ''}</span>
      </div>
      <div className="hud tr firetag">
        <small>{t.floor.fireTagSmall}</small>
        {t.floor.fireTag}
      </div>
      <LayerHud
        id="hudLitter"
        term="ffmc"
        row={HUD_ROWS.litter}
        small={t.floor.litter}
        code={t.dock.metrics.ffmc}
        valueId="hl1"
        value={v('ffmc')}
      />
      <LayerHud
        id="hudDuff"
        term="dmc"
        row={HUD_ROWS.duff}
        small={t.floor.duff}
        code={t.dock.metrics.dmc}
        valueId="hl2"
        value={v('dmc')}
      />
      <LayerHud
        id="hudDeep"
        term="dc"
        row={HUD_ROWS.deep}
        small={t.floor.deep}
        code={t.dock.metrics.dc}
        valueId="hl3"
        value={v('dc')}
      />
    </div>
  )
}
