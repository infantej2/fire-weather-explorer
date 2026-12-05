import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { danger } from '../season.ts'
import { useFlash } from '../useFlash.ts'

/** The header pill: the selected day's FWI and danger class, or "Codes not started". */
export function FwiPill() {
  const t = useT()
  const c = useAppStore((s) => s.codes[s.sel])
  const pre = !c || c.pre
  const text = pre ? t.codesNotStarted : `${t.fwiShort} ${t.num.f1(c.fwi)}`
  const d = pre ? null : danger(t, c.fwi)
  const ref = useFlash<HTMLSpanElement>(text)
  return (
    <span
      ref={ref}
      className="pill fwipill"
      id="hdrFwi"
      data-term="fwi"
      data-c={d ? d.i + 1 : undefined}
      style={{ background: d ? d.color : 'var(--muted)' }}
    >
      {text}
      {d && <span className="cn"> · {d.name}</span>}
    </span>
  )
}
