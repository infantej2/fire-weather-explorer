import type { Normals, RealSeasonColumns, SeasonData, Site } from '../../engine/index.ts'
import madeSiteJson from './made-site.json'
import normalsJson from './normals.json'
import realJson from './real.json'

/** A bundled real past season (ERA5 reanalysis through Open-Meteo, CC BY 4.0). */
export interface RealSeasonData extends RealSeasonColumns, Site {
  year: number
  /** Season day index the featured fire started */
  fireDay: number
  /** Season day index selected when the season loads */
  focusDay: number
}

/** 1991–2020 climate normals for a place (ECCC, Open Government Licence – Canada). */
export interface NormalsData extends Normals, Site {
  /** Climate station the normals come from */
  station: string
}

export const REAL_SEASONS: Readonly<Record<string, RealSeasonData>> = realJson
export const NORMALS: Readonly<Record<string, NormalsData>> = normalsJson
/** Site used for the invented seasons. */
export const MADE_SITE: Site = madeSiteJson

/** Everything `seasonFromSource` needs. */
export const SEASON_DATA: SeasonData = { real: REAL_SEASONS, normals: NORMALS, madeSite: MADE_SITE }
