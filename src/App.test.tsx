import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App.tsx'
import { useAppStore } from './store/app.ts'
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
    expect(ptabs).toEqual(['fire', 'fuels', 'about-lab'])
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
})
