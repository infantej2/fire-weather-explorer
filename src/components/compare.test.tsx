// #48: the numbers on screen are the engine's, for the older FWI and for FWI2025.
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { decodeHourly } from '../data/hourly/index.ts'
import { compareSeason } from '../engine/compare.ts'
import { COMPARE_STRINGS } from '../i18n/compare.ts'
import { useAppStore } from '../store/app.ts'
import { START_SOURCE } from '../store/season.ts'
import { pickDays, rainAfterReading } from './compare.ts'
import CompareView from './organisms/CompareView.tsx'

const hourly = decodeHourly(
  new Uint8Array(inflateRawSync(readFileSync('src/data/hourly/on2026.bin'))),
)
const load = vi.hoisted(() => vi.fn())
vi.mock('../data/hourly/index.ts', async (original) => ({
  ...(await original<typeof import('../data/hourly/index.ts')>()),
  loadHourly: load,
}))

const st = () => useAppStore.getState()
const text = (id: string) => document.getElementById(id)?.textContent

beforeEach(() => {
  load.mockReset().mockResolvedValue(hourly)
  st().loadSource(START_SOURCE)
  useAppStore.setState({ lang: 'en', seasonView: 'compare' })
})
afterEach(cleanup)

const want = () => compareSeason(hourly, st().site, st().year, st().startDay)

describe('old vs new FWI view', () => {
  it('shows the engine’s numbers on several days, and puts the 5 pm line on the timeline', async () => {
    render(<CompareView />)
    await screen.findByText(COMPARE_STRINGS.en.older)
    const days = want()
    for (const i of [60, 102, 104, 150, 182]) {
      act(() => st().select(i))
      expect(text('cmpOlder')).toBe(st().codes[i]!.fwi.toFixed(1))
      expect(text('cmpNewer')).toBe(days[i]!.late!.toFixed(1))
      expect(text('cmpPeak')).toContain(days[i]!.peak.toFixed(1))
    }
    expect(st().compareLine).toEqual(days.map((d) => d?.late ?? null))
    cleanup()
    expect(st().compareLine).toBeNull()
  })

  it('explains rain that came after the older FWI’s reading', async () => {
    render(<CompareView />)
    await screen.findByText(COMPARE_STRINGS.en.older)
    const rain = rainAfterReading(want()[102]!)
    expect(rain).toBeGreaterThanOrEqual(0.5)
    expect(document.body.textContent).toContain(COMPARE_STRINGS.en.whyLater(rain.toFixed(1)))
  })

  it('keeps the loaded weather when a day is edited, and says so', async () => {
    render(<CompareView />)
    await screen.findByText(COMPARE_STRINGS.en.older)
    const before = text('cmpOlder')
    act(() => {
      st().beginEdit()
      st().setDay(102, { R: 30 })
    })
    expect(text('cmpOlder')).toBe(before)
    expect(screen.getByText(COMPARE_STRINGS.en.edited)).toBeTruthy()
  })

  it('offers a real season when the loaded one has no hourly weather', () => {
    st().loadSource({ kind: 'made', id: 'heat' })
    render(<CompareView />)
    expect(screen.getByText(COMPARE_STRINGS.en.daily)).toBeTruthy()
    fireEvent.click(screen.getByText(COMPARE_STRINGS.en.open))
    expect(st().source).toMatchObject(START_SOURCE)
  })

  it('can try again after a failed load', async () => {
    load.mockRejectedValueOnce(new Error('offline'))
    render(<CompareView />)
    fireEvent.click(await screen.findByText(COMPARE_STRINGS.en.retry))
    await screen.findByText(COMPARE_STRINGS.en.older)
  })

  it('says when codes start before they do', async () => {
    st().select(5)
    render(<CompareView />)
    await screen.findByText(COMPARE_STRINGS.en.notStarted('May 27'))
  })
})

describe('days worth a look', () => {
  it('are three different days, each the extreme it claims', () => {
    const days = want()
    const { codes } = st()
    const p = pickDays(days, codes)
    const gaps = days.map((d, i) => (d?.late == null ? 0 : d.late - codes[i]!.fwi))
    expect(gaps[p.newer!]).toBe(Math.max(...gaps))
    expect(gaps[p.older!]).toBe(Math.min(...gaps))
    expect(new Set([p.newer, p.older, p.active]).size).toBe(3)
  })
})
