import { dayLabel, useT } from '../../i18n/index.ts'
import { SEASON_DAYS, START_VALUES, type DayCodes } from '../../engine/index.ts'
import { useAppStore } from '../../store/app.ts'
import { EDIT_EPS } from '../../store/season.ts'
import { danger } from '../season.ts'

type Code = 'ffmc' | 'dmc' | 'isi' | 'bui' | 'dc' | 'fwi'
/** Value at which each meter is full: scaled to this page, not to official classes (legacy). */
const METER_MAX: Record<Code, number> = { ffmc: 101, dmc: 100, isi: 30, bui: 120, dc: 500, fwi: 40 }

function Tile({ k, wide }: { k: Code; wide?: boolean }) {
  const t = useT()
  const { codes, sel, ghost } = useAppStore()
  const s = codes[sel] as DayCodes
  const p: Partial<DayCodes> = sel > 0 ? (codes[sel - 1] as DayCodes) : START_VALUES
  const v = s[k]
  const [abbr, name, quote] = t.codes.info[k] as [string, string, string]
  const pk = p[k]
  const d = pk !== undefined ? t.codes.vsDayBefore(t.num.sgn(v - pk)) : ''
  const g = ghost?.[sel]
  const was = g && !g.pre && Math.abs(g[k] - v) > EDIT_EPS ? t.codes.was(t.num.f1(g[k])) : ''
  const c = k === 'fwi' ? danger(t, v) : null
  const pct = (Math.max(0, Math.min(1, v / METER_MAX[k])) * 100).toFixed(1)
  return (
    <div className={'code' + (wide ? ' wide' : '')} title={name}>
      <div className="lbl">
        {abbr} · {name}
      </div>
      <div className="v">
        {t.num.f1(v)}
        {c && (
          <>
            {' '}
            <span
              className="pill"
              data-c={c.i + 1}
              style={{ background: c.color, fontSize: '12px', verticalAlign: '4px' }}
            >
              {c.name}
            </span>
          </>
        )}
      </div>
      <div className="d">{d}</div>
      <div className="g">{was}</div>
      <div className="meter">
        <i style={{ width: pct + '%' }} />
      </div>
      <p className="q">{t.codes.quote(quote)}</p>
    </div>
  )
}

/** Season's Codes tab: the six FWI System values for the selected day. */
export function CodesPane() {
  const t = useT()
  const { codes, sel, startDay, year } = useAppStore()
  const pre = !codes[sel] || codes[sel].pre
  return (
    <>
      <div className="sec">
        <h2>{t.codes.spark}</h2>
        <div className="codegrid" id="codesSpark">
          {pre ? (
            <p className="notstarted">
              {t.codes.noneOn(dayLabel(t, year, sel))}
              {startDay < SEASON_DAYS
                ? t.codes.startOn(dayLabel(t, year, startDay))
                : t.codes.never}
            </p>
          ) : (
            <>
              <Tile k="ffmc" />
              <Tile k="dmc" />
            </>
          )}
        </div>
      </div>
      <div className="sec">
        <h2>{t.codes.burn}</h2>
        <div className="codegrid" id="codesBurn">
          {!pre && (
            <>
              <Tile k="isi" />
              <Tile k="bui" />
              <Tile k="dc" wide />
            </>
          )}
        </div>
      </div>
      <div className="sec">
        <h2>{t.codes.all}</h2>
        <div className="codegrid" id="codesAll">
          {!pre && <Tile k="fwi" wide />}
        </div>
        <p className="help">{t.codes.help}</p>
      </div>
    </>
  )
}
