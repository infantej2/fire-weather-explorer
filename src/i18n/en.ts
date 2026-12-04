// English interface strings. French (fr.ts) must have exactly the same keys.
// Text is copied from legacy/index.html so v0.2 reads the same.

export const en = {
  title: 'Fire Weather Playground',
  brand: { lead: 'Fire Weather ', accent: 'Playground' },
  modes: {
    label: 'Simulation',
    season: { long: 'Season', short: 'Season', title: 'Season: many days, time-lapse' },
    lab: { long: 'Fire lab', short: 'Fire lab', title: 'Fire lab: one fire, one day' },
    explore: {
      long: 'What drives what',
      short: 'Drivers',
      title: 'What drives what: one equation at a time',
    },
    map: { long: 'Fire map', short: 'Map', title: 'Fire map: all of Canada, 2026' },
    danger: {
      long: 'Danger vs fires',
      short: 'Danger',
      title: "Danger vs fires: the daily fire weather map with 2026's fires on top",
    },
  },
  day: {
    selected: 'Selected day',
    weatherFrom: 'Weather from',
    previous: 'Previous day',
    next: 'Next day',
    play: 'Play days',
    playLabel: 'Play the season one day after another',
    stop: 'Pause',
    /** "day 31 of 183" */
    of: (n: number, total: number) => `day ${n} of ${total}`,
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    /** "May 31" */
    date: (month: string, day: number) => `${month} ${day}`,
  },
  fwiShort: 'FWI',
  codesNotStarted: 'Codes not started',
  lang: { other: 'fr', button: 'FR', title: 'Afficher la page en français', label: 'Français' },
  help: { button: 'How to use', label: 'How to use' },
  stage: {
    label: 'Scene',
    season: {
      title: 'Forest floor',
      sub: 'one day at a time · three fuel layers, and how hard a fire started that day would burn',
    },
    lab: {
      title: 'Fire lab',
      sub: "a new fire lit on this day's weather · one fuel, one even slope (FBP System)",
    },
    explore: { title: 'What drives what', sub: '' },
    map: { title: 'Fire map', sub: '2026 season · satellite heat detections in 1 km blocks' },
    danger: {
      title: 'Danger vs fires',
      sub: '2026 season · daily fire weather index map, with the fires seen that day',
    },
  },
  dock: {
    label: 'Season timeline',
    heading: 'Season timeline · Apr 1 to Sep 30',
    chartShows: 'Chart shows',
    metrics: { fwi: 'FWI', ffmc: 'FFMC', dmc: 'DMC', dc: 'DC', isi: 'ISI', bui: 'BUI' },
    legendSeason: 'season',
    legendGhost: 'before your last change',
    toggle: 'Timeline',
    hide: 'Hide the timeline',
    show: 'Show the timeline',
  },
  panel: {
    label: 'Controls',
    tabs: {
      source: 'Pick season',
      weather: 'Edit day',
      codes: 'Codes',
      fire: 'Fire setup',
      fuels: 'Compare fuels',
      explore: 'Experiments',
      mapctl: 'Map',
      dangerctl: 'Danger vs fires',
      about: 'Sources',
    },
    hideText: 'Hide controls',
    showText: 'Controls',
    hideTitle: 'Hide the controls and give the picture more room',
    showTitle: 'Show the controls',
    rebuilding:
      'This part of the page is being rebuilt. The original app in legacy/index.html has it.',
  },
}

/** The shape every language must match: same keys, same function signatures. */
export type Strings = typeof en extends infer T ? Widen<T> : never
type Widen<T> = T extends string
  ? string
  : T extends readonly string[]
    ? readonly string[]
    : T extends (...args: infer A) => infer R
      ? (...args: A) => R
      : { [K in keyof T]: Widen<T[K]> }
