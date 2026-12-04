# i18n

English and French strings, one file per language, with the same keys. Components never hard-code display text. Added in chunk 5.

Fire map's strings (`map.en.ts`, `map.fr.ts`, `map-sources.{en,fr}.json`) load with the map, not with the first screen: import them through `map.ts` (`useMapT`, `useMapSources`) only from code that loads on demand. `npm run bundle:check` fails if they reach the first load. Added in chunk 9.
