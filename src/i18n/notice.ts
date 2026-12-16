// Text of the message about a shared link (#56). Loads on demand with it.
import type { Lang } from './index.ts'

interface NoticeStrings {
  label: string
  copied: string
  copyByHand: string
  link: string
  loading: (place: string, year: number) => string
  failed: string
  close: string
}

export const NOTICE_STRINGS: Record<Lang, NoticeStrings> = {
  en: {
    label: 'Shared link',
    copied: 'Link copied. It opens exactly what is on your screen.',
    copyByHand: 'Copy this link:',
    link: 'Link',
    loading: (place, year) => `Opening a shared link: loading ${place} ${year}…`,
    failed: 'The weather for this link did not load. Check your connection, then open it again.',
    close: 'Close',
  },
  fr: {
    label: 'Lien partagé',
    copied: 'Lien copié. Il ouvre exactement ce qui est à votre écran.',
    copyByHand: 'Copiez ce lien :',
    link: 'Lien',
    loading: (place, year) => `Ouverture d’un lien partagé : chargement de ${place} ${year}…`,
    failed:
      'La météo de ce lien n’a pas pu être chargée. Vérifiez votre connexion, puis ouvrez-le de nouveau.',
    close: 'Fermer',
  },
}
