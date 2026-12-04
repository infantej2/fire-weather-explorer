import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { DayStepper } from '../molecules/DayStepper.tsx'
import { ModeTabs } from '../molecules/ModeTabs.tsx'

export function Header({ onHelp }: { onHelp: () => void }) {
  const t = useT()
  const setLang = useAppStore((s) => s.setLang)
  const other = t.lang.other as 'en' | 'fr'
  return (
    <header className="top box">
      <div className="brand">
        <h1>
          <i className="logo" aria-hidden="true" />
          <span className="bt">
            {t.brand.lead}
            <span>{t.brand.accent}</span>
          </span>
        </h1>
      </div>
      <ModeTabs />
      <span className="spacer" />
      <DayStepper />
      {/* Season values arrive in chunk 6; until then it reads as the legacy "not started" state. */}
      <span
        className="pill fwipill"
        id="hdrFwi"
        data-term="fwi"
        style={{ background: 'var(--muted)' }}
      >
        {t.codesNotStarted}
      </span>
      <div className="hbtns">
        <button
          className="btn sm langbtn"
          id="langBtn"
          lang={other}
          data-lang={other}
          title={t.lang.title}
          aria-label={t.lang.label}
          onClick={() => setLang(other)}
        >
          {t.lang.button}
        </button>
        <button className="btn sm" id="helpBtn" aria-label={t.help.label} onClick={onHelp}>
          <span aria-hidden="true">?</span>
          <span className="ht"> {t.help.button}</span>
        </button>
      </div>
    </header>
  )
}
