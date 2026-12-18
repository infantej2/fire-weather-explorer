// English strings for Fire map, loaded with the map (not in the first load).
// French (map.fr.ts) must have exactly the same keys. Copied from legacy/index.html.

export const mapEn = {
  canvasLabel:
    'Pixel map of Canada. Fires of 200 ha or more appear on their reported start date and leave a burned scar. Click a fire for details.',
  /** Keyboard help for the focused map (not in legacy) */
  canvasKeys: 'Arrow keys move the map; + and - zoom; 0 shows all of Canada.',
  hudSub: '2026 · satellite heat detections, 1 km blocks',
  unpackFail: "This browser can't unpack the fire data. Try an up-to-date browser.",
  /** "Jul 12, 2026" */
  date: (day: string) => `${day}, 2026`,
  stats: {
    seen: { full: 'Area seen burning so far, km²', short: 'km² so far' },
    today: { full: 'Newly seen today, km²', short: 'New today' },
    burning: { full: 'Fire areas with heat today', short: 'Burning' },
    highMap: { full: 'Map rated High or above', short: 'High+ map' },
    newArea: { full: 'New fire area today, km²', short: 'New km²' },
    newHigh: { full: '…of it where rated High+', short: 'in High+' },
    barTitle: "Today's map by danger class, Low to Extreme",
    /** Share of the map, rounded percent */
    percent: (v: number) => `${Math.round(v * 100)}%`,
    noMap: 'no map',
  },
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit Canada',
  previous: 'Previous day',
  next: 'Next day',
  play: 'Run',
  pause: 'Pause',
  speedLabel: 'Time-lapse speed, click to change',
  speed: (n: number) => `${n}${n === 1 ? ' day/s' : ' days/s'}`,
  legend: {
    new: 'newly seen',
    burn: 'still burning',
    scar: 'burned out',
    lightning: 'lightning start',
  },
  hint: 'scroll or pinch to zoom · drag to move · click a fire',
  timelineLabel:
    'New large fires per day (bars) and their total size so far (line). Click or drag to move through the season.',
  scale: (km: number, block: number) => `${km} km · block ${block} km`,
  lightning: '⚡ lightning start',
  num: (v: number) => Math.round(v).toLocaleString('en-CA'),
  coord: (v: number) => v.toFixed(2),
  close: 'Close',
  provinces: {
    AB: 'Alberta',
    BC: 'British Columbia',
    MB: 'Manitoba',
    NB: 'New Brunswick',
    NL: 'Newfoundland and Labrador',
    NS: 'Nova Scotia',
    NT: 'Northwest Territories',
    NU: 'Nunavut',
    ON: 'Ontario',
    PE: 'Prince Edward Island',
    QC: 'Quebec',
    SK: 'Saskatchewan',
    YT: 'Yukon',
    PC: 'Parks Canada',
  } as Record<string, string>,
  causes: { N: 'lightning', H: 'people', U: 'undetermined' } as Record<string, string>,
  tip: {
    seen: (km: string) => `${km} km² seen so far`,
    heatOn: (km: string, day: string) => `${km} km² with heat on ${day}`,
    noHeat: (day: string) => `no heat detected on ${day}`,
    firstSeen: (day: string) => `first seen ${day}`,
    reported: (ha: string) => ` · reported ${ha} ha`,
    newly: (km: string) => `${km} km² newly seen`,
    soFar: (km: string, n: string) => `${km} km² so far · ${n} areas with heat`,
  },
  fireCard: {
    label: 'Reported fire',
    reported: (day: string) => `reported ${day}`,
    noDate: 'start date not reported',
    cause: (c: string) => ` · cause: ${c}`,
    noCause: 'not given',
    where: (lat: string, lon: string) => `${lat}° N, ${lon}° W (approximate)`,
    toSeason: "Open this fire's weather in Season →",
  },
  areaCard: {
    label: 'Fire area seen by satellite',
    soFar: (km: string) => `${km} km² so far`,
    season: (km: string, first: string) =>
      `${km} km² by the end of the season. Heat first seen ${first}`,
    last: (day: string) => `, last seen ${day}`,
    heatOn: (km: string, day: string) => `${km} km² still showing heat on ${day}.`,
    noHeatAfter: (day: string) => `No heat detected here after ${day}.`,
    pulse: ' The pulse starts where heat was first seen.',
    matches: (ha: string, prov: string, cause: string) =>
      `Matches a reported fire nearby: ${ha} ha, ${prov}, cause: ${cause}.`,
    zoom: '⊕ Zoom in here',
  },
  danger: {
    hudSub: '2026 · fire weather index, 15 km cells',
    hudSubMissing: '2026 · no FWI map was published for this day',
    spot: '◎ Spotlight fires',
    spotTitle: 'Fade the danger colours and make every hotspot bigger',
    legend: { fresh: 'new fire', burn: 'burning' },
    /** Share for the panel, the table and the timeline tip: under 0.5 % shows as "<1%" */
    pct: (x: number) => (x > 0 && x < 0.005 ? '<1' : Math.round(x * 100)) + '%',
    /** Bar segment title: class and rounded percent */
    segTitle: (name: string, x: number) => `${name}: ${Math.round(x * 100)}%`,
    noRating: 'No rating',
    tip: {
      fwi: (v: number, cls: string) => `FWI ${v} · ${cls}`,
      on: (day: string) => `on ${day}`,
      highMap: (pct: string) => `${pct} of the map rated High or above`,
      noMap: 'no FWI map published',
      fresh: (km: string) => `${km} km² of new fire area`,
      inHigh: (pct: string) => `· ${pct} in High+`,
    },
    panel: {
      heading: 'Was the danger high where fires burned?',
      intro:
        'The colours are the daily <span class="term" data-term="fwi">Fire Weather Index</span> map that CWFIS published for each day of 2026. The blocks on top are the same satellite <span class="term" data-term="hotspot">hotspots</span> as Fire map: white where heat was seen for the first time that day, dark where a fire still showed heat.',
      area: 'Map area, average day so far',
      fire: 'New fire area so far, by its rating that day',
      loading: 'Loading the maps…',
      /** Markup: the summary under the bars */
      sum: (day: string, ah: string, fh: string) =>
        `From Apr 1 to ${day}, places rated <b>High or above</b> covered <b>${ah}</b> of the map on an average day. <b>${fh}</b> of the new fire area seen in that time was in places rated High or above on the day it was first seen.`,
      noFire: 'No new fire area seen yet this season.',
      cols: ['Class', 'Map, avg day', 'New fire area'],
      count:
        'Both bars count up to the selected day. Press Run under the map to watch them fill in.',
      classes: 'Danger classes',
      key: [
        ['Low', 'FWI under 5'],
        ['Moderate', '5 to 10'],
        ['High', '10 to 20'],
        ['Very high', '20 to 30'],
        ['Extreme', '30 and up'],
      ] as [string, string][],
      classesHelp:
        'These are the same classes as the rest of this page. A higher FWI means a fire that starts would be more intense. It does not say where fires will start: that takes a spark, from lightning or from people. So a high rating with no fire, or a fire on a moderate day, is normal.',
      show: 'Show',
      opt: {
        fires: 'Fires on top of the map',
        spot: 'Spotlight fires: fade the colours, enlarge hotspots',
        pulse: 'Pulse when a fire grows',
      },
      showHelp: 'Hover over the map to read the FWI under the pointer. Scroll or pinch to zoom.',
    },
  },
  panel: {
    playback: 'Time-lapse',
    playbackHelp:
      'Speed is next to Run under the map. Pulses and lightning always run at the same pace, so they stay easy to follow at any speed.',
    opt: {
      pulse: 'Pulse when a fire grows',
      bob: 'Burning blocks jostle',
      flames: 'Flames, embers and smoke',
    },
    biggest: 'Biggest reported fires of 2026',
    pick: 'Pick one to zoom to it.',
    totals: (n: string, ha: string) => `${n} reported fires of 200 ha or more, ${ha} ha in all.`,
    noDate: 'start date not reported',
    noCause: 'cause not given',
  },
}
