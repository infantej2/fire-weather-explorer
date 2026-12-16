// The "This project" block on the Sources tabs (#58). Loads on demand with them.
import { useAppStore } from '../store/app.ts'
import type { Lang } from './index.ts'

const en = {
  heading: 'This project',
  text: 'Free, non-profit and open source (GPL-3.0). Found a wrong number or a broken button? Tell me on GitHub.',
  code: 'Source code',
  bug: 'Report a bug',
  science: 'Correct the science or data',
}
const fr: typeof en = {
  heading: 'Ce projet',
  text: 'Gratuit, sans but lucratif et à code ouvert (GPL-3.0). Un chiffre faux ou un bouton brisé? Dites-le-moi sur GitHub.',
  code: 'Code source',
  bug: 'Signaler un bogue',
  science: 'Corriger la science ou les données',
}
export const PROJECT_STRINGS: Record<Lang, typeof en> = { en, fr }

export function useProjectStrings(): typeof en {
  return PROJECT_STRINGS[useAppStore((s) => s.lang)]
}
