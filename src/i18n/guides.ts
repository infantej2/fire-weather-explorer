import { useAppStore } from '../store/app.ts'
import en from './guides.en.json'
import fr from './guides.fr.json'

export interface GuideStep {
  lead: string
  text: string
}
export interface Guide {
  title: string
  intro: string[]
  steps: GuideStep[]
  notes: string[]
  goto: { tab: string; label: string } | null
}
export interface Guides {
  heading: string
  close: string
  ok: string
  foot: { lead: string; bold: string; tail: string }
  modes: Record<'season' | 'lab' | 'explore' | 'map' | 'danger', Guide>
}

const GUIDES: Record<'en' | 'fr', Guides> = { en: en as Guides, fr: fr as Guides }

export function useGuides(): Guides {
  return GUIDES[useAppStore((s) => s.lang)]
}
