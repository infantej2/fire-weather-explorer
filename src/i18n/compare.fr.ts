// Ancien IFM et FWI2025 (#48) : textes français, chargés avec la vue.
import type { CompareStrings } from './compare.en.ts'

const clock = (h: number) => `${h % 24} h`

export const compareFr: CompareStrings = {
  clock,
  title: (day: string, what: string) => `${day} : ${what}`,
  older: 'Ancien IFM',
  newer: 'FWI2025',
  olderWhen: 'estimation pour la fin d’après-midi',
  newerWhen: 'à 17 h',
  legendOlder: 'Ancien IFM : un chiffre par jour',
  legendNewer: 'FWI2025 : chaque heure',
  legendRain: 'Pluie',
  compareAt: 'comparez ici : 17 h',
  night: 'nuit',
  olderLine: (v: string) => `ancien IFM : ${v}`,
  peak: 'Maximum du FWI2025',
  peakAt: (v: string, h: number) => `${v} à ${clock(h)}`,
  active: 'Combustion active',
  activeHelp:
    'De la première à la dernière heure où l’indice de propagation initiale est de 5 ou plus',
  hours: (n: number) => (n === 0 ? 'aucune' : `${n} h`),
  same: 'Presque pareils',
  newerHigher: 'Le FWI2025 est plus élevé',
  olderHigher: 'L’ancien IFM est plus élevé',
  whyLater: (mm: string) =>
    `Il est tombé ${mm} mm de pluie entre 13 h et 17 h, après la lecture de l’ancien IFM. Le FWI2025 en tient compte tout de suite. L’ancien IFM en tient compte le lendemain.`,
  whyRain: (mm: string) =>
    `Il est tombé ${mm} mm de pluie dans les 24 heures avant 13 h. L’ancien IFM en tient compte en une seule étape par jour. Le FWI2025 mouille et sèche le combustible heure par heure.`,
  whyDry:
    'L’ancien IFM estime l’après-midi à partir d’une seule lecture à 13 h. Le FWI2025 suit la météo heure par heure, y compris la nuit d’avant.',
  picks: 'Jours à regarder',
  pickNewer: 'FWI2025 le plus au-dessus',
  pickOlder: 'Ancien IFM le plus au-dessus',
  pickActive: 'Plus longue combustion active',
  edited: 'Cette vue utilise la météo telle que chargée. Vos modifications n’y sont pas.',
  note: 'L’ancien IFM utilise la météo de 13 h pour estimer la fin d’après-midi; il est donc comparé au FWI2025 à 17 h. Aucun des deux n’est « la bonne réponse ». Le Labo du feu utilise l’ancien IFM, car la méthode de prévision du comportement des incendies repose sur lui.',
  source: 'Source : code du FWI2025, Service canadien des forêts (en anglais)',
  chart: (day: string, older: string, newer: string, peak: string, at: string) =>
    `Indice Forêt-Météo au fil de la journée du ${day}. Ancien IFM ${older}. FWI2025 ${newer} à 17 h, avec un maximum de ${peak} à ${at}.`,
  loading: 'Chargement de la météo horaire…',
  failed: 'La météo horaire n’a pas pu être chargée. Vérifiez votre connexion et réessayez.',
  retry: 'Réessayer',
  daily:
    'Cette saison n’a qu’une lecture météo par jour. Le FWI2025 en a besoin d’une chaque heure.',
  gaps: 'Il manque des heures dans la météo de cette saison; le FWI2025 ne peut donc pas être calculé.',
  open: 'Ouvrir une vraie saison',
  notStarted: (day: string) =>
    `Aucune des deux versions n’a encore commencé. Les deux commencent le ${day}.`,
  never: 'Aucune des deux versions ne commence cette saison : il ne fait jamais assez chaud.',
}
