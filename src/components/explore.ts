// What drives what helpers for the UI: the chart's text and the readout under it, in the page's language.
// Loads on demand with the mode (imports its strings).
import { FACTS, type ExploreInputs, type FuelType, type Topic } from '../engine/explore.ts'
import type { Strings } from '../i18n/en.ts'
import type { ExploreStrings } from '../i18n/explore.ts'
import type { ChartText } from '../renderers/explore.ts'

/** A fuel's short name: the first word of its Fire lab name ("C-2"), as legacy FNAME. */
export const fuelName = (t: Strings) => (f: FuelType) => t.lab.fuels[f].split(' ')[0]!

/** The chart's text for a topic, in the page's language. */
export function chartText(topic: Topic, ex: ExploreStrings, t: Strings): ChartText {
  const tt = ex.topics[topic.id]
  const sx = ex.spec[topic.x]
  const name = fuelName(t)
  return {
    xLabel:
      topic.kind === 'heat'
        ? sx.label + ex.heatAxes.x
        : sx.label + (topic.x === 'ws' ? ex.xUnit.ws : topic.x === 'rain' ? ex.xUnit.rain : ''),
    yLabel: topic.kind === 'heat' ? ex.spec[topic.y].label + ex.heatAxes.y : tt.ylab,
    lineLabel: (lab) =>
      lab.k === 'ffmc'
        ? ex.ffmcLine(lab.v, lab.mine)
        : lab.k === 'ws'
          ? ex.wsLine(lab.v)
          : lab.k === 'code'
            ? ex.codes[lab.v]
            : name(lab.v),
    vline: (code, mm) => ex.vline(ex.codes[code], mm),
    keyLab: tt.keyLab,
    keyClasses: t.dangerClasses.map(ex.keyClass),
  }
}

/** The readout's label and value under the chart (legacy topic.read). */
export function readout(topic: Topic, ex: ExploreStrings, t: Strings, P: ExploreInputs) {
  const name = fuelName(t)
  const tt = ex.topics
  switch (topic.id) {
    case 'wind':
      return { r: tt.wind.read(FACTS.wind(P)), ins: tt.wind.ins(FACTS.wind(P)) }
    case 'dry':
      return { r: tt.dry.read(FACTS.dry(P)), ins: tt.dry.ins(FACTS.dry(P)) }
    case 'rain':
      return { r: tt.rain.read(FACTS.rain(P)), ins: tt.rain.ins(FACTS.rain(P)) }
    case 'bui':
      return { r: tt.bui.read(FACTS.bui(P)), ins: tt.bui.ins(FACTS.bui(P)) }
    case 'fwi':
      return {
        r: tt.fwi.read(FACTS.fwi(P), t.dangerClasses),
        ins: tt.fwi.ins(FACTS.fwi(P), t.dangerClasses),
      }
    case 'fuel':
      return { r: tt.fuel.read(FACTS.fuel(P), name), ins: tt.fuel.ins(FACTS.fuel(P), name) }
  }
}
