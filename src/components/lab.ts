// Fire lab helpers for the UI: the Watch it grow animation and the displayed numbers.
import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Strings } from '../i18n/en.ts'
import { useAppStore, type AppState } from '../store/app.ts'
import { fireArea, labFire, LAB_MAX_ET, type LabHost } from '../store/lab.ts'
import { TRY_ORDER, tryScale } from '../store/try.ts'
import type { FireLabResult } from '../engine/index.ts'

/** Watch it grow runs from 1 to 120 minutes in this many ms (legacy). */
export const GROW_MS = 7000

let growRaf = 0

/** Stops Watch it grow (legacy `stopGrow`). */
export function stopGrow(): void {
  if (!growRaf) return
  cancelAnimationFrame(growRaf)
  growRaf = 0
  useAppStore.getState().setGrowing(false)
}

/** Starts Watch it grow, or pauses it when it is running (legacy #grow click). */
export function toggleGrow(): void {
  if (growRaf) return stopGrow()
  const t0 = performance.now()
  useAppStore.getState().setGrowing(true)
  const step = (now: number) => {
    const t = Math.min(LAB_MAX_ET, 1 + ((now - t0) / GROW_MS) * (LAB_MAX_ET - 1))
    useAppStore.getState().setLab({ et: Math.round(t) })
    if (t < LAB_MAX_ET) growRaf = requestAnimationFrame(step)
    else {
      growRaf = 0
      useAppStore.getState().setGrowing(false)
    }
  }
  growRaf = requestAnimationFrame(step)
}

/** Moves the time slider: the user's choice stops Watch it grow. */
export function setElapsed(et: number): void {
  stopGrow()
  useAppStore.getState().setLab({ et })
}

/** The lab's displayed numbers (legacy `update`). */
export function labReadout(t: Strings, s: LabHost, res: FireLabResult, E: number) {
  return {
    ros: t.lab.ros(res.ros),
    hfi: t.lab.hfi(res.hfi),
    ft: t.lab.ft(t.lab.fireTypes[res.ft], res.ft !== 'S' ? res.cfb : null),
    size: t.lab.size(t.lab.dist(res.dh + res.db), t.lab.dist(2 * res.df)),
    clock: t.lab.clock(s.lab.et, fireArea(res)),
    scale: t.lab.scale(t.lab.dist(2 * E)),
  }
}

/** The store fields the lab's numbers depend on, re-read only when one of them changes. */
export function useLabHost(): LabHost {
  return useAppStore(
    useShallow((s) => ({
      lab: s.lab,
      ovr: s.ovr,
      sel: s.sel,
      year: s.year,
      site: s.site,
      days: s.days,
      codes: s.codes,
    })),
  )
}

/** The question open in Fire lab's Try it tab, or null. */
const openQuestion = (s: Pick<AppState, 'mode' | 'trySaved' | 'tryAt'>) =>
  s.mode === 'lab' && s.trySaved ? TRY_ORDER.lab[s.tryAt.lab]! : null

/** The fire and the plot scale to draw: an open question keeps one scale before and after. */
export function shownFire(s: AppState): { res: FireLabResult; E: number } {
  const f = labFire(s)
  const q = openQuestion(s)
  return q ? { ...f, E: tryScale(q) } : f
}

/** The fire now and the plot scale, recomputed when an input changes. */
export function useLabFire(h: LabHost): { res: FireLabResult; E: number } {
  const q = useAppStore(openQuestion)
  return useMemo(() => {
    const f = labFire(h)
    return q ? { ...f, E: tryScale(q) } : f
  }, [h, q])
}
