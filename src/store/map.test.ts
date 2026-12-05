import { beforeEach, describe, expect, it } from 'vitest'
import { MAP_DAYS, mapDate } from '../data/map-calendar.ts'
import { useAppStore } from './app.ts'
import { MAP_START_DAY } from './map.ts'

const st = () => useAppStore.getState()

beforeEach(() => {
  useAppStore.setState({
    mode: 'map',
    mapDay: MAP_START_DAY,
    mapPlaying: false,
    mapSpeed: 2,
    mapCard: null,
  })
})

describe('map store', () => {
  it('opens on Jul 12, 2026 at 2 days per second, not playing', () => {
    expect(mapDate(st().mapDay)).toEqual({ month: 6, day: 12 })
    expect(st().mapSpeed).toBe(2)
    expect(st().mapPlaying).toBe(false)
  })

  it('keeps the day inside the season', () => {
    st().setMapDay(-3)
    expect(st().mapDay).toBe(0)
    st().setMapDay(500)
    expect(st().mapDay).toBe(MAP_DAYS - 1)
    st().setMapDay(40.6)
    expect(st().mapDay).toBe(40.6)
  })

  it('steps whole days and stops playback (legacy ◀ ▶)', () => {
    st().setMapDay(40.6)
    st().setMapPlaying(true)
    st().stepMapDay(1)
    expect(st().mapDay).toBe(41)
    expect(st().mapPlaying).toBe(false)
    st().stepMapDay(-1)
    expect(st().mapDay).toBe(40)
    st().setMapDay(0)
    st().stepMapDay(-1)
    expect(st().mapDay).toBe(0)
  })

  it('Play restarts from April 1 at the last day', () => {
    st().toggleMapPlay()
    expect(st().mapPlaying).toBe(true)
    expect(st().mapDay).toBe(MAP_START_DAY)
    st().toggleMapPlay()
    expect(st().mapPlaying).toBe(false)
    st().setMapDay(MAP_DAYS - 1)
    st().toggleMapPlay()
    expect(st().mapPlaying).toBe(true)
    expect(st().mapDay).toBe(0)
  })

  it('cycles the speed 2, 4, 8, 1, 2', () => {
    const seen = []
    for (let k = 0; k < 5; k++) {
      seen.push(st().mapSpeed)
      st().cycleMapSpeed()
    }
    expect(seen).toEqual([2, 4, 8, 1, 2])
  })

  it('switching between the map modes keeps playing; leaving them stops it (legacy fmap.stop)', () => {
    st().setMapPlaying(true)
    st().setMode('danger')
    expect(st().mapPlaying).toBe(true)
    st().setMode('map')
    expect(st().mapPlaying).toBe(true)
    st().setMode('season')
    expect(st().mapPlaying).toBe(false)
  })

  it('options start on and can be turned off one by one', () => {
    expect(st().mapOpt).toEqual({ pulse: true, bob: true, flames: true, fires: true, spot: false })
    st().setMapOpt('bob', false)
    expect(st().mapOpt).toEqual({ pulse: true, bob: false, flames: true, fires: true, spot: false })
    st().setMapOpt('bob', true)
  })

  it('the spotlight puts the fires back on top; turning it off leaves them (legacy setSpot)', () => {
    st().setMapOpt('fires', false)
    st().setMapSpot(true)
    expect(st().mapOpt).toMatchObject({ fires: true, spot: true })
    st().setMapSpot(false)
    expect(st().mapOpt).toMatchObject({ fires: true, spot: false })
    st().setMapOpt('fires', false)
    expect(st().mapOpt).toMatchObject({ fires: false, spot: false })
    st().setMapOpt('fires', true)
  })
})
