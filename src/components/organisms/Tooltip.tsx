import { useEffect } from 'react'
import { SOURCE_STRINGS } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { escapeHtml, hideTip, showTip } from '../tip.ts'

/** Wait before a hovered glossary term shows its definition, ms (legacy). */
const HOVER_DELAY = 280

/**
 * The shared tooltip element, and glossary tips: hover a [data-term] (or tap it on a touch screen)
 * for a short definition. Ported from the legacy gtip handlers (EN copy lines 4562–4568).
 */
export function Tooltip() {
  const mode = useAppStore((s) => s.mode)

  useEffect(() => hideTip(), [mode])

  useEffect(() => {
    const gtip = (el: HTMLElement) => {
      const g = (SOURCE_STRINGS[useAppStore.getState().lang].gloss as Record<string, string[]>)[
        el.dataset.term ?? ''
      ]
      if (!g) return
      const r = el.getBoundingClientRect()
      showTip(
        '<b>' + escapeHtml(g[0]) + '</b>' + escapeHtml(g[1]),
        r.left + Math.min(r.width / 2, 60),
        r.top,
        true,
      )
    }
    let timer = 0
    let current: HTMLElement | null = null
    const termOf = (t: EventTarget | null) =>
      t instanceof Element ? t.closest<HTMLElement>('[data-term]') : null
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const el = termOf(e.target)
      if (!el || el === current) return
      current = el
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (current === el) gtip(el)
      }, HOVER_DELAY)
    }
    const out = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !current) return
      if (e.relatedTarget instanceof Node && current.contains(e.relatedTarget)) return
      clearTimeout(timer)
      current = null
      hideTip()
    }
    const click = (e: MouseEvent) => {
      const el = termOf(e.target)
      const tip = document.getElementById('tip')
      if (!tip) return
      if (el && !el.closest('button') && (e as PointerEvent).pointerType !== 'mouse') {
        const open = !tip.hidden && tip.dataset.term === el.dataset.term
        if (open) return hideTip()
        gtip(el)
        tip.dataset.term = el.dataset.term
        return
      }
      if (!el && tip.classList.contains('wide')) hideTip()
    }
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    document.addEventListener('click', click)
    window.addEventListener('scroll', hideTip, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      document.removeEventListener('click', click)
      window.removeEventListener('scroll', hideTip, true)
    }
  }, [])

  return <div className="tip" id="tip" role="status" hidden />
}
