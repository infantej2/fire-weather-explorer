import { useMemo } from 'react'
import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { compareFuels } from '../../store/lab.ts'
import { useLabHost } from '../lab.ts'

/** Bar colour per fire type: the danger colours for high, very high and extreme (legacy). */
const FT_COLOR = { S: 'var(--c3)', I: 'var(--c4)', C: 'var(--c5)' } as const
/** The bars are scaled to the fastest fuel, but never to less than this, m/min (legacy). */
const MIN_BAR_MAX = 5

/** Fire lab's Compare fuels tab: every fuel's head spread on flat ground (legacy `fuelList`). */
export function FuelsPane() {
  const t = useT()
  const h = useLabHost()
  const setLab = useAppStore((s) => s.setLab)
  const rows = useMemo(() => compareFuels(h), [h])
  const max = Math.max(MIN_BAR_MAX, ...rows.map((r) => r.ros))
  return (
    <div className="sec">
      <h2>{t.lab.compare.heading}</h2>
      <p className="help">{t.lab.compare.help}</p>
      <div className="key">
        {(['S', 'I', 'C'] as const).map((k) => (
          <span key={k}>
            <i style={{ background: FT_COLOR[k] }} />
            {t.lab.compare.key[k]}
          </span>
        ))}
      </div>
      <div id="fuelList">
        {rows.map((r) => (
          <button
            key={r.fuel}
            className={'fuelrow' + (r.fuel === h.lab.fuel ? ' on' : '')}
            data-fuel={r.fuel}
            onClick={() => setLab({ fuel: r.fuel })}
          >
            <span>{t.lab.fuels[r.fuel]}</span>
            <span>
              <span className="bar">
                <i
                  style={{
                    width: ((r.ros / max) * 100).toFixed(1) + '%',
                    background: FT_COLOR[r.ft],
                  }}
                />
              </span>
              <span className="num">
                {t.lab.ros(r.ros)} · {t.lab.fireTypes[r.ft]}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
