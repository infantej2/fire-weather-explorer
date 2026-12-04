import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { tabsFor, type PanelTab } from '../../store/modes.ts'

const tabKey = (t: PanelTab) =>
  t.startsWith('about-') ? 'about' : (t as Exclude<PanelTab, `about-${string}`>)

/** Control panel: tabs for the current mode and the open pane. Pane contents arrive with each mode. */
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
          <div className="sec">
            <p className="help">{t.panel.rebuilding}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
