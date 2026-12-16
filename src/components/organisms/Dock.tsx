import { useT } from '../../i18n/index.ts'
import { useAppStore, type Metric } from '../../store/app.ts'
import { Timeline } from './Timeline.tsx'

const METRICS: Metric[] = ['fwi', 'ffmc', 'dmc', 'dc', 'isi', 'bui']

/** Season timeline dock: metric buttons, brush bar, chart and weather strip. */
export function Dock() {
  const t = useT()
  const compare = useAppStore((s) => s.compareLine !== null && s.metric === 'fwi')
  const { metric, setMetric, dockOpen, setDock, brush, setBrush } = useAppStore()
  return (
    <section className="dock box tl" aria-label={t.dock.label}>
      <div className="dockbar">
        <span className="lbl">{t.dock.heading}</span>
        <div className="row" role="group" aria-label={t.dock.chartShows}>
          {METRICS.map((m) => (
            <button
              key={m}
              className="btn sm"
              data-metric={m}
              data-term={m}
              aria-pressed={metric === m}
              onClick={() => setMetric(m)}
            >
              {t.dock.metrics[m]}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <div className="legend">
          <span>
            <i />
            {compare ? t.dock.legendOlder : t.dock.legendSeason}
          </span>
          {compare && (
            <span>
              <i className="nw" />
              {t.dock.legendNewer}
            </span>
          )}
          {!compare && (
            <span>
              <i className="gh" />
              {t.dock.legendGhost}
            </span>
          )}
        </div>
        <button
          className="dtoggle"
          id="dToggle"
          aria-expanded={dockOpen}
          title={dockOpen ? t.dock.hide : t.dock.show}
          onClick={() => setDock(!dockOpen)}
        >
          <span aria-hidden="true">▾</span>
          <span className="dt"> {t.dock.toggle}</span>
        </button>
      </div>
      <div className="paintbar" id="paintBar" hidden={!brush}>
        <span id="paintMsg">{brush ? t.paint.message(t.paint.names[brush]) : ''}</span>
        <span className="spacer" />
        <button className="btn sm" id="paintDone" onClick={() => setBrush(null)}>
          {t.paint.done}
        </button>
      </div>
      <Timeline />
    </section>
  )
}
