import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { MODES } from '../../store/modes.ts'

/** The five mode buttons in the header. */
export function ModeTabs() {
  const t = useT()
  const mode = useAppStore((s) => s.mode)
  const setMode = useAppStore((s) => s.setMode)
  return (
    <nav className="modes" role="tablist" aria-label={t.modes.label}>
      {MODES.map((m, i) => (
        <button
          key={m}
          role="tab"
          data-mode={m}
          aria-selected={mode === m}
          title={t.modes[m].title}
          onClick={() => setMode(m)}
        >
          <span className="n">{i + 1}</span>
          <span className="mt">
            <span className="long">{t.modes[m].long}</span>
            <span className="short">{t.modes[m].short}</span>
          </span>
        </button>
      ))}
    </nav>
  )
}
