# renderers

Imperative drawing on canvas, SVG or WebGL (three.js), as plain TypeScript. Each renderer takes state in and exposes `start`, `update` and `dispose`; one thin React component wraps it. No React inside this folder.

| File             | Draws                                                                                                   | Loaded              |
| ---------------- | ------------------------------------------------------------------------------------------------------- | ------------------- |
| `floor.ts`       | Season's forest floor (canvas)                                                                          | With the app        |
| `timeline.ts`    | Season's timeline and weather strip (SVG)                                                               | With the app        |
| `hillside.ts`    | Fire lab's voxel hillside (three.js r128)                                                               | When the lab opens  |
| `map.ts`         | Fire map: Canada in pixel blocks, fire areas, pulses, flames, lightning, zoom, pan and picking (canvas) | When the map opens  |
| `mapTimeline.ts` | The timeline under the map: new area per day, total so far, cursor, scrubbing (SVG)                     | When the map opens  |
| `explore.ts`     | What drives what's live chart: line charts and heat maps, the same SVG markup as legacy                 | When the mode opens |
