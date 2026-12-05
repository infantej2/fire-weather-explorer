// Helpers for the What drives what parity tests: open the mode, set its controls, read what it shows.
import { expect, type Page } from '@playwright/test'
import { closeGuideIfOpen } from './legacy.ts'

export const TOPICS = ['wind', 'dry', 'rain', 'bui', 'fwi', 'fuel'] as const
export type TopicId = (typeof TOPICS)[number]

/** Each experiment's x input (and y for the heat maps), with the sliders' ranges and steps. */
export const AXES: Record<TopicId, { x: string; y?: string }> = {
  wind: { x: 'ws' },
  dry: { x: 'ffmc' },
  rain: { x: 'rain' },
  bui: { x: 'dmc', y: 'dc' },
  fwi: { x: 'isi', y: 'bui' },
  fuel: { x: 'ws' },
}
export const SPEC: Record<string, { min: number; max: number; step: number }> = {
  ws: { min: 0, max: 60, step: 1 },
  ffmc: { min: 60, max: 99, step: 0.5 },
  dmc: { min: 0, max: 150, step: 1 },
  dc: { min: 0, max: 800, step: 5 },
  isi: { min: 0, max: 40, step: 0.5 },
  bui: { min: 0, max: 200, step: 1 },
  rain: { min: 0, max: 40, step: 0.5 },
}

/** 10 evenly spaced slider values from lowest to highest, on the slider's steps. */
export function samples(k: string): number[] {
  const s = SPEC[k]!
  return Array.from(
    { length: 10 },
    (_, i) => +(Math.round((s.min + ((s.max - s.min) * i) / 9) / s.step) * s.step).toFixed(2),
  )
}

/** Switches to What drives what with the header's mode button and closes its first-visit guide. */
export async function openExplore(page: Page): Promise<void> {
  await page.locator('[data-mode="explore"]').click()
  await closeGuideIfOpen(page)
  await expect(page.locator('#exploreView')).toBeVisible()
  await expect(page.locator('#exChart path, #exChart rect.hc').first()).toBeAttached()
}

/**
 * Sets an experiment control as a user would. Legacy listens for `input` on its sliders and its
 * fuel picker; React listens for `input` on sliders and `change` on selects, so both are sent.
 */
export async function setExControl(page: Page, k: string, value: number | string) {
  await page.locator('#ex_' + k).evaluate((el, v) => {
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, String(v))
    el.dispatchEvent(new Event('input', { bubbles: true }))
    if (el instanceof HTMLSelectElement) el.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}

/**
 * Everything the mode shows for the current experiment: the chart's SVG markup, the readout and
 * sentences, the stage bar, and the Experiments tab's controls, buttons and hint.
 */
export async function exReadout(page: Page) {
  return page.evaluate(() => {
    const $ = (id: string) => document.getElementById(id)!
    const svg = $('exChart') as unknown as SVGSVGElement
    return {
      viewBox: svg.getAttribute('viewBox'),
      svg: svg.innerHTML,
      read: $('exRead').innerHTML,
      ins: $('exIns').innerHTML,
      title: $('stageTitle').textContent,
      sub: $('stageSub').textContent,
      list: [...document.querySelectorAll('#exList .qbtn')].map((b) => [
        b.textContent,
        b.getAttribute('aria-pressed'),
      ]),
      ctls: [...document.querySelectorAll('#exCtls .ctl')].map((c) => ({
        cls: c.className,
        label: c.querySelector('label')!.textContent,
        input: (c.querySelector('input,select') as HTMLInputElement).value,
        p: (c.querySelector('input') as HTMLInputElement | null)?.style.getPropertyValue('--p'),
      })),
      sweep: $('exSweep').textContent,
      sweepAria: $('exSweep').getAttribute('aria-label'),
      load: $('exLoad').textContent,
      hint: $('exHint').textContent,
    }
  })
}

/**
 * Text of each heading, paragraph, list item, label and button under `sel`. Legacy's markup is
 * indented, so runs of ASCII white space count as one space (non-breaking spaces still count).
 */
export const paneBlocks = (page: Page, sel: string) =>
  page
    .locator(sel)
    .evaluate((e) =>
      [...e.querySelectorAll('h2,h3,p,li,label,button')].map((b) =>
        (b.textContent ?? '').replace(/[ \n\t]+/g, ' ').trim(),
      ),
    )
