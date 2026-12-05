// What drives what state: the experiment shown, its inputs and the sweep.
// Ported from the legacy `explore` module's state (legacy/index.html, EN copy lines 5038, 5099).
import type { StateCreator } from 'zustand'
import { EXPLORE_DEFAULTS, type ExploreInputs, type TopicId } from '../engine/index.ts'

export interface ExploreSlice {
  exTopic: TopicId
  /** The inputs; kept while the user visits other modes, as in legacy */
  exInputs: ExploreInputs
  /** The x input is sweeping from low to high */
  exSweeping: boolean
  /** Counts topic picks: each pick redraws the chart from scratch and replays its draw-in */
  exPicks: number
  /** Pick a question (legacy pickTopic): stops a sweep */
  pickExTopic: (id: TopicId) => void
  /** Set inputs; `stop` stops a sweep first (a slider, the chart or Season values) */
  setExInputs: (p: Partial<ExploreInputs>, stop?: boolean) => void
  setExSweeping: (on: boolean) => void
}

export const createExploreSlice: StateCreator<ExploreSlice, [], [], ExploreSlice> = (set, get) => ({
  exTopic: 'wind',
  exInputs: { ...EXPLORE_DEFAULTS },
  exSweeping: false,
  exPicks: 0,
  pickExTopic: (exTopic) => set({ exTopic, exSweeping: false, exPicks: get().exPicks + 1 }),
  setExInputs: (p, stop = true) =>
    set({ exInputs: { ...get().exInputs, ...p }, ...(stop ? { exSweeping: false } : {}) }),
  setExSweeping: (exSweeping) => set({ exSweeping }),
})
