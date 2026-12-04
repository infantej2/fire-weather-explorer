import { useEffect, useRef, type CSSProperties } from 'react'

/** A source tag after the value: where it comes from, highlighted when it is the user's own. */
export interface RangeSource {
  id: string
  text: string
  custom: boolean
}

/**
 * A labelled range slider in the legacy `.ctl` layout. `onInput` fires while it moves,
 * `onCommit` when the user lets go (the native change event).
 */
export function RangeControl({
  id,
  label,
  output,
  min,
  max,
  step,
  value,
  onInput,
  onCommit,
  wrapId,
  hidden,
  src,
}: {
  id: string
  label: string
  output: string
  min: number
  max: number
  step: number
  value: number
  onInput: (v: number) => void
  onCommit?: () => void
  /** id of the `.ctl` wrapper */
  wrapId?: string
  hidden?: boolean
  src?: RangeSource
}) {
  const ref = useRef<HTMLInputElement>(null)
  const commit = useRef(onCommit)
  useEffect(() => {
    commit.current = onCommit
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = () => commit.current?.()
    el.addEventListener('change', f)
    return () => el.removeEventListener('change', f)
  }, [])
  // the filled part of the track (the legacy app set --p every 150 ms)
  // computed from the value the slider shows, which the browser snaps to a step
  const shown = Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step))
  const p = (((shown - min) / (max - min || 1)) * 100).toFixed(1) + '%'
  const out = <output id={id + 'o'}>{output}</output>
  return (
    <div className="ctl" id={wrapId} hidden={hidden}>
      <label htmlFor={id}>
        {label}{' '}
        {src ? (
          <span>
            {out}
            <span className={src.custom ? 'src custom' : 'src'} id={src.id}>
              {src.text}
            </span>
          </span>
        ) : (
          out
        )}
      </label>
      <input
        ref={ref}
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--p': p } as CSSProperties}
        onChange={(e) => onInput(+e.currentTarget.value)}
      />
    </div>
  )
}
