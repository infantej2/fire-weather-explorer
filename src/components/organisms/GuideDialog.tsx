import { useEffect, useRef } from 'react'
import { useT } from '../../i18n/index.ts'
import { useGuides } from '../../i18n/guides.ts'
import { useAppStore } from '../../store/app.ts'
import { REPO_URL, REPORT_URL } from '../project.ts'
import { PANEL_TABS, type Mode, type PanelTab } from '../../store/modes.ts'

/** "How to use" dialog for one mode. It opens by itself the first time each mode is visited. */
export function GuideDialog({
  mode,
  open,
  onClose,
}: {
  mode: Mode
  open: boolean
  onClose: () => void
}) {
  const t = useT()
  const g = useGuides()
  const openTab = useAppStore((s) => s.openTab)
  const startLesson = useAppStore((s) => s.startLesson)
  const ref = useRef<HTMLDialogElement>(null)
  const guide = g.modes[mode]

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
      const body = d.querySelector<HTMLElement>('.gbody')
      if (body) body.scrollTop = 0
    } else if (!open && d.open) {
      if (typeof d.close === 'function') d.close()
      else d.removeAttribute('open')
    }
  }, [open, mode])

  return (
    <dialog
      ref={ref}
      id="guideDlg"
      aria-labelledby="guideTitle"
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="gbar">
        <span id="guideTitle">
          {g.heading} · {t.modes[mode].long}
        </span>
        <button className="btn sm sq" id="guideX" aria-label={g.close} onClick={onClose}>
          ×
        </button>
      </div>
      <div className="gbody">
        <div data-guide={mode}>
          <div className="sec guide">
            <h2>{guide.title}</h2>
            {guide.intro.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <ol>
              {guide.steps.map((s) => (
                <li key={s.lead}>
                  <b>{s.lead}</b> {s.text}
                </li>
              ))}
            </ol>
            {guide.notes.map((p) => (
              <p className="help" key={p}>
                {p}
              </p>
            ))}
            {guide.goto && (
              <div className="row">
                <button
                  className="btn sm hot"
                  data-goto={guide.goto.tab}
                  onClick={() => {
                    const tab = guide.goto?.tab
                    if (tab && (PANEL_TABS as readonly string[]).includes(tab))
                      openTab(tab as PanelTab)
                    onClose()
                  }}
                >
                  {guide.goto.label}
                </button>
                {mode === 'season' && (
                  <button className="btn sm" id="guideLesson" onClick={startLesson}>
                    {t.help.lesson}
                  </button>
                )}
              </div>
            )}
            <p className="help glinks">
              {t.help.links.lead} ·{' '}
              <a href={REPO_URL} target="_blank" rel="noopener">
                {t.help.links.code}
              </a>{' '}
              ·{' '}
              <a href={REPORT_URL} target="_blank" rel="noopener">
                {t.help.links.report}
              </a>{' '}
              ·{' '}
              <button
                type="button"
                className="aslink"
                onClick={() => {
                  openTab(`about-${mode}`)
                  onClose()
                }}
              >
                {t.help.links.sources}
              </button>
            </p>
          </div>
        </div>
      </div>
      <div className="gfoot">
        <span className="help">
          {g.foot.lead}
          <b>{g.foot.bold}</b>
          {g.foot.tail}
        </span>
        <button className="btn sm hot" id="guideOk" onClick={onClose}>
          {g.ok}
        </button>
      </div>
    </dialog>
  )
}
