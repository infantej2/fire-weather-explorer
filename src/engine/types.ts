/** One day's noon weather. Units: °C, %, km/h, mm (24 h). */
export interface DayWeather {
  /** Temperature, °C */
  T: number
  /** Relative humidity, % */
  H: number
  /** Wind speed at 10 m, km/h */
  W: number
  /** Rain over the previous 24 hours, mm */
  R: number
}

/** A weather station or place. */
export interface Site {
  lat: number
  lon: number
  /** Elevation, m above sea level */
  elev: number
}

/** FWI System codes and indices for one day. */
export interface DayCodes {
  /** True before the spring start-up day: codes hold their start values and indices are 0. */
  pre?: true
  ffmc: number
  dmc: number
  dc: number
  isi: number
  bui: number
  fwi: number
}
