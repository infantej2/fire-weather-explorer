import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App.tsx'
import { useAppStore } from './store/app.ts'
import { LAB_START, NO_OVERRIDES } from './store/lab.ts'
import { MODES } from './store/modes.ts'

// jsdom has no 2D canvas: the forest floor renderer skips drawing when getContext gives null
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})

beforeEach(() => {
  localStorage.clear()
  useAppStore.setState({
    mode: 'season',
    lang: 'en',
    panelShut: {},
    dockOpen: true,
    sel: 102,
    guideOpen: false,
  })
})

describe('App shell', () => {
  it('renders the title and the five modes', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Fire Weather Playground')
    const tabs = within(screen.getByRole('tablist', { name: 'Simulation' })).getAllByRole('tab', {
      hidden: true,
    })
    expect(tabs.map((t) => t.dataset.mode)).toEqual([...MODES])
  })

  it('switches mode and shows that mode’s panel tabs', () => {
    const { container } = render(<App />)
    fireEvent.click(container.querySelector('[data-mode="lab"]')!)
    expect(useAppStore.getState().mode).toBe('lab')
    expect(container.querySelector('.app')!.className).toContain('labmode')
    const ptabs = [...container.querySelectorAll('[data-ptab]')].map(
      (b) => (b as HTMLElement).dataset.ptab,
    )
    expect(ptabs).toEqual(['fire', 'fuels', 'try-lab', 'about-lab'])
  })

  it('switches language', () => {
    const { container } = render(<App />)
    fireEvent.click(container.querySelector('#langBtn')!)
    expect(useAppStore.getState().lang).toBe('fr')
    expect(container.querySelector('h1')!.textContent).toBe('Terrain de jeu Forêt-Météo')
    expect(localStorage.getItem('fwp-lang')).toBe('fr')
  })

  it('steps days and stays inside the season', () => {
    const { container } = render(<App />)
    useAppStore.setState({ sel: 0 })
    fireEvent.click(container.querySelector('#prev')!)
    expect(useAppStore.getState().sel).toBe(0)
    fireEvent.click(container.querySelector('#next')!)
    expect(useAppStore.getState().sel).toBe(1)
    expect(container.querySelector('#hdrDate')!.textContent).toBe('Apr 2')
  })

  it('remembers a closed panel per mode and a closed dock', () => {
    const { container } = render(<App />)
    fireEvent.click(container.querySelector('#pToggle')!)
    expect(container.querySelector('.app')!.className).toContain('pclosed')
    expect(JSON.parse(localStorage.getItem('fwp-panel')!)).toEqual({ season: true })
    fireEvent.click(container.querySelector('#dToggle')!)
    expect(JSON.parse(localStorage.getItem('fwp-dock')!)).toBe(true)
  })

  it('shows the loaded season in the header, stage and Codes tab', () => {
    useAppStore.getState().loadSource({ kind: 'real', id: 'on2026' })
    const { container } = render(<App />)
    expect(container.querySelector('#hdrDate')!.textContent).toBe('Jul 12')
    expect(container.querySelector('#hdrFwi')!.textContent).toBe('FWI 23.3 · Very high')
    expect(container.querySelector('#srcText')!.textContent).toBe('Northwestern Ontario 2026')
    expect(container.querySelector('#hl3')!.textContent).toBe('305.0')
    fireEvent.click(container.querySelector('[data-ptab="codes"]')!)
    const tiles = [...container.querySelectorAll('.code .lbl')].map((e) => e.textContent)
    expect(tiles).toEqual([
      'FFMC · Fine Fuel Moisture Code',
      'DMC · Duff Moisture Code',
      'ISI · Initial Spread Index',
      'BUI · Buildup Index',
      'DC · Drought Code',
      'FWI · Fire Weather Index',
    ])
  })

  it('says when codes have not started', () => {
    useAppStore.getState().loadSource({ kind: 'real', id: 'on2026' })
    useAppStore.setState({ sel: 3 })
    const { container } = render(<App />)
    expect(container.querySelector('#hdrFwi')!.textContent).toBe('Codes not started')
    expect(container.querySelector('#hl1')!.textContent).toBe('–')
  })

  it('shows Fire lab numbers, and the WebGL message when the browser has no WebGL', async () => {
    useAppStore.getState().loadSource({ kind: 'real', id: 'on2026' })
    useAppStore.setState({ mode: 'lab', lab: { ...LAB_START }, ovr: { ...NO_OVERRIDES } })
    const { container } = render(<App />)
    const text = (id: string) => container.querySelector('#' + id)!.textContent
    expect(text('oRos')).toBe('11.7 m/min')
    expect(text('oHfi')).toBe('14,538 kW/m')
    expect(text('oFt')).toBe('Crown fire 92%')
    expect(text('oSize')).toBe('653 m × 314 m')
    expect(text('labClock')).toBe('60 min · 16.1 ha')
    expect(text('labTagT')).toBe("One new fire, this day's weather")
    expect(text('dayLbl')).toBe('Weather from')
    // three.js loads on demand and cannot get a WebGL context in jsdom
    await waitFor(() =>
      expect(container.querySelector('#noGl')!.hasAttribute('hidden')).toBe(false),
    )
    expect(text('noGl')).toBe(
      'The 3D view needs WebGL, which this browser has turned off. The numbers still work.',
    )
  })

  it('counts the user’s own wind as an edit until the reset link puts it back', () => {
    useAppStore.getState().loadSource({ kind: 'real', id: 'on2026' })
    useAppStore.setState({ mode: 'lab', lab: { ...LAB_START }, ovr: { ...NO_OVERRIDES } })
    const { container } = render(<App />)
    const reset = container.querySelector<HTMLButtonElement>('#resetEdits')!
    expect(reset.hidden).toBe(true)
    fireEvent.change(container.querySelector('#lws')!, { target: { value: '40' } })
    expect(useAppStore.getState().ovr.ws).toBe(40)
    expect(container.querySelector('#srcWs')!.textContent).toBe('custom')
    expect(container.querySelector('#labTagT')!.textContent).toBe(
      'One new fire, your edited weather',
    )
    expect(reset.hidden).toBe(false)
    expect(reset.title).toBe("Put back this day's wind, FFMC and BUI")
    fireEvent.click(reset)
    expect(useAppStore.getState().ovr.ws).toBeNull()
    expect(container.querySelector('#srcWs')!.textContent).toBe('from Jul 12')
    expect(reset.hidden).toBe(true)
  })

  it('lists every fuel in Compare fuels and loads the one clicked', () => {
    useAppStore.setState({ mode: 'lab', lab: { ...LAB_START }, ovr: { ...NO_OVERRIDES } })
    const { container } = render(<App />)
    fireEvent.click(container.querySelector('[data-ptab="fuels"]')!)
    const rows = container.querySelectorAll('#fuelList .fuelrow')
    expect(rows).toHaveLength(15)
    expect(container.querySelector('#fuelList .fuelrow.on')!.getAttribute('data-fuel')).toBe('C2')
    fireEvent.click(container.querySelector('[data-fuel="O1a"]')!)
    expect(useAppStore.getState().lab.fuel).toBe('O1a')
    expect(container.querySelector('#fuelList .fuelrow.on')!.getAttribute('data-fuel')).toBe('O1a')
  })
})
