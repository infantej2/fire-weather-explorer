/** The five modes, in header order. */
export const MODES = ['season', 'lab', 'explore', 'map', 'danger'] as const
export type Mode = (typeof MODES)[number]

/** Panel tabs, in the order the legacy markup lists them. The try- tabs are new (#44). */
export const PANEL_TABS = [
  'source',
  'weather',
  'codes',
  'try-season',
  'fire',
  'fuels',
  'try-lab',
  'explore',
  'mapctl',
  'about-season',
  'about-lab',
  'about-explore',
  'about-map',
  'dangerctl',
  'about-danger',
] as const
export type PanelTab = (typeof PANEL_TABS)[number]

/** Which mode shows each panel tab. */
export const TAB_MODE: Record<PanelTab, Mode> = {
  source: 'season',
  weather: 'season',
  codes: 'season',
  'try-season': 'season',
  fire: 'lab',
  fuels: 'lab',
  'try-lab': 'lab',
  explore: 'explore',
  mapctl: 'map',
  'about-season': 'season',
  'about-lab': 'lab',
  'about-explore': 'explore',
  'about-map': 'map',
  dangerctl: 'danger',
  'about-danger': 'danger',
}

export const tabsFor = (m: Mode): PanelTab[] => PANEL_TABS.filter((t) => TAB_MODE[t] === m)

/** The tab each mode opens on first. */
export const FIRST_TAB: Record<Mode, PanelTab> = {
  season: 'source',
  lab: 'fire',
  explore: 'explore',
  map: 'mapctl',
  danger: 'dangerctl',
}

/** Modes that use the header's day stepper and FWI pill. */
export const hasDay = (m: Mode): boolean => m === 'season' || m === 'lab'
