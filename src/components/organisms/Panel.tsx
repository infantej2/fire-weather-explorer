import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { tabsFor, type PanelTab } from '../../store/modes.ts'
import { AboutSeasonPane } from './AboutSeasonPane.tsx'
import { CodesPane } from './CodesPane.tsx'
import { SourcePane } from './SourcePane.tsx'
import { WeatherPane } from './WeatherPane.tsx'

const tabKey = (t: PanelTab) =>
  t.startsWith('about-') ? 'about' : (t as Exclude<PanelTab, `about-${string}`>)

/** The open tab's contents. Tabs of modes not yet ported say so. */
function Pane({ tab }: { tab: PanelTab }) {
  const t = useT()
  switch (tab) {
    case 'source':
      return <SourcePane />
    case 'weather':
      return <WeatherPane />
    case 'codes':
      return <CodesPane />
    case 'about-season':
      return <AboutSeasonPane />
    default:
      return (
        <div className="sec">
          <p className="help">{t.panel.rebuilding}</p>
        </div>
      )
  }
}

/** Control panel: tabs for the current mode and the open pane. Season's panes are ported; the other modes' arrive with their chunks. */
export function Panel() {
  const t = useT()
  const { mode, tab, openTab, panelShut, setPanel } = useAppStore()
  const open = !panelShut[mode]
  const current = tab[mode]
  return (
    <section className="panel box" aria-label={t.panel.label}>
      <div className="tabs" role="tablist" aria-label={t.panel.label}>
        {tabsFor(mode).map((p) => (
          <button
            key={p}
            role="tab"
            data-ptab={p}
            data-for={mode}
            aria-selected={current === p}
            onClick={() => openTab(p)}
          >
            {t.panel.tabs[tabKey(p)]}
          </button>
        ))}
        <button
          className="ptoggle"
          id="pToggle"
          aria-expanded={open}
          aria-controls="pbody"
          title={open ? t.panel.hideTitle : t.panel.showTitle}
          onClick={() => setPanel(!open)}
        >
          <span className="pi" aria-hidden="true" />
          <span className="pt">{open ? t.panel.hideText : t.panel.showText}</span>
        </button>
      </div>
      <div className="pbody" id="pbody">
        <div data-pane={current} key={current}>
          <Pane tab={current} />
        </div>
      </div>
    </section>
  )
}
