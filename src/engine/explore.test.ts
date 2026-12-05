// Issue #9: each experiment's curve matches legacy at 10 sampled points.
// The fixture comes from the legacy `explore` module via `npm run reference:explore`.
import { describe, expect, it } from 'vitest'
import fixture from './__fixtures__/explore.json'
import {
  EXPLORE_DEFAULTS,
  TOPICS,
  sampleXs,
  topicById,
  type ExploreInputs,
  type LineTopic,
  type TopicId,
} from './explore.ts'

interface LineCase {
  id: TopicId
  kind: 'line'
  x: string
  ys: [number, number]
  vlines: number[]
  lines: { w: number; c: string; values: [number, number][] }[]
}
interface HeatCase {
  id: TopicId
  kind: 'heat'
  x: string
  y: string
  points: [number, number, number][]
}
const cases = fixture.cases as unknown as {
  input: ExploreInputs
  topics: (LineCase | HeatCase)[]
}[]

// legacy and the engine run the same cffdrs_ts code; allow only last-bit noise between Node builds
const close = (got: number, want: number) =>
  expect(Math.abs(got - want)).toBeLessThanOrEqual(1e-9 * Math.max(1, Math.abs(want)))

describe('What drives what curves match legacy', () => {
  it('has the legacy defaults and all six experiments', () => {
    expect(cases[0]!.input).toEqual(EXPLORE_DEFAULTS)
    expect(TOPICS.map((t) => t.id)).toEqual(cases[0]!.topics.map((t) => t.id))
  })

  for (const [ci, c] of cases.entries()) {
    for (const want of c.topics) {
      it(`input set ${ci + 1} · ${want.id}: 10 sampled points per curve`, () => {
        const t = topicById(want.id)
        expect(t.kind).toBe(want.kind)
        expect(t.x).toBe(want.x)
        if (want.kind === 'heat') {
          if (t.kind !== 'heat') throw new Error('kind')
          expect(t.y).toBe(want.y)
          expect(want.points).toHaveLength(20)
          for (const [a, b, v] of want.points) close(t.f(a, b), v)
          return
        }
        const lt = t as LineTopic
        expect(lt.ys(c.input)).toEqual(want.ys)
        expect((lt.vlines ?? []).map((v) => v[0])).toEqual(want.vlines)
        const lines = lt.lines(c.input)
        expect(lines.map((l) => [l.w, l.c])).toEqual(want.lines.map((l) => [l.w, l.c]))
        lines.forEach((l, i) => {
          const pts = want.lines[i]!.values
          expect(pts).toHaveLength(10)
          for (const [x, v] of pts) close(l.v(x), v)
        })
      })
    }
  }

  it('samples 61 points across x, 161 for rain', () => {
    const wind = sampleXs(topicById('wind') as LineTopic)
    expect(wind).toHaveLength(61)
    expect([wind[0], wind[60]]).toEqual([0, 60])
    expect(sampleXs(topicById('rain') as LineTopic)).toHaveLength(161)
  })
})
