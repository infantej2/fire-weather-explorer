// Issue #11: the layout holds at legacy's three breakpoints (above 1000 px, 600–1000 px, below
// 600 px), in every mode, with the panel open and closed, in English and French.
//
// Two kinds of check:
// - on its own: no sideways scrolling; header, stage and panel visible and not overlapping; every
//   control inside the page's width, not covered by anything else once scrolled to, and with its
//   text not cut off;
// - against legacy: the header, stage, panel, timeline and every control with an id sit at the
//   same place and size as on the legacy page (within 1 px).
import { expect, test, type Page } from '@playwright/test'
import { BREAKPOINTS, MODES, openMode, settled } from './a11y.ts'
import { openApp, openLegacy } from './legacy.ts'

/**
 * Problems inherited from legacy whose fix changes the look, with the issue that fixes them (mockup
 * first). Still found and printed, but they don't fail the test until their issue lands. Empty
 * since #32.
 */
const TRACKED: Record<string, string> = {}

/**
 * Intended differences from legacy's layout: which positions not to compare, and when. The own
 * checks still apply to them.
 */
const INTENDED: Record<string, (width: number, where: string) => boolean> = {
  // #32: below 600 px the question title shrinks, so the stage bar's Sweep button sits further left
  // #53: on small phones the play button shows only its symbol, so the FWI badge doesn't cover it
  '#play': (width) => width <= 410,
  '#qSweep': (width, where) => width <= 600 && where.startsWith('explore'),
}

const REGIONS = ['header.top', '.stage', '.panel', '.dock']
const CONTROLS = 'button, input, select, a[href], summary, [tabindex="0"]'
// compared with legacy by id: the controls and the views (some gained tabindex in this chunk)
const PLACED = 'button, input, select, a[href], summary, canvas, svg'

/** Checks that need no reference: returns a list of problems, empty when the layout holds. */
async function problems(page: Page): Promise<string[]> {
  const out: string[] = await page.evaluate(
    ({ REGIONS, CONTROLS }) => {
      const p: string[] = []
      const de = document.documentElement
      if (de.scrollWidth > de.clientWidth)
        p.push(`page scrolls sideways by ${de.scrollWidth - de.clientWidth}px`)
      const shown = (e: Element) => {
        const b = e.getBoundingClientRect()
        return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'
      }
      const boxes: Record<string, DOMRect> = {}
      for (const sel of REGIONS) {
        const e = document.querySelector(sel)
        if (!e) continue
        if (shown(e)) boxes[sel] = e.getBoundingClientRect()
      }
      for (const sel of ['header.top', '.stage', '.panel'])
        if (!boxes[sel]) p.push(`${sel} not visible`)
      const names = Object.keys(boxes)
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++) {
          const a = boxes[names[i]!]!
          const b = boxes[names[j]!]!
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
          const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
          if (w > 1 && h > 1)
            p.push(`${names[i]} overlaps ${names[j]} (${w.toFixed(0)}×${h.toFixed(0)})`)
        }
      const name = (e: Element) =>
        e.id
          ? '#' + e.id
          : e.tagName.toLowerCase() +
            (e.getAttribute('data-ptab')
              ? `[data-ptab=${e.getAttribute('data-ptab')}]`
              : e.getAttribute('data-mode')
                ? `[data-mode=${e.getAttribute('data-mode')}]`
                : '.' + (e.getAttribute('class') ?? '').split(' ')[0])
      for (const e of document.querySelectorAll(CONTROLS)) {
        if (!shown(e) || e.closest('[hidden], dialog:not([open])')) continue
        const b = e.getBoundingClientRect()
        // outside the page's width, and not in a strip that scrolls sideways (the panel's tabs do)
        let scrolls = false
        for (let q = e.parentElement; q; q = q.parentElement) {
          const ox = getComputedStyle(q).overflowX
          if ((ox === 'auto' || ox === 'scroll') && q.scrollWidth > q.clientWidth) scrolls = true
        }
        if (!scrolls && (b.left < -1 || b.right > innerWidth + 1))
          p.push(`${name(e)} sticks out sideways (${b.left.toFixed(0)}–${b.right.toFixed(0)})`)
        // text cut off: a button or label narrower than its text, with nothing to scroll to
        if (
          (e.tagName === 'BUTTON' || e.tagName === 'A') &&
          e.scrollWidth > e.clientWidth + 1 &&
          getComputedStyle(e).overflowX !== 'visible'
        )
          p.push(`${name(e)} text cut off (${e.scrollWidth} > ${e.clientWidth})`)
      }
      return p
    },
    { REGIONS, CONTROLS },
  )
  // covered controls: scroll each into view and ask what is on top at its centre
  const ids = await page.locator(CONTROLS).evaluateAll((es) =>
    es
      .filter((e) => {
        const b = e.getBoundingClientRect()
        return (
          b.width > 2 &&
          b.height > 2 &&
          getComputedStyle(e).visibility !== 'hidden' &&
          !e.closest('[hidden], dialog:not([open])')
        )
      })
      .map((e, i) => {
        e.setAttribute('data-l', String(i))
        return String(i)
      }),
  )
  for (const i of ids) {
    const hit = await page.locator(`[data-l="${i}"]`).evaluate((e) => {
      e.scrollIntoView({ block: 'center', inline: 'nearest' })
      const b = e.getBoundingClientRect()
      const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
      const ok =
        !!top &&
        (top === e ||
          e.contains(top) ||
          top.contains(e) ||
          (e as HTMLInputElement).labels?.[0]?.contains(top))
      return ok
        ? null
        : `${e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + e.className} covered by ${top ? (top.id ? '#' + top.id : top.tagName.toLowerCase() + '.' + top.getAttribute('class')) : 'nothing'}`
    })
    if (hit) out.push(hit)
  }
  await page.evaluate(() => {
    document.querySelectorAll('[data-l]').forEach((e) => e.removeAttribute('data-l'))
    // scrollIntoView also scrolls clipped boxes (the stage bar, the tab strip): put them all back
    window.scrollTo(0, 0)
    document.querySelectorAll('*').forEach((e) => {
      if (e.scrollLeft) e.scrollLeft = 0
      if (e.scrollTop) e.scrollTop = 0
    })
  })
  return out
}

/** Where the regions and every control with an id sit, rounded to whole pixels. */
const geometry = (page: Page) =>
  page.evaluate(
    ({ REGIONS, PLACED }) => {
      const r = (e: Element) => {
        const b = e.getBoundingClientRect()
        return [b.left, b.top, b.width, b.height].map(Math.round)
      }
      const out: Record<string, number[]> = {}
      for (const sel of REGIONS) {
        const e = document.querySelector(sel)
        if (e) out[sel] = r(e)
      }
      for (const e of document.querySelectorAll(PLACED)) {
        const b = e.getBoundingClientRect()
        if (e.id && b.width > 0 && b.height > 0) out['#' + e.id] = r(e)
      }
      return out
    },
    { REGIONS, PLACED },
  )

for (const bp of BREAKPOINTS)
  for (const lang of ['en', 'fr'] as const)
    test(`layout · ${bp.name} (${bp.width}×${bp.height}) · ${lang}`, async ({ browser }, info) => {
      test.setTimeout(300_000)
      const make = async (base?: string) =>
        (
          await browser.newContext({
            viewport: { width: bp.width, height: bp.height },
            ...(base ? { baseURL: base } : {}),
          })
        ).newPage()
      const legacy = await make()
      const app = await make(info.project.use.baseURL)
      await openLegacy(legacy, `#lang=${lang}`)
      await openApp(app, `#lang=${lang}`)
      const found: string[] = []
      for (const mode of MODES) {
        for (const p of [legacy, app]) await openMode(p, mode)
        // the map modes: wait for the base layer's first draw. Until then #mapBase shows at its
        // pixel size, half its drawn size, which a slow run can catch (#39)
        if (mode === 'map' || mode === 'danger')
          for (const p of [legacy, app])
            await expect
              .poll(() => p.locator('#mapBase').evaluate((c) => (c as HTMLElement).style.width), {
                timeout: 30_000,
              })
              .not.toBe('')
        // The Try it tabs (#44), Season's view switch (#48) and the share button (#56) are new. They
        // are set aside while positions are compared, the panel
        // toggle's click included, because on a phone the tab bar scrolls when it has more tabs.
        const added = app.locator('[data-ptab^="try-"], [data-added]')
        const setAside = (hidden: boolean) =>
          added.evaluateAll((es, h) => es.forEach((e) => ((e as HTMLElement).hidden = h)), hidden)
        await setAside(true)
        for (const state of ['panel open', 'panel closed']) {
          if (state === 'panel closed')
            for (const p of [legacy, app]) await p.locator('#pToggle').click()
          // let the panel's open and close transitions end on both pages
          for (const p of [legacy, app]) await settled(p)
          const where = `${mode}, ${state}`
          // against legacy first (the own checks scroll things into view). Legacy hides the Live
          // weather option when it can't reach Open-Meteo (as in these offline tests); the app
          // always shows it, so it is set aside while comparing positions.
          const want = await geometry(legacy)
          const live = app.locator('[data-pane="source"] [data-kind="live"]')
          const hasLive = (await live.count()) > 0
          if (hasLive) await live.evaluate((e) => ((e as HTMLElement).hidden = true))
          const got = await geometry(app)
          if (hasLive) await live.evaluate((e) => ((e as HTMLElement).hidden = false))
          for (const k of Object.keys({ ...want, ...got })) {
            if (INTENDED[k]?.(bp.width, where)) continue
            const a = want[k]
            const b = got[k]
            if (!a || !b) found.push(`${where}: ${k} ${a ? 'missing in the app' : 'not in legacy'}`)
            else if (a.some((v, i) => Math.abs(v - b[i]!) > 1))
              found.push(`${where}: ${k} at ${b} (legacy ${a})`)
          }
          // the own checks see the page as users do, with every tab
          const bar = app.locator('[role="tablist"]:has([data-ptab])')
          const left = await bar.evaluate((e) => e.scrollLeft)
          await setAside(false)
          for (const s of await problems(app)) found.push(`${where}: ${s}`)
          await setAside(true)
          await bar.evaluate((e, x) => (e.scrollLeft = x), left)
        }
        for (const p of [legacy, app]) await p.locator('#pToggle').click()
        await setAside(false)
      }
      for (const f of found) console.log(f)
      const failing = found.filter((f) => !Object.keys(TRACKED).some((k) => f.startsWith(k)))
      for (const f of found.filter((f) => !failing.includes(f)))
        console.log(
          `tracked in ${TRACKED[Object.keys(TRACKED).find((k) => f.startsWith(k))!]}: ${f}`,
        )
      expect(failing).toEqual([])
    })
