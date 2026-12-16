import { lazy, Suspense, useLayoutEffect, useRef } from 'react'
import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { tabsFor, type PanelTab } from '../../store/modes.ts'
import { CodesPane } from './CodesPane.tsx'
import { FireSetupPane } from './FireSetupPane.tsx'
import { FuelsPane } from './FuelsPane.tsx'
import { SourcePane } from './SourcePane.tsx'
import { WeatherPane } from './WeatherPane.tsx'

// the map modes' tabs use the map data, so they load on demand with it
const MapPane = lazy(() => import('./MapPane.tsx'))
const AboutMapPane = lazy(() => import('./AboutMapPane.tsx'))
const DangerPane = lazy(() => import('./DangerPane.tsx'))
const AboutDangerPane = lazy(() => import('./AboutDangerPane.tsx'))
// so do What drives what's, with its strings
const ExplorePane = lazy(() => import('./ExplorePane.tsx'))
const AboutExplorePane = lazy(() => import('./AboutExplorePane.tsx'))
// and the Season and Fire lab Sources tabs, with the full glossary
const AboutSeasonPane = lazy(() => import('./AboutSeasonPane.tsx'))
const AboutLabPane = lazy(() => import('./AboutLabPane.tsx'))
// and the Try it exercises
const TryPane = lazy(() => import('./TryPane.tsx'))
// and the 10-minute lesson, which takes the panel's place while it is open
const LessonPane = lazy(() => import('./LessonPane.tsx'))

const tabKey = (t: PanelTab) =>
  t.startsWith('about-')
    ? 'about'
    : t.startsWith('try-')
      ? 'try'
      : (t as Exclude<PanelTab, `about-${string}` | `try-${string}`>)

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
    case 'try-season':
      return (
        <Suspense fallback={null}>
          <TryPane mode="season" />
        </Suspense>
      )
    case 'try-lab':
      return (
        <Suspense fallback={null}>
          <TryPane mode="lab" />
        </Suspense>
      )
    case 'about-season':
      return (
        <Suspense fallback={null}>
          <AboutSeasonPane />
        </Suspense>
      )
    case 'fire':
      return <FireSetupPane />
    case 'fuels':
      return <FuelsPane />
    case 'about-lab':
      return (
        <Suspense fallback={null}>
          <AboutLabPane />
        </Suspense>
      )
    case 'explore':
      return (
        <Suspense fallback={null}>
          <ExplorePane />
        </Suspense>
      )
    case 'about-explore':
      return (
        <Suspense fallback={null}>
          <AboutExplorePane />
        </Suspense>
      )
    case 'mapctl':
      return (
        <Suspense fallback={null}>
          <MapPane />
        </Suspense>
      )
    case 'about-map':
      return (
        <Suspense fallback={null}>
          <AboutMapPane />
        </Suspense>
      )
    case 'dangerctl':
      return (
        <Suspense fallback={null}>
          <DangerPane />
        </Suspense>
      )
    case 'about-danger':
      return (
        <Suspense fallback={null}>
          <AboutDangerPane />
        </Suspense>
      )
    default:
      return (
        <div className="sec">
          <p className="help">{t.panel.rebuilding}</p>
        </div>
      )
  }
}

/** Control panel: tabs for the current mode and the open pane. Every mode's panes are ported. */
export function Panel() {
  const t = useT()
  const { mode, tab, openTab, panelShut, setPanel, lesson } = useAppStore()
  const open = !panelShut[mode]
  const current = tab[mode]
  // a newly opened tab starts at its top, as legacy openTab did (also on a mode change)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0
  }, [mode, current])
  if (lesson)
    return (
      <section className="panel box" aria-label={t.panel.label}>
        <Suspense fallback={null}>
          <LessonPane step={lesson.step} />
        </Suspense>
      </section>
    )
  return (
    <section className="panel box" aria-label={t.panel.label}>
      <div className="tabs">
        {/* the tab list holds only the tabs; the panel toggle sits beside it (display: contents keeps the legacy layout) */}
        <div className="tablist" role="tablist" aria-label={t.panel.label}>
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
        </div>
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
      <div className="pbody" id="pbody" ref={body} tabIndex={0}>
        <div data-pane={current} key={current}>
          <Pane tab={current} />
        </div>
      </div>
    </section>
  )
}
