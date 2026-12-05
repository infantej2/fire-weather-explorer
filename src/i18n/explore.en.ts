// English strings for What drives what, loaded with the mode (not in the first load).
// Sliced from legacy/index.html by a script, not retyped: keep them byte-for-byte (non-breaking spaces).
import type {
  DAMP,
  BuiFacts,
  DryFacts,
  FuelFacts,
  FuelType,
  FwiFacts,
  RainFacts,
  WindFacts,
} from '../engine/explore.ts'

const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1)
const x2 = (v: number): string => '×' + (Math.round(v * 100) / 100).toFixed(2)

export const exploreEn = {
  f1,
  spec: {
    ws: { label: 'Wind speed', fmt: (v: number): string => v + ' km/h' },
    ffmc: { label: 'FFMC', fmt: (v: number): string => f1(v) },
    dmc: { label: 'DMC', fmt: (v: number): string => String(Math.round(v)) },
    dc: { label: 'DC', fmt: (v: number): string => String(Math.round(v)) },
    isi: { label: 'ISI', fmt: (v: number): string => f1(v) },
    bui: { label: 'BUI', fmt: (v: number): string => String(Math.round(v)) },
    rain: { label: 'Rain in one day', fmt: (v: number): string => f1(v) + ' mm' },
  },
  topics: {
    wind: {
      q: 'How much does wind push ISI?',
      s: 'ISI from wind, at a few FFMC values',
      hint: 'Each grey line is one FFMC value. The orange line is yours.',
      ylab: 'ISI',
      readSub: '',
      keyLab: '',
      read: (n: WindFacts): [string, string | number] => ['ISI', f1(n.isi)],
      ins: (n: WindFacts): string[] => {
        const w = n.w
        return [
          'At FFMC ' +
            f1(n.ffmc) +
            ', raising wind from ' +
            w +
            ' to ' +
            (w + 10) +
            ' km/h multiplies ISI by ' +
            x2(n.mult) +
            '. In this equation every extra 10 km/h gives that same multiplier, so the curve keeps steepening.',
          "Wind is used in two places: ISI right away, and tomorrow's FFMC drying. DMC, DC and BUI never use it.",
        ]
      },
    },
    dry: {
      q: 'How much does litter dryness push ISI?',
      s: 'ISI from FFMC, at a few wind speeds',
      hint: 'Each grey line is one wind speed. The orange line is yours.',
      ylab: 'ISI',
      readSub: '',
      keyLab: '',
      read: (n: DryFacts): [string, string | number] => ['ISI', f1(n.isi)],
      ins: (n: DryFacts): string[] => {
        const f = n.f,
          m = n.m
        return [
          'FFMC ' +
            f1(n.ffmc) +
            ' stands for about ' +
            Math.round(m) +
            '% moisture in the fine litter (water weight over dry weight).',
          'At ' +
            n.ws +
            ' km/h, going from FFMC 80 to 85 multiplies ISI by ' +
            x2(n.m80) +
            '; from 90 to 95 it is ' +
            x2(n.m90) +
            '.' +
            (Math.abs(f - 80) > 0.1 && Math.abs(f - 90) > 0.1
              ? ' From ' + f1(f) + ' to ' + f1(f + 5) + ': ' + x2(n.mf) + '.'
              : ''),
        ]
      },
    },
    rain: {
      q: 'How much rain does each layer need?',
      s: "next day's code, compared with the same day without rain",
      hint: (DAMP: DAMPType): string =>
        'Lines show how much lower each code ends up the next day than if that day had been dry. The day is cool and damp: ' +
        DAMP.T +
        '°C, ' +
        DAMP.H +
        '% RH, ' +
        DAMP.W +
        ' km/h, in June.',
      ylab: '% lower than a dry day',
      readSub: 'FFMC / DMC / DC',
      keyLab: '',
      read: (n: RainFacts): [string, string | number] => [
        'drop',
        Math.round(n.ffmc) + ' / ' + Math.round(n.dmc) + ' / ' + Math.round(n.dc) + '%',
      ],
      ins: (n: RainFacts): string[] => [
        'After ' +
          f1(n.rain) +
          " mm, tomorrow's FFMC is " +
          Math.round(n.ffmc) +
          '% lower than with no rain, DMC ' +
          Math.round(n.dmc) +
          '% lower and DC ' +
          Math.round(n.dc) +
          '% lower.',
        'The equations only count rain above 0.5 mm for FFMC, 1.5 mm for DMC and 2.8 mm for DC. That is the step at the start of each line.',
      ],
    },
    bui: {
      q: 'How do DMC and DC make BUI?',
      s: 'BUI for every mix of DMC and DC',
      hint: 'Each square is one DMC and DC pair. Click the map to move the marker.',
      ylab: '',
      readSub: '',
      keyLab: 'BUI',
      read: (n: BuiFacts): [string, string | number] => ['BUI', Math.round(n.bui)],
      ins: (n: BuiFacts): string[] => {
        const d = n.d,
          c = n.c
        return [
          'Doubling DMC (' +
            Math.round(d) +
            ' → ' +
            Math.round(2 * d) +
            ') makes BUI ' +
            x2(n.md) +
            '. Doubling DC (' +
            Math.round(c) +
            ' → ' +
            Math.round(2 * c) +
            ') makes it ' +
            x2(n.mc) +
            '.',
          'NRCan describes BUI as a rating of the total fuel available to burn, combining DMC and DC.',
        ]
      },
    },
    fwi: {
      q: 'How do ISI and BUI make FWI?',
      s: 'FWI for every mix of ISI and BUI, coloured by danger class',
      hint: 'Each square is one ISI and BUI pair, coloured by the general FWI danger classes.',
      ylab: '',
      readSub: '',
      keyLab: 'FWI',
      read: (n: FwiFacts, classes: readonly string[]): [string, string | number] => {
        const v = n.fwi
        return ['FWI', f1(v) + ' ' + classes[n.cls]]
      },
      ins: (n: FwiFacts, _classes: readonly string[]): string[] => {
        return [
          'From here, +20% ISI makes FWI ' + x2(n.mi) + ' and +20% BUI makes it ' + x2(n.mb) + '.',
          'ISI is how fast a fire would spread and BUI how much fuel it could burn. FWI combines them into one intensity rating.',
        ]
      },
    },
    fuel: {
      q: 'Does wind matter the same in every fuel?',
      s: 'FBP head fire spread on flat ground, by wind speed',
      hint: 'Seven common fuel types in grey, your pick in orange. Mixedwood uses 50% conifer, grass uses 80% curing.',
      ylab: 'm/min',
      readSub: '',
      keyLab: '',
      read: (n: FuelFacts, name: (f: FuelType) => string): [string, string | number] => [
        name(n.fuel),
        f1(n.ros) + ' m/min',
      ],
      ins: (n: FuelFacts, name: (f: FuelType) => string): string[] => {
        return [
          'At ' +
            n.ws +
            ' km/h: fastest here is ' +
            name(n.fast) +
            ' at ' +
            f1(n.fastRos) +
            ' m/min, slowest ' +
            name(n.slow) +
            ' at ' +
            f1(n.slowRos) +
            ' m/min.',
          name(n.fuel) +
            ': ' +
            f1(n.ros) +
            ' m/min, ' +
            { S: 'surface fire', I: 'intermittent crown fire', C: 'crown fire' }[n.ft] +
            (n.ws >= 10
              ? '. The last 10 km/h of wind multiplied its spread by ' + x2(n.last) + '.'
              : '.'),
        ]
      },
    },
  },
  ffmcLine: (v: number, mine: boolean): string => 'FFMC ' + (mine ? f1(v) : v),
  wsLine: (w: number): string => w + ' km/h',
  codes: { ffmc: 'FFMC', dmc: 'DMC', dc: 'DC' },
  ft: { S: 'surface fire', I: 'intermittent crown fire', C: 'crown fire' },
  fuelLabel: 'Your fuel type',
  dayBefore: ' the day before',
  upSide: ' (up the side)',
  sweep: '▶ Sweep',
  stop: '■ Stop',
  sweepAria: (label: string): string => 'Sweep ' + label + ' from low to high',
  load: (day: string): string => 'Use ' + day + ' from Season',
  xUnit: { ws: ' (km/h)', rain: ' (mm)' },
  heatAxes: { x: ' (across)', y: ' (up)' },
  vline: (l: string, v: number): string => l + ' ' + v + ' mm',
  keyClass: (name: string): string => name.split(' ')[0]!,
  result: 'Result',
  chartLabel: 'Live chart for the chosen question',
  pane: {
    pick: 'Pick a question',
    try: 'Try it',
    load: 'Use season day values',
    sweep: '▶ Sweep',
    help: 'Every curve and number here is computed live with the same cffdrs_ts equations the other two modes use. The sentences under the chart are arithmetic on those equations, not new findings. The FWI colours use the general danger classes; regions set their own.',
  },
}

type DAMPType = typeof DAMP
