// "What would happen?" strings (#44), English. Loaded on demand with the Try it tab.
// Every number comes from the engine at run time.
import type { Widen } from './en.ts'

export const tryEn = {
  heading: 'What would happen?',
  count: (n: number, total: number) => `${n} of ${total}`,
  guess: 'Make a prediction, then the page works it out.',
  found: 'What happens',
  yours: 'Your prediction',
  right: 'That is what happens.',
  wrong: 'The result is different.',
  next: 'Next question',
  again: 'Start again',
  lesson: 'New to this? Take the 10-minute lesson',
  note: 'Your own season and settings come back when you leave this tab.',
  sourceFbp: 'Source: Fire Behaviour Prediction (FBP) System',
  sourceFwi: 'Source: Fire Weather Index (FWI) System',
  ha: (v: number) => `${v.toFixed(0)} ha`,
  q: {
    aspen: {
      now: (ros: string) => `This fire is in boreal spruce. Its front moves ${ros}.`,
      ask: 'Same day, same wind, same slope. How fast would it move in leafless aspen?',
      options: ['About as fast', 'About half as fast', 'Less than a quarter as fast'],
      bars: ['Boreal spruce', 'Leafless aspen'],
      why: (crown: string) =>
        `The spruce fire climbs into the trees and burns ${crown} of the crowns. The aspen fire stays on the ground.`,
    },
    wind: {
      now: (ros: string) => `The wind is light, and the front moves ${ros}.`,
      ask: 'The wind doubles. What happens to the front?',
      options: [
        'It stays about the same',
        'It goes about twice as fast',
        'It goes five times as fast',
      ],
      bars: ['This wind', 'Twice the wind'],
      why: () =>
        'Here, twice the wind gives about twice the speed. The link is not always that simple: it changes with the fuel and how dry it is.',
    },
    downhill: {
      now: (ros: string) => `The wind blows uphill, and the front moves ${ros}.`,
      ask: 'The same wind turns and blows downhill. What happens to the front?',
      options: ['It speeds up', 'It goes about half as fast', 'It almost stops'],
      bars: ['Wind uphill', 'Wind downhill'],
      why: () =>
        'Fire climbs a slope more easily than it goes down. Now the wind and the slope pull in opposite directions.',
    },
    time: {
      now: (area: string) => `After one hour, this fire covers ${area}.`,
      ask: 'Nothing else changes. How big is it after two hours?',
      options: ['About twice as big', 'About five times as big', 'About twenty times as big'],
      bars: ['After 1 hour', 'After 2 hours'],
      why: () =>
        'The fire grows longer and wider at once, and a new fire also needs time to reach full speed. So twice the time gives much more than twice the area.',
    },
    grass: {
      now: (hfi: string) => `The spruce fire gives off ${hfi} along its front.`,
      ask: 'In dry standing grass the front moves a little faster. How intense is it?',
      options: ['More intense', 'About the same', 'About a tenth as intense'],
      bars: ['Boreal spruce', 'Standing grass'],
      why: () =>
        'Grass burns fast but there is little of it. Intensity depends on how much fuel burns as well as how fast the front moves.',
    },
    rain: {
      now: (fwi: string, cls: string) => `The Fire Weather Index (FWI) today is ${fwi}: ${cls}.`,
      ask: 'Give this day 10 mm of rain instead. Where does the FWI land?',
      options: ['Still Very high', 'High', 'Moderate or lower'],
      bars: ['As it was', 'With 10 mm of rain'],
      why: () =>
        'The rain wets the litter and the duff. That cuts both how fast a fire would spread and how much fuel could burn.',
    },
    deep: {
      now: (dc: string) =>
        `The Drought Code (DC) is ${dc}. It tracks the deep, compact layer, and higher is drier.`,
      ask: 'After those 10 mm of rain, how far does the DC drop?',
      options: ['Almost to zero', 'By about half', 'By about a tenth'],
      bars: ['As it was', 'With 10 mm of rain'],
      why: () =>
        'One wet day barely reaches the deep layer. The surface can be damp while fire still smoulders below.',
    },
    drizzle: {
      now: () => 'Three layers can dry out: litter on top, duff under it, and the deep layer.',
      ask: 'Only 1 mm of rain falls. Which layers end up wetter than on a day with no rain?',
      options: ['Only the litter', 'The litter and the duff', 'All three'],
      bars: ['Litter (FFMC), no rain', 'Litter (FFMC), 1 mm'],
      why: () =>
        'The duff ignores rain under 1.5 mm and the deep layer ignores rain under 2.8 mm. Only the litter notices.',
    },
    gust: {
      now: (fwi: string) => `The FWI today is ${fwi}.`,
      ask: 'Double the wind and change nothing else. What happens to the FWI?',
      options: ['Almost nothing', 'It rises by about half', 'It triples'],
      bars: ['As it was', 'Twice the wind'],
      why: () =>
        'Wind hardly changes how dry the fuel is. It raises the FWI because a fire would spread faster.',
    },
    recover: {
      now: (dc: string) => `The day before, the Drought Code was ${dc}.`,
      ask: 'A storm brings 25 mm of rain. How long until the deep layer is that dry again?',
      options: ['About a week', 'About two weeks', 'More than a month'],
      bars: ['DC the day before', 'DC after the storm'],
      why: (days: string) =>
        `It takes ${days} days this season. The deep layer changes slowly, in both directions.`,
    },
  },
}

export type TryStrings = Widen<typeof tryEn>
