// Chaînes françaises de l'interface, reprises de legacy/index.html.
import type { Strings } from './en.ts'

export const fr: Strings = {
  title: 'Terrain de jeu Forêt-Météo',
  brand: { lead: 'Terrain de jeu ', accent: 'Forêt-Météo' },
  modes: {
    label: 'Simulation',
    season: { long: 'Saison', short: 'Saison', title: 'Saison : plusieurs jours, en accéléré' },
    lab: { long: 'Labo du feu', short: 'Labo', title: 'Labo du feu : un feu, un jour' },
    explore: {
      long: 'Qui influe sur quoi',
      short: 'Facteurs',
      title: 'Qu’est-ce qui influe sur quoi : une équation à la fois',
    },
    map: { long: 'Carte des feux', short: 'Carte', title: 'Carte des feux : tout le Canada, 2026' },
    danger: {
      long: 'Danger et feux',
      short: 'Danger',
      title:
        'Danger et feux : la carte quotidienne de la météo des feux, avec les feux de 2026 par-dessus',
    },
  },
  day: {
    selected: 'Jour choisi',
    weatherFrom: 'Météo de',
    previous: 'Jour précédent',
    next: 'Jour suivant',
    play: 'Défiler',
    playLabel: 'Faire défiler la saison, un jour après l’autre',
    stop: 'Pause',
    of: (n: number, total: number) => `jour ${n} sur ${total}`,
    months: [
      'janv.',
      'févr.',
      'mars',
      'avr.',
      'mai',
      'juin',
      'juill.',
      'août',
      'sept.',
      'oct.',
      'nov.',
      'déc.',
    ],
    date: (month: string, day: number) => `${day === 1 ? '1er' : day} ${month}`,
  },
  fwiShort: 'IFM',
  codesNotStarted: 'Indices en attente',
  lang: { other: 'en', button: 'EN', title: 'Show this page in English', label: 'English' },
  help: { button: 'Mode d’emploi', label: 'Mode d’emploi' },
  stage: {
    label: 'Scène',
    season: {
      title: 'Parterre forestier',
      sub: 'un jour à la fois · trois couches de combustible et l’intensité d’un feu allumé ce jour-là',
    },
    lab: {
      title: 'Labo du feu',
      sub: 'nouveau feu, météo de ce jour · un combustible, une pente uniforme (Méthode PCI)',
    },
    explore: { title: 'Qui influe sur quoi', sub: '' },
    map: {
      title: 'Carte des feux',
      sub: 'Saison 2026 · chaleur détectée par satellite en blocs de 1 km',
    },
    danger: {
      title: 'Danger et feux',
      sub: 'Saison 2026 · carte quotidienne de l’indice Forêt-Météo, avec les feux vus ce jour-là',
    },
  },
  dock: {
    label: 'Ligne du temps de la saison',
    heading: 'Saison · 1er avr. au 30 sept.',
    chartShows: 'Le graphique montre',
    metrics: { fwi: 'IFM', ffmc: 'ICL', dmc: 'IH', dc: 'IS', isi: 'IPI', bui: 'ICD' },
    legendSeason: 'saison',
    legendGhost: 'avant le changement',
    toggle: 'Ligne du temps',
    hide: 'Masquer la ligne du temps',
    show: 'Afficher la ligne du temps',
  },
  panel: {
    label: 'Réglages',
    tabs: {
      source: 'Saisons',
      weather: 'Modifier',
      codes: 'Indices',
      fire: 'Réglage du feu',
      fuels: 'Combustibles',
      explore: 'Expériences',
      mapctl: 'Carte',
      dangerctl: 'Danger et feux',
      about: 'Sources',
    },
    hideText: 'Masquer',
    showText: 'Réglages',
    hideTitle: 'Masquer les réglages pour agrandir l’image',
    showTitle: 'Afficher les réglages',
    rebuilding:
      'Cette partie de la page est en reconstruction. L’application d’origine (legacy/index.html) l’offre.',
  },
}
