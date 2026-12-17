// The one shared app store.
import { create } from 'zustand'
import { SEASON_DAYS } from '../engine/index.ts'
import { FIRST_TAB, MODES, TAB_MODE, type Mode, type PanelTab } from './modes.ts'
import { createLabSlice, type LabSlice } from './lab.ts'
import { createExploreSlice, type ExploreSlice } from './explore.ts'
import { createMapSlice, type MapSlice } from './map.ts'
import { createSeasonSlice, type SeasonSlice } from './season.ts'
import { createTrySlice, type TrySlice } from './try.ts'
import { load, loadFlags, loadLang, save, saveLang } from './storage.ts'
import { hasSetup, pickLang, readHash, writeHash, type Lang } from './url.ts'

export type Metric = 'fwi' | 'ffmc' | 'dmc' | 'dc' | 'isi' | 'bui'

/** The small message about a shared link, shown over the page. */
export type Notice =
  | { kind: 'copied' }
  | { kind: 'copyByHand'; url: string }
  | { kind: 'loading'; place: string; year: number }
  | { kind: 'failed' }

/** The open 10-minute lesson (#50) and what to put back when it ends. */
export interface LessonState {
  step: number
  back: Pick<AppState, 'mode' | 'metric' | 'tryAt'>
}

export interface AppState extends SeasonSlice, LabSlice, MapSlice, ExploreSlice, TrySlice {
  mode: Mode
  lang: Lang
  /** Selected season day, 0 = April 1 */
  sel: number
  playing: boolean
  metric: Metric
  /** Last open panel tab per mode */
  tab: Record<Mode, PanelTab>
  /** Panel closed, per mode (saved as fwp-panel) */
  panelShut: Partial<Record<Mode, boolean>>
  dockOpen: boolean
  /** The How to use guide is showing */
  guideOpen: boolean
  notice: Notice | null
  lesson: LessonState | null
  /** The lesson step to open next, kept while the page is open */
  lessonAt: number

  setMode: (m: Mode) => void
  setLang: (l: Lang) => void
  select: (i: number) => void
  step: (d: number) => void
  setPlaying: (p: boolean) => void
  setMetric: (m: Metric) => void
  openTab: (t: PanelTab) => void
  setPanel: (open: boolean) => void
  setDock: (open: boolean) => void
  setGuide: (open: boolean) => void
  setNotice: (n: Notice | null) => void
  startLesson: () => void
  closeLesson: () => void
}

/** Marks a mode's guide as seen (fwp-guides) and says whether this was the first visit. */
function firstVisit(m: Mode): boolean {
  const seen = loadFlags('fwp-guides')
  if (seen[m]) return false
  save('fwp-guides', { ...seen, [m]: true })
  return true
}

const clampDay = (i: number) => Math.max(0, Math.min(SEASON_DAYS - 1, i))

function initial(): Pick<AppState, 'mode' | 'lang' | 'panelShut' | 'dockOpen' | 'guideOpen'> {
  const h = typeof location === 'undefined' ? {} : readHash(location.hash)
  const browser =
    typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language])
  const mode = h.mode ?? 'season'
  return {
    mode,
    // the guide opens by itself the first time each mode is visited
    guideOpen: firstVisit(mode),
    lang: pickLang(h.lang, loadLang(), browser),
    panelShut: loadFlags('fwp-panel'),
    // the legacy app saved `true` for a closed dock
    dockOpen: load('fwp-dock') !== true,
  }
}

/** Ends an open lesson. Its pane then gives the season and lab back, as a Try it exercise does. */
function endLesson({ lesson }: AppState) {
  if (!lesson) return {}
  const { metric, tryAt } = lesson.back
  return { lesson: null, metric, tryAt }
}

export const useAppStore = create<AppState>()((set, get, api) => ({
  ...initial(),
  // the season slice also sets `sel` (the loaded season's focus day) and `playing`
  ...createSeasonSlice(set, get, api),
  ...createLabSlice(set, get, api),
  ...createMapSlice(set, get, api),
  ...createExploreSlice(set, get, api),
  ...createTrySlice(set, get, api),
  metric: 'fwi',
  notice: null,
  lesson: null,
  lessonAt: 0,
  tab: { ...FIRST_TAB },

  setMode: (mode) => {
    if (mode === get().mode) return
    // leaving the map modes stops the map's playback (legacy fmap.stop)
    const mapPlaying = mode === 'map' || mode === 'danger' ? get().mapPlaying : false
    set({
      ...endLesson(get()),
      mode,
      playing: false,
      mapPlaying,
      brush: null,
      guideOpen: firstVisit(mode),
    })
  },
  setGuide: (guideOpen) => set({ guideOpen }),
  setNotice: (notice) => set({ notice }),
  startLesson: () => {
    const { mode, metric, tryAt, lessonAt } = get()
    set({
      lesson: { step: lessonAt, back: { mode, metric, tryAt } },
      guideOpen: false,
      brush: null,
      playing: false,
    })
  },
  closeLesson: () => {
    const s = get()
    if (s.lesson) set({ ...endLesson(s), mode: s.lesson.back.mode, playing: false })
  },
  setLang: (lang) => {
    saveLang(lang)
    set({ lang })
  },
  select: (i) => set({ sel: clampDay(i) }),
  step: (d) => set({ sel: clampDay(get().sel + d) }),
  setPlaying: (playing) => set({ playing }),
  setMetric: (metric) => set({ metric }),
  openTab: (t) => {
    const m = TAB_MODE[t]
    set({ ...endLesson(get()), tab: { ...get().tab, [m]: t } })
    if (get().panelShut[get().mode]) get().setPanel(true)
  },
  setPanel: (open) => {
    const panelShut = { ...get().panelShut, [get().mode]: !open }
    save('fwp-panel', panelShut)
    set({ panelShut })
  },
  setDock: (open) => {
    save('fwp-dock', !open)
    set({ dockOpen: open })
  },
}))

/** Opens a shared link (#56). The code that reads it loads on demand. */
async function openLink(hash: string): Promise<void> {
  const { setNotice } = useAppStore.getState()
  try {
    const { openShared } = await import('./share.ts')
    const result = await openShared(hash, (place, year) =>
      setNotice({ kind: 'loading', place, year }),
    )
    setNotice(result === 'failed' ? { kind: 'failed' } : null)
  } catch {
    setNotice({ kind: 'failed' })
  }
}

/** Keeps the URL hash, page language and title in step with the store. */
export function syncDocument(title: (l: Lang) => string): () => void {
  const apply = (s: AppState) => {
    const hash = writeHash(s.mode, s.lang)
    if (location.hash !== hash) history.replaceState(null, '', hash)
    document.documentElement.lang = s.lang
    document.title = title(s.lang)
  }
  const first = location.hash
  apply(useAppStore.getState())
  if (hasSetup(first)) void openLink(first)
  const unsub = useAppStore.subscribe(apply)
  const onHash = () => {
    if (hasSetup(location.hash)) {
      const link = location.hash
      // back to the page's own address, so the setup isn't read twice
      apply(useAppStore.getState())
      return void openLink(link)
    }
    const h = readHash(location.hash)
    const s = useAppStore.getState()
    if (h.mode && h.mode !== s.mode) s.setMode(h.mode)
    if (h.lang && h.lang !== s.lang) s.setLang(h.lang)
  }
  window.addEventListener('hashchange', onHash)
  return () => {
    unsub()
    window.removeEventListener('hashchange', onHash)
  }
}

export { MODES }
