// English interface strings. French (fr.ts) must have exactly the same keys.
// Text is copied from legacy/index.html so v0.2 reads the same.

export const en = {
  title: 'Fire Weather Explorer',
  brand: { lead: 'Fire Weather ', accent: 'Explorer' },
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
    play: 'Run days',
    playLabel: 'Run through the season, one day after another',
    stop: 'Pause',
    /** "day 31 of 183" */
    of: (n: number, total: number) => `day ${n} of ${total}`,
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    /** "May 31" */
    date: (month: string, day: number) => `${month} ${day}`,
  },
  fwiShort: 'FWI',
  codesNotStarted: 'Codes not started',
  lang: { other: 'fr', button: 'FR', title: 'Afficher la page en français', label: 'FR, Français' },
  share: { button: 'Share', title: 'Copy a link to what is on screen' },
  help: {
    lesson: 'Take the 10-minute lesson',
    links: {
      lead: 'Open source',
      code: 'Source code',
      report: 'Report a problem',
      sources: 'Sources and credits',
    },
    button: 'How to use',
    label: 'How to use',
  },
  stage: {
    views: { label: 'What the scene shows', floor: 'Forest floor', compare: 'Old vs new FWI' },
    compareSub: 'the same weather, two versions of the index',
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
    legendOlder: 'older FWI',
    legendNewer: 'FWI2025, 5 pm',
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
      try: 'Try it',
      about: 'Sources',
    },
    hideText: 'Hide controls',
    showText: 'Controls',
    hideTitle: 'Hide the controls and give the picture more room',
    showTitle: 'Show the controls',
    rebuilding:
      'This part of the page is being rebuilt. The original app in legacy/index.html has it.',
  },
  /** Number formats: one decimal (f1), plain number (dn), signed change (sgn) */
  num: {
    f1: (v: number) => (Math.round(v * 10) / 10).toFixed(1),
    dn: (v: number) => String(v),
    sgn: (v: number) => (v >= 0 ? '+' : '−') + (Math.round(Math.abs(v) * 10) / 10).toFixed(1),
  },
  dangerClasses: ['Low', 'Moderate', 'High', 'Very high', 'Extreme'],
  reset: {
    text: '↺ Reset edits',
    title: "Put back the season's original weather",
    labTitle: "Put back this day's wind, FFMC and BUI",
  },
  source: {
    role: {
      season: 'Loaded season',
      lab: 'Weather from',
      explore: 'Season values from',
      map: '',
      danger: '',
    },
    kind: { real: 'REAL', typical: 'TYPICAL', made: 'MADE-UP', live: 'LIVE' },
    chipTitle: {
      real: 'Weather from a real past season (ERA5 reanalysis).',
      typical: "Random weather drawn around this place's climate normals.",
      made: 'Invented weather. Not a real place or year.',
    },
    edited: ' · edited',
    realName: (place: string, year: number) => `${place} ${year}`,
    typicalName: (place: string, seed: number) => `Typical ${place} #${seed}`,
    heading: 'Where the weather comes from',
    nowLabel: 'Now loaded',
    nowReal: (place: string, year: number, note: string) =>
      `Real weather from ${place}, ${year}. ${note}`,
    nowTypical: (station: string, seed: number) =>
      `Random weather shaped by the 1991–2020 climate normals for ${station}. Season #${seed}.`,
    nowMade: 'Invented weather, not tied to any place.',
    nowEdited:
      'You have edited some days, so this is no longer the original season. Load it again to reset.',
    startsOn: (day: string) => `Codes start on ${day}.`,
    noStartDay: 'no day this season',
    live: {
      title: 'Any place, any year',
      help: 'Search for a place and load its weather for any season since 1980, straight from Open-Meteo.',
      placeholder: 'Town or city, e.g. Kelowna',
      queryLabel: 'Place name',
      search: 'Search',
      place: 'Place',
      year: 'Year',
      load: 'Load this season',
      note: 'Loaded live: hourly ERA5 reanalysis at noon local standard time, rain summed over the 24 hours before noon.',
      listNote: 'Loaded from Open-Meteo this visit.',
      tooShort: 'Type at least two letters of a place name.',
      searching: 'Searching…',
      none: (q: string) => `No places found for “${q}”.`,
      pick: 'Pick the right place and a year, then load.',
      loading: (name: string, year: number) => `Loading ${name} ${year}…`,
      loaded: "Loaded. It's also in the list above for this visit.",
      incomplete: "That year isn't complete in the archive yet. Try an earlier year.",
      blocked:
        "This page couldn't reach the live weather service. Check your connection and try again. The built-in seasons below still work.",
    },
    real: {
      title: 'A past fire season',
      help: 'Daily weather for a real place and year. Pick one to load it.',
    },
    typical: {
      title: 'A typical season for a place',
      help: "Random daily weather drawn so that the monthly averages match the place's 1991–2020 climate normals. Each roll gives a different season.",
      place: 'Place',
      option: (place: string, station: string) => `${place} (${station})`,
      load: 'Load a typical season',
      roll: '↻ Roll another',
      note: "Matches the Environment and Climate Change Canada normals for daily high temperature, afternoon humidity, rain totals and rain days. The normals don't include wind, so wind is random between 5 and 20 km/h.",
    },
    made: {
      title: 'An invented season',
      help: 'Invented weather for trying ideas. Not tied to any place.',
    },
  },
  floor: {
    canvasLabel:
      'Pixel scene of the forest floor on the selected day: weather above, three fuel layers below',
    wxLabel: 'Selected day weather',
    wxLabelEdited: 'Selected day weather · edited',
    wx: (T: number, H: number, W: number, R: number) => `${T}°C  ${H}% RH  ${W} km/h  ${R} mm`,
    fireTagSmall: 'Picture shows',
    fireTag: 'If a fire started today',
    litter: 'Litter · ignition',
    duff: 'Duff · lightning',
    deep: 'Deep layer · smoulder',
    none: '–',
  },
  chart: {
    chartLabel: 'Selected code across the season. Click to pick a day; arrow keys move one day.',
    stripLabel:
      'Daily weather across the season: temperature, dryness of the air, wind and rain. Click a day to pick it.',
    notStarted: 'not started',
    fireStarts: 'fire starts',
    /** Room the fire label needs on the right before it flips to the left, px */
    fireLabelRoom: 170,
    rows: { T: 'Temp', H: 'Dry air', W: 'Wind', R: 'Rain' },
    rowsShort: { T: 'Temp', H: 'Dry', W: 'Wind', R: 'Rain' },
    tipEdited: '· edited',
    tipNotStarted: 'codes not started yet',
    tipWx: (T: number, H: number, W: number, R: number) =>
      `${T}°C · ${H}% RH · ${W} km/h · ${R} mm`,
  },
  paint: {
    message: (name: string) => `Brush: ${name}. Click or drag across days on the timeline.`,
    done: 'Done',
    names: { soak: '10 mm rain', drizzle: '2 mm drizzle', hot: 'hot and dry', calm: 'mild day' },
  },
  weather: {
    title: (day: string) => `Weather on ${day}`,
    help: 'Noon readings for the selected day. Pick another day with ◀ ▶ or by clicking the timeline below. Changes flow forward to every later day.',
    T: 'Temperature',
    H: 'Relative humidity',
    W: 'Wind speed',
    R: 'Rain, past 24 h',
    unitT: (v: number) => `${v} °C`,
    unitH: (v: number) => `${v} %`,
    unitW: (v: number) => `${v} km/h`,
    unitR: (v: number) => `${v} mm`,
    storyHeading: 'What this day did',
    brushHeading: 'Change many days at once',
    brushHelp: 'Pick a brush, then click or drag across days on the timeline.',
    brushes: {
      soak: '☂ 10 mm rain',
      drizzle: '∴ 2 mm drizzle',
      hot: '☀ Hot and dry',
      calm: '≈ Mild day',
    },
    undo: '↶ Undo',
    clearGhost: 'Hide before/after',
  },
  story: {
    notStartedLead: "Codes haven't started yet.",
    notStartedOn: (day: string) =>
      `They start on ${day}, the day after the first three days in a row at 12 °C or warmer.`,
    notStartedNever:
      'This season never had three days in a row at 12 °C or warmer, so the codes never start.',
    rainLead: (mm: string) => `${mm} mm of rain.`,
    litterWetter: (d: string) => `The litter got wetter (${d} FFMC). `,
    litterLittle: 'Too little to wet the litter much. ',
    duffTook: (d: string) => `The duff took some in (${d} DMC). `,
    duffBarely: 'The duff barely noticed. ',
    duffIgnores: 'Under 1.5 mm, so the duff ignores it. ',
    deepRecovered: (d: string) => `The deep layer recovered ${d} DC.`,
    deepBarely: 'The deep layer barely changed.',
    deepIgnores: 'Under 2.8 mm, so the deep layer ignores it.',
    lagLitter: 'Litter',
    lagDuff: 'Duff',
    lagDeep: 'Deep',
    lagBarely: 'barely changed',
    lagBack: (n: number) => `back to its pre-rain level after ${n} day${n === 1 ? '' : 's'}`,
    lagNever: "still below its pre-rain level at season's end",
    dryLead: 'Dry day.',
    dry: (a: string, b: string, c: string) =>
      ` Litter ${a} FFMC, duff ${b} DMC, deep layer ${c} DC.`,
    startToday: 'The codes start today from the standard spring values: FFMC 85, DMC 6, DC 15.',
    classMoved: (a: string, b: string) => `FWI class moved from ${a} to ${b}.`,
    ghostMoved: (a: string, b: string) =>
      `Your last change moved this day's FWI from ${a} to ${b}.`,
  },
  codes: {
    spark: 'Would a spark catch?',
    burn: 'If a fire is already burning',
    all: 'Overall',
    help: "Quotes are from NRCan's description of the Canadian Fire Weather Index System. Meters are scaled to this page, not to official classes. FWI colours use the general danger classes; regions set their own.",
    info: {
      ffmc: [
        'FFMC',
        'Fine Fuel Moisture Code',
        'An indicator of the potential for a fire to ignite from a spark or an ember.',
      ],
      dmc: [
        'DMC',
        'Duff Moisture Code',
        'Primary use is in assessing the potential for lightning-caused ignition.',
      ],
      isi: ['ISI', 'Initial Spread Index', 'A numeric rating of the expected rate of fire spread.'],
      bui: [
        'BUI',
        'Buildup Index',
        'A numeric rating of the total amount of fuel available for combustion.',
      ],
      dc: [
        'DC',
        'Drought Code',
        'Potential smoldering in deep organic layers and larger logs on the surface.',
      ],
      fwi: ['FWI', 'Fire Weather Index', 'A numeric rating of fire intensity.'],
    },
    vsDayBefore: (d: string) => `${d} vs day before`,
    was: (v: string) => `was ${v} before your change`,
    quote: (q: string) => `"${q}"`,
    noneOn: (day: string) => `No codes on ${day}. `,
    startOn: (day: string) => `They start on ${day}.`,
    never: 'They never start this season.',
  },
  lab: {
    canvasLabel:
      'Voxel hillside showing the burned area and flame front after the chosen time. Drag to turn.',
    /** Keyboard help for the focused hillside (not in legacy) */
    canvasKeys: 'Arrow keys turn and tilt it; + and - zoom.',
    clockSmall: 'Time since ignition',
    tagSmall: 'Picture shows',
    tagDay: "One new fire, this day's weather",
    tagEdited: 'One new fire, your edited weather',
    scaleSmall: 'Plot size · drag to turn',
    out: { ros: 'Head spread', hfi: 'Intensity', ft: 'Fire type', size: 'Size now' },
    noGl: 'The 3D view needs WebGL, which this browser has turned off. The numbers still work.',
    noLib:
      "The 3D view couldn't load its graphics library from the internet. The numbers still work.",
    grow: '▶ Watch it grow',
    pause: '❚❚ Pause',
    fuels: {
      C1: 'C-1 Spruce–lichen woodland',
      C2: 'C-2 Boreal spruce',
      C3: 'C-3 Mature jack or lodgepole pine',
      C4: 'C-4 Immature jack or lodgepole pine',
      C5: 'C-5 Red and white pine',
      C6: 'C-6 Conifer plantation',
      C7: 'C-7 Ponderosa pine–Douglas-fir',
      D1: 'D-1 Leafless aspen',
      M1: 'M-1 Boreal mixedwood, leafless',
      M2: 'M-2 Boreal mixedwood, green',
      O1a: 'O-1a Matted grass',
      O1b: 'O-1b Standing grass',
      S1: 'S-1 Jack or lodgepole pine slash',
      S2: 'S-2 White spruce–balsam slash',
      S3: 'S-3 Coastal cedar–hemlock–Douglas-fir slash',
    },
    fireTypes: { S: 'Surface', I: 'Intermittent crown', C: 'Crown fire' },
    /** Head spread rate, m/min */
    ros: (v: number) => `${v.toFixed(1)} m/min`,
    /** Head fire intensity, kW/m */
    hfi: (v: number) => `${Math.round(v).toLocaleString('en-CA')} kW/m`,
    /** Fire type, with the crown fraction burned for crown fires */
    ft: (name: string, cfb: number | null) =>
      cfb === null ? name : `${name} ${Math.round(cfb * 100)}%`,
    dist: (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`),
    size: (length: string, width: string) => `${length} × ${width}`,
    clock: (et: number, ha: number) => `${et} min · ${ha.toFixed(1)} ha`,
    scale: (d: string) => `${d} across`,
    minutes: (et: number) => `${et} min`,
    percent: (v: number) => `${v} %`,
    windSpeed: (v: number) => `${Math.round(v)} km/h`,
    windDir: (wd: number) => {
      const a = Math.abs(wd)
      return a === 0
        ? 'uphill'
        : a === 180
          ? 'downhill'
          : a === 90
            ? 'across the slope'
            : `${a}° off uphill`
    },
    srcCustom: 'custom',
    srcFrom: (day: string) => `from ${day}`,
    setup: {
      where: 'Where the fire is',
      fuel: 'Fuel type',
      pc: 'Conifer share',
      cur: 'Grass curing',
      ps: 'Slope',
      weather: 'Weather at the fire',
      weatherHelp: 'These start from the selected day. Move a slider to try your own value.',
      ws: 'Wind speed',
      wd: 'Wind blows',
      ffmc: 'FFMC (fine fuel dryness)',
      bui: 'BUI (fuel available)',
      useDay: "↺ Use the selected day's values",
      time: 'Time',
      et: 'Time since ignition',
      help: "FBP assumes the same fuel, slope and weather all around one fire lit at one point, and grows it as an ellipse. Real fires meet changing fuels, terrain and weather. Tracking that needs a fire growth model, which this page does not attempt. Foliar moisture uses the loaded season's place and the day you pick.",
    },
    compare: {
      heading: 'Every fuel on the selected day',
      help: "Head fire spread on flat ground with the fire setup's wind. Click a fuel to load it into the 3D lab.",
      key: { S: 'Surface', I: 'Intermittent crown', C: 'Continuous crown' },
    },
  },
}

/** The shape every language must match: same keys, same function signatures. */
export type Strings = typeof en extends infer T ? Widen<T> : never
export type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly string[]
      ? readonly string[]
      : T extends (...args: infer A) => infer R
        ? (...args: A) => R
        : { [K in keyof T]: Widen<T[K]> }
