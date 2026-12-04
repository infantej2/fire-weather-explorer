import { useEffect, useRef, type CSSProperties } from 'react'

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
  const p = (((value - min) / (max - min || 1)) * 100).toFixed(1) + '%'
  return (
    <div className="ctl">
      <label htmlFor={id}>
        {label} <output id={id + 'o'}>{output}</output>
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
