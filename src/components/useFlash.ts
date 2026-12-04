import { useEffect, useRef } from 'react'
import { reduceMotion } from './season.ts'

/** A value that changes after a pause flashes once; not while it keeps changing (legacy, ms). */
const QUIET_MS = 700

/**
 * Flashes the element (the legacy `tick` class) when `value` changes after a pause, so the eye
 * catches what moved. Off with reduced motion, as in the legacy app.
 */
export function useFlash<T extends HTMLElement>(value: unknown) {
  const ref = useRef<T>(null)
  const last = useRef(0)
  useEffect(() => {
    const e = ref.current
    if (reduceMotion || !e) return
    const now = performance.now()
    if (now - last.current > QUIET_MS) {
      e.classList.remove('tick')
      void e.offsetWidth
      e.classList.add('tick')
    }
    last.current = now
  }, [value])
  return ref
}
