import { lazy, Suspense, useEffect } from 'react'
import { STRINGS } from '../../i18n/index.ts'
import { syncDocument, useAppStore } from '../../store/app.ts'
import { GuideDialog } from './GuideDialog.tsx'
import { Dock } from './Dock.tsx'
import { Header } from './Header.tsx'
import { Panel } from './Panel.tsx'
import { Stage } from './Stage.tsx'
import { Tooltip } from './Tooltip.tsx'

const LinkNotice = lazy(() => import('./LinkNotice.tsx'))

/** The app frame: header, stage, timeline dock and control panel, with the legacy layout classes. */
export function AppShell() {
  const {
    mode,
    panelShut,
    dockOpen,
    guideOpen,
    seasonView,
    notice,
    lesson,
    setGuide,
    step,
    setPlaying,
  } = useAppStore()

  useEffect(() => syncDocument((l) => STRINGS[l].title), [])

  // ← and → move one day in Season and Fire lab, as in the legacy app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a focused view that used the key itself (the Fire lab hillside turns with arrows)
      if (e.defaultPrevented) return
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase() ?? ''
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return
      const s = useAppStore.getState()
      if (e.key === 'Escape') return s.setBrush(null)
      const m = s.mode
      if (m !== 'season' && m !== 'lab') return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        setPlaying(false)
        step(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [step, setPlaying])

  const cls = [
    'app',
    mode !== 'season' && 'nodock',
    mode === 'explore' && 'explore',
    (mode === 'explore' || mode === 'map' || mode === 'danger') && 'noday',
    (mode === 'map' || mode === 'danger') && 'mapmode',
    mode === 'danger' && 'dangermode',
    mode === 'lab' && 'labmode',
    panelShut[mode] && !lesson && 'pclosed',
    !dockOpen && 'dclosed',
    mode === 'season' && seasonView === 'compare' && 'comparing',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <Tooltip />
      <GuideDialog mode={mode} open={guideOpen} onClose={() => setGuide(false)} />
      {notice && (
        <Suspense fallback={null}>
          <LinkNotice notice={notice} />
        </Suspense>
      )}
      <div className={cls}>
        <Header onHelp={() => setGuide(true)} />
        <div className="main">
          <Stage />
          <Dock />
          <Panel />
        </div>
      </div>
    </>
  )
}
