import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { dangerClass } from '../../engine/index.ts'
import { dayLabel, useT } from '../../i18n/index.ts'
import { useLessonStrings } from '../../i18n/lesson.ts'
import { useAppStore } from '../../store/app.ts'
import { LESSON_STEPS, loadNights, QUIET_DAY, showStep, type Night } from '../../store/lesson.ts'
import { SCENE } from '../../store/try.ts'
import { stopGrow } from '../lab.ts'
import { TryQuestion } from './TryPane.tsx'
import '../../styles/lesson.css'

const LAYERS = ['ffmc', 'dmc', 'dc'] as const

/** A button that shows something in the picture, with its value. */
function Choice(p: { on: boolean; title: string; value: string; onClick: () => void }) {
  return (
    <button type="button" className="lessonopt" aria-pressed={p.on} onClick={p.onClick}>
      <span>{p.title}</span>
      <b>{p.value}</b>
    </button>
  )
}

/** Step 1: the number on two very different days. */
function NumberStep() {
  const t = useT()
  const l = useLessonStrings().number
  const { sel, select } = useAppStore()
  const label = (i: number) => dayLabel(t, SCENE.year, i)
  const fwi = (i: number) => SCENE.codes[i]!.fwi
  const cls = (i: number) => t.dangerClasses[dangerClass(fwi(i))]!
  return (
    <>
      <p>{l.text(label(SCENE.sel), t.num.f1(fwi(SCENE.sel)), cls(SCENE.sel))}</p>
      <p className="lessonact">{l.act}</p>
      {[SCENE.sel, QUIET_DAY].map((i) => (
        <Choice
          key={i}
          on={sel === i}
          title={`${label(i)} · ${cls(i)}`}
          value={t.num.f1(fwi(i))}
          onClick={() => select(i)}
        />
      ))}
      <p>{l.more}</p>
    </>
  )
}

/** Step 2: the three layers, each on the timeline. */
function LayersStep() {
  const t = useT()
  const l = useLessonStrings().layers
  const { metric, setMetric } = useAppStore()
  return (
    <>
      <p>{l.text}</p>
      <p className="lessonact">{l.act}</p>
      {LAYERS.map((k) => (
        <Choice
          key={k}
          on={metric === k}
          title={l[k]}
          value={t.num.f1(SCENE.codes[SCENE.sel]![k])}
          onClick={() => {
            // the codes are only on the timeline, so it opens if it was put away
            if (!useAppStore.getState().dockOpen) useAppStore.setState({ dockOpen: true })
            setMetric(k)
          }}
        />
      ))}
      <p>{l.more}</p>
    </>
  )
}

/** Step 3: what a danger class says and what it leaves out. */
function LimitsStep() {
  const l = useLessonStrings().limits
  const list = (title: string, items: readonly string[]) => (
    <div className="lessonlist">
      <h3>{title}</h3>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  )
  return (
    <>
      <p>{l.text}</p>
      {list(l.says, l.saysList)}
      {list(l.not, l.notList)}
      <p>{l.more}</p>
    </>
  )
}

/** Step 4: the same fire in spruce and in aspen. */
function ForestStep() {
  const l = useLessonStrings().forest
  const answered = useAppStore((s) => s.tryPick !== null)
  return (
    <>
      <TryQuestion mode="lab" />
      {answered && <p>{l.more}</p>}
    </>
  )
}

/** Step 5: a night that calms a fire and one that does not. */
function NightStep() {
  const t = useT()
  const l = useLessonStrings().night
  const { sel, select } = useAppStore()
  const [nights, setNights] = useState<{ calm: Night; busy: Night } | 'failed' | null>(null)
  useEffect(() => {
    let on = true
    loadNights().then(
      (n) => {
        if (!on) return
        setNights(n)
        select(n.calm.day)
      },
      () => on && setNights('failed'),
    )
    return () => {
      on = false
    }
  }, [select])
  return (
    <>
      <p>{l.text}</p>
      {nights === 'failed' && <p role="status">{l.failed}</p>}
      {nights !== null && nights !== 'failed' && (
        <>
          <p className="lessonact">{l.act}</p>
          {(['calm', 'busy'] as const).map((k) => {
            const n = nights[k]
            return (
              <Choice
                key={k}
                on={sel === n.day}
                title={`${dayLabel(t, SCENE.year, n.day)} · ${l[k]}`}
                value={l.hours(t.num.f1(n.late), t.num.f1(n.night))}
                onClick={() => select(n.day)}
              />
            )
          })}
        </>
      )}
      <p>{l.more}</p>
    </>
  )
}

const BODIES = [NumberStep, LayersStep, LimitsStep, ForestStep, NightStep]

/** The 10-minute lesson (#50): five steps in the panel's place, each with its own picture. */
export default function LessonPane({ step }: { step: number }) {
  const t = useT()
  const l = useLessonStrings()
  const { openTry, closeTry, closeLesson } = useAppStore()
  const title = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)

  // the lesson borrows the season and the lab like a Try it exercise, and gives them back at the end
  useLayoutEffect(() => {
    stopGrow()
    openTry()
    const s = useAppStore.getState()
    if (s.lesson) showStep(s.lesson.step)
    return closeTry
  }, [openTry, closeTry])

  // each step starts at its title, for the eye and for screen readers
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [step])

  const go = (i: number) => {
    if (i === step) return
    stopGrow()
    showStep(i)
  }
  const leave = () => {
    stopGrow()
    closeLesson()
    // this pane goes away, so keyboard focus moves to the panel that comes back
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>('.panel [role="tab"][aria-selected="true"]')?.focus(),
    )
  }
  const last = step === LESSON_STEPS.length - 1
  const cls = t.dangerClasses[dangerClass(SCENE.codes[SCENE.sel]!.fwi)]!
  const titles = [
    l.number.title,
    l.layers.title,
    l.limits.title(cls),
    l.forest.title,
    l.night.title,
  ]
  const Body = BODIES[step]!

  return (
    <>
      <div className="lessonbar">
        <b>{l.heading}</b>
        <button type="button" className="btn sm" id="lessonLeave" onClick={leave}>
          {l.leave}
        </button>
      </div>
      <div className="pbody" id="pbody" ref={body} tabIndex={0}>
        <div className="sec try lesson" data-step={step}>
          <p className="help lessoncount">
            {l.count(step + 1, LESSON_STEPS.length, t.modes[LESSON_STEPS[step]!].long)}
          </p>
          <h2 ref={title} tabIndex={-1}>
            {titles[step]}
          </h2>
          <Body key={step} />
          <div className="row">
            {step > 0 && (
              <button type="button" className="btn" id="lessonBack" onClick={() => go(step - 1)}>
                {l.back}
              </button>
            )}
            <button
              type="button"
              className="btn hot"
              id="lessonNext"
              onClick={() => {
                if (!last) return go(step + 1)
                leave()
                // a finished lesson starts over next time
                useAppStore.setState({ lessonAt: 0 })
              }}
            >
              {last ? l.finish : l.next}
            </button>
          </div>
          <nav className="lessonsteps" aria-label={l.steps}>
            {titles.map((x, i) => (
              <button
                key={x}
                type="button"
                aria-current={i === step ? 'step' : undefined}
                onClick={() => go(i)}
              >
                {i + 1}. {x}
              </button>
            ))}
          </nav>
          <p className="help">{l.note}</p>
        </div>
      </div>
    </>
  )
}
