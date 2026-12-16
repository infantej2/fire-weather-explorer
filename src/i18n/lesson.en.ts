// The 10-minute lesson (#50), English. Loads on demand. Numbers come from the engine at run time.
import type { Widen } from './en.ts'

export const lessonEn = {
  heading: 'Fire danger in 10 minutes',
  leave: 'Leave',
  count: (n: number, total: number, mode: string) => `Step ${n} of ${total} · uses ${mode}`,
  back: 'Back',
  next: 'Next step',
  finish: 'Finish',
  steps: 'All steps',
  note: 'A learning aid, not a certificate. For fires near you, check your province or territory. Your own season and settings come back when you leave.',
  number: {
    title: 'What the number means',
    text: (day: string, fwi: string, cls: string) =>
      `On ${day}, the Fire Weather Index (FWI) is ${fwi}: ${cls}. It says how hard a fire could burn if one started.`,
    more: 'It does not say that a fire will start. The picture shows a fire only to make the number easier to see.',
    act: 'Switch between two days and watch the picture:',
  },
  layers: {
    title: 'Why it is high',
    text: 'The forest floor dries in three layers, at three speeds. Each one has a code, and higher is drier.',
    act: 'Press a layer to see its whole season on the timeline:',
    ffmc: 'Litter on top: hours to days',
    dmc: 'Duff under it: about two weeks',
    dc: 'Deep layer: about seven weeks',
    more: 'One wet day can calm the surface while the deep layer stays dry. The FWI puts the layers and the wind together.',
  },
  limits: {
    title: (cls: string) => `What “${cls}” leaves out`,
    text: 'A danger class sums up the weather, today’s and the weeks before it, in one or two words.',
    says: 'It tells you',
    saysList: [
      'How dry the weather has left the forest floor',
      'How hard a fire could burn in a standard pine forest',
    ],
    not: 'It does not tell you',
    notList: [
      'Whether a fire will start',
      'What grows near you: spruce, aspen and grass burn differently',
      'Whether you need to leave. Only your local authorities can say that',
    ],
    more: 'Each agency sets its own class limits, so the same number can have a different name next door.',
  },
  forest: {
    title: 'Same day, different forest',
    more: 'The danger class was the same for both fires. The forest made the difference.',
  },
  night: {
    title: 'What changes overnight',
    text: 'Cooler, damper air slows most fires at night. Some nights it does not. The blue line shows the newer FWI2025, which is worked out for every hour.',
    act: 'See one of each:',
    calm: 'A night that calms down',
    busy: 'A night that stays active',
    hours: (late: string, night: string) => `${late} at 5 pm, ${night} at 2 am`,
    more: 'So “it will calm down tonight” is often true, but not always.',
    failed: 'The hourly weather did not load, so the two nights can’t be shown.',
  },
}

export type LessonStrings = Widen<typeof lessonEn>
