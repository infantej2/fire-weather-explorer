import { beforeEach, describe, expect, it } from 'vitest'
import { BRUSHES, SEASON_DAYS, computeSeason } from '../engine/index.ts'
import { REAL_SEASONS } from '../data/index.ts'
import { useAppStore } from './app.ts'
import { focusDay, isDayEdited, START_SOURCE, UNDO_LIMIT } from './season.ts'

const st = () => useAppStore.getState()

beforeEach(() => {
  st().loadSource(START_SOURCE)
  useAppStore.setState({ mode: 'season', live: {} })
})

describe('season store', () => {
  it('opens on Northwestern Ontario 2026 at its focus day, as the legacy start-up does', () => {
    expect(st().source).toEqual({ kind: 'real', id: 'on2026', edited: false })
    expect(st().year).toBe(2026)
    expect(st().sel).toBe(REAL_SEASONS.on2026!.focusDay)
    expect(st().days).toHaveLength(SEASON_DAYS)
    expect(st().codes).toHaveLength(SEASON_DAYS)
    expect(st().codes[st().startDay - 1]!.pre).toBe(true)
    expect(st().codes[st().startDay]!.pre).toBeUndefined()
  })

  it('codes are the engine run over the loaded weather and site', () => {
    const { days, site, year, codes, startDay } = st()
    expect({ codes, startDay }).toEqual(computeSeason(days, { lat: site.lat, year }))
  })

  it('picks the legacy focus day for each kind of source', () => {
    st().loadSource({ kind: 'made', id: 'heat' })
    expect(st().sel).toBe(70)
    st().loadSource({ kind: 'made', id: 'spring' })
    expect(st().sel).toBe(90)
    st().loadSource({ kind: 'real', id: 'fmm2016' })
    expect(st().sel).toBe(32)
    expect(st().year).toBe(2016)
    st().loadSource({ kind: 'typical', id: 'lyt', seed: 3 })
    expect(st().source).toMatchObject({ kind: 'typical', id: 'lyt', seed: 3 })
  })

  it('never selects a day before the codes start', () => {
    expect(focusDay({ kind: 'made', id: 'spring' }, 120)).toBe(120)
    expect(focusDay({ kind: 'made', id: 'spring' }, SEASON_DAYS)).toBe(SEASON_DAYS - 1)
    expect(focusDay({ kind: 'real', id: 'live_x' }, 0)).toBe(90)
  })

  it('edits a day, marks the season edited and keeps the before line', () => {
    const i = st().sel
    const before = st().codes
    st().beginEdit()
    st().setDay(i, { R: 30 })
    expect(st().source.edited).toBe(true)
    expect(st().days[i]!.R).toBe(30)
    expect(st().codes[i]!.ffmc).toBeLessThan(before[i]!.ffmc)
    expect(st().ghost).toEqual(before)
    expect(isDayEdited(st(), i)).toBe(true)
    expect(isDayEdited(st(), 0)).toBe(false)
    expect(st().undo).toHaveLength(1)
  })

  it('undo restores the weather and shows the change being undone as the before line', () => {
    const i = st().sel
    const orig = st().days
    st().beginEdit()
    st().setDay(i, { T: 5 })
    const edited = st().codes
    st().undoEdit()
    expect(st().days).toEqual(orig)
    expect(st().ghost).toEqual(edited)
    expect(st().undo).toHaveLength(0)
    st().undoEdit() // nothing left: no change
    expect(st().days).toEqual(orig)
  })

  it(`keeps at most ${UNDO_LIMIT} undo steps`, () => {
    for (let k = 0; k < UNDO_LIMIT + 5; k++) st().beginEdit()
    expect(st().undo).toHaveLength(UNDO_LIMIT)
  })

  it('reset puts back the loaded season and clears undo and the before line', () => {
    const { days, codes } = st()
    st().beginEdit()
    st().setDay(10, { R: 20 })
    st().resetEdits()
    expect(st().days).toEqual(days)
    expect(st().codes).toEqual(codes)
    expect(st().source.edited).toBe(false)
    expect(st().undo).toEqual([])
    expect(st().ghost).toBeNull()
  })

  it('paints with a brush and selects the painted day', () => {
    st().setBrush('hot')
    st().beginEdit()
    st().paint(130)
    expect(st().days[130]).toEqual(BRUSHES.hot())
    expect(st().sel).toBe(130)
    st().setBrush(null)
    st().paint(131) // no brush: no change
    expect(st().days[131]).toEqual(st().orig.days[131])
  })

  it('loading a source clears edits, the brush and playback', () => {
    st().setBrush('soak')
    st().beginEdit()
    st().setPlaying(true)
    st().loadSource({ kind: 'made', id: 'wet' })
    expect(st().brush).toBeNull()
    expect(st().playing).toBe(false)
    expect(st().undo).toEqual([])
    expect(st().ghost).toBeNull()
    expect(st().source.edited).toBe(false)
  })

  it('switching mode drops the brush', () => {
    st().setBrush('calm')
    st().setMode('lab')
    expect(st().brush).toBeNull()
  })

  it('adds a live season to the list and loads it', () => {
    const n = SEASON_DAYS
    st().addLive('live_1_2020', {
      place: 'Kelowna, British Columbia',
      year: 2020,
      lat: 49.9,
      lon: -119.5,
      elev: 344,
      T: Array(n).fill(20),
      H: Array(n).fill(30),
      W: Array(n).fill(10),
      R: Array(n).fill(0),
    })
    expect(st().source).toEqual({ kind: 'real', id: 'live_1_2020', edited: false })
    expect(st().year).toBe(2020)
    expect(st().site).toEqual({ lat: 49.9, lon: -119.5, elev: 344 })
    expect(st().startDay).toBe(3)
    expect(st().sel).toBe(90)
    expect(Object.keys(st().live)).toEqual(['live_1_2020'])
  })
})
