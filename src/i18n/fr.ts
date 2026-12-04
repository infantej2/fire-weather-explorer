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
  num: {
    f1: (v: number) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','),
    dn: (v: number) => String(v).replace('.', ','),
    sgn: (v: number) =>
      (v >= 0 ? '+' : '−') + (Math.round(Math.abs(v) * 10) / 10).toFixed(1).replace('.', ','),
  },
  dangerClasses: ['Bas', 'Modéré', 'Élevé', 'Très élevé', 'Extrême'],
  reset: {
    text: '↺ Annuler les modifications',
    title: 'Remettre la météo d’origine de la saison',
  },
  source: {
    role: { season: 'Saison chargée', lab: 'Météo de', explore: 'Valeurs de', map: '', danger: '' },
    kind: { real: 'RÉELLE', typical: 'TYPIQUE', made: 'INVENTÉE', live: 'EN DIRECT' },
    chipTitle: {
      real: 'Météo d’une vraie saison passée (réanalyse ERA5).',
      typical: 'Météo aléatoire tirée autour des normales climatiques de cet endroit.',
      made: 'Météo inventée. Ni un vrai endroit ni une vraie année.',
    },
    edited: ' · modifiée',
    realName: (place: string, year: number) => `${place} ${year}`,
    typicalName: (place: string, seed: number) => `Typique ${place} nº ${seed}`,
    heading: 'D’où vient la météo',
    nowLabel: 'Chargée',
    nowReal: (place: string, year: number, note: string) =>
      `Vraie météo\u00a0: ${place}, ${year}. ${note}`,
    nowTypical: (station: string, seed: number) =>
      `Météo aléatoire façonnée par les normales climatiques 1991–2020 de ${station}. Saison nº ${seed}.`,
    nowMade: 'Météo inventée, sans lien avec un endroit.',
    nowEdited:
      'Vous avez modifié des jours\u00a0: ce n’est donc plus la saison d’origine. Rechargez-la pour revenir au départ.',
    startsOn: (day: string) => `Début des indices\u00a0: ${day}.`,
    noStartDay: 'aucun jour cette saison',
    live: {
      title: 'N’importe quel endroit, n’importe quelle année',
      help: 'Cherchez un endroit et chargez sa météo pour n’importe quelle saison depuis 1980, directement d’Open-Meteo.',
      placeholder: 'Ville, p. ex. Kelowna',
      queryLabel: 'Nom de l’endroit',
      search: 'Chercher',
      place: 'Endroit',
      year: 'Année',
      load: 'Charger cette saison',
      note: 'Chargée en direct\u00a0: réanalyse ERA5 horaire à midi, heure normale locale, pluie cumulée sur les 24 heures précédant midi.',
      listNote: 'Chargée d’Open-Meteo pendant cette visite.',
      tooShort: 'Tapez au moins deux lettres d’un nom d’endroit.',
      searching: 'Recherche…',
      none: (q: string) => `Aucun endroit trouvé pour «\u00a0${q}\u00a0».`,
      pick: 'Choisissez le bon endroit et une année, puis chargez.',
      loading: (name: string, year: number) => `Chargement de ${name} ${year}…`,
      loaded: 'Chargée. Elle figure aussi dans la liste ci-dessus pendant cette visite.',
      incomplete:
        'Cette année n’est pas encore complète dans l’archive. Essayez une année antérieure.',
      blocked:
        'Cette copie de la page ne peut pas joindre de services externes (les pages sur claude.ai en sont bloquées). Les saisons intégrées ci-dessous fonctionnent quand même.',
    },
    real: {
      title: 'Une saison des feux passée',
      help: 'La météo quotidienne d’un vrai endroit et d’une vraie année. Choisissez-en une pour la charger.',
    },
    typical: {
      title: 'Une saison typique pour un endroit',
      help: 'Une météo quotidienne aléatoire, tirée de façon à ce que les moyennes mensuelles correspondent aux normales climatiques 1991–2020 de l’endroit. Chaque tirage donne une saison différente.',
      place: 'Endroit',
      option: (place: string, station: string) => `${place} (${station})`,
      load: 'Charger une saison typique',
      roll: '↻ Nouveau tirage',
      note: 'Correspond aux normales d’Environnement et Changement climatique Canada pour la température maximale quotidienne, l’humidité de l’après-midi, les totaux de pluie et le nombre de jours de pluie. Les normales n’incluent pas le vent\u00a0: il est donc aléatoire, entre 5 et 20 km/h.',
    },
    made: {
      title: 'Une saison inventée',
      help: 'Une météo inventée pour tester des idées. Elle n’est liée à aucun endroit.',
    },
  },
  floor: {
    canvasLabel:
      'Scène en pixels du parterre forestier le jour choisi : la météo au-dessus, trois couches de combustible en dessous',
    wxLabel: 'Météo du jour choisi',
    wxLabelEdited: 'Météo du jour choisi · modifiée',
    wx: (T: number, H: number, W: number, R: number) =>
      `${String(T).replace('.', ',')} °C  ${H}\u00a0% HR  ${String(W).replace('.', ',')} km/h  ${String(R).replace('.', ',')} mm`,
    fireTagSmall: 'L’image montre',
    fireTag: 'Si un feu démarrait aujourd’hui',
    litter: 'Litière · allumage',
    duff: 'Humus · foudre',
    deep: 'Couche profonde · feu couvant',
    none: '–',
  },
  chart: {
    chartLabel:
      'Indice choisi au fil de la saison. Cliquez pour choisir un jour; les flèches avancent d’un jour.',
    stripLabel:
      'Météo quotidienne de la saison : température, sécheresse de l’air, vent et pluie. Cliquez sur un jour pour le choisir.',
    notStarted: 'pas démarré',
    fireStarts: 'début du feu',
    fireLabelRoom: 235,
    rows: { T: 'Temp.', H: 'Air sec', W: 'Vent', R: 'Pluie' },
    rowsShort: { T: 'Temp.', H: 'Sec', W: 'Vent', R: 'Pluie' },
    tipEdited: '· modifié',
    tipNotStarted: 'indices pas encore démarrés',
    tipWx: (T: number, H: number, W: number, R: number) =>
      `${String(T).replace('.', ',')} °C · ${H}\u00a0% HR · ${String(W).replace('.', ',')} km/h · ${String(R).replace('.', ',')} mm`,
  },
  paint: {
    message: (name: string) =>
      `Pinceau\u00a0: ${name}. Cliquez ou faites glisser sur les jours de la ligne du temps.`,
    done: 'Terminé',
    names: {
      soak: 'pluie de 10 mm',
      drizzle: 'bruine de 2 mm',
      hot: 'chaud et sec',
      calm: 'journée douce',
    },
  },
  weather: {
    title: (day: string) => `Météo du ${day}`,
    help: 'Relevés de midi pour le jour choisi. Choisissez un autre jour avec ◀ ▶ ou en cliquant sur la ligne du temps ci-dessous. Les changements se répercutent sur tous les jours suivants.',
    T: 'Température',
    H: 'Humidité relative',
    W: 'Vitesse du vent',
    R: 'Pluie, dernières 24 h',
    unitT: (v: number) => `${String(v).replace('.', ',')} °C`,
    unitH: (v: number) => `${v}\u00a0%`,
    unitW: (v: number) => `${String(v).replace('.', ',')} km/h`,
    unitR: (v: number) => `${String(v).replace('.', ',')} mm`,
    storyHeading: 'Effet de cette journée',
    brushHeading: 'Modifier plusieurs jours à la fois',
    brushHelp:
      'Choisissez un pinceau, puis cliquez ou faites glisser sur les jours de la ligne du temps.',
    brushes: {
      soak: '☂ Pluie de 10 mm',
      drizzle: '∴ Bruine de 2 mm',
      hot: '☀ Chaud et sec',
      calm: '≈ Journée douce',
    },
    undo: '↶ Annuler',
    clearGhost: 'Masquer avant/après',
  },
  story: {
    notStartedLead: 'Les indices n’ont pas encore démarré.',
    notStartedOn: (day: string) =>
      `Ils démarrent le ${day}, le lendemain des trois premiers jours de suite à 12 °C ou plus.`,
    notStartedNever:
      'Cette saison n’a jamais eu trois jours de suite à 12 °C ou plus\u00a0: les indices ne démarrent donc jamais.',
    rainLead: (mm: string) => `${mm} mm de pluie.`,
    litterWetter: (d: string) => `La litière s’est humidifiée (${d} ICL). `,
    litterLittle: 'Trop peu pour vraiment humidifier la litière. ',
    duffTook: (d: string) => `L’humus en a absorbé un peu (${d} IH). `,
    duffBarely: 'L’humus l’a à peine remarqué. ',
    duffIgnores: 'Moins de 1,5 mm\u00a0: l’humus n’en tient pas compte. ',
    deepRecovered: (d: string) => `La couche profonde a regagné de l’humidité (IS −${d}).`,
    deepBarely: 'La couche profonde a à peine changé.',
    deepIgnores: 'Moins de 2,8 mm\u00a0: la couche profonde n’en tient pas compte.',
    lagLitter: 'Litière',
    lagDuff: 'Humus',
    lagDeep: 'Profonde',
    lagBarely: 'presque aucun changement',
    lagBack: (n: number) =>
      `de retour au niveau d’avant la pluie après ${n} jour${n === 1 ? '' : 's'}`,
    lagNever: 'encore sous le niveau d’avant la pluie à la fin de la saison',
    dryLead: 'Journée sèche.',
    dry: (a: string, b: string, c: string) =>
      ` Litière ${a} ICL, humus ${b} IH, couche profonde ${c} IS.`,
    startToday:
      'Les indices démarrent aujourd’hui avec les valeurs printanières habituelles\u00a0: ICL 85, IH 6, IS 15.',
    classMoved: (a: string, b: string) =>
      `La classe d’IFM est passée ${/^[AEÉIOU]/.test(a) ? 'd’' : 'de '}${a} à ${b}.`,
    ghostMoved: (a: string, b: string) =>
      `Votre dernier changement a fait passer l’IFM de ce jour de ${a} à ${b}.`,
  },
  codes: {
    spark: 'Une étincelle prendrait-elle?',
    burn: 'Si un feu brûle déjà',
    all: 'Ensemble',
    help: 'Les citations viennent de la description de la Méthode canadienne de l’indice Forêt-Météo par RNCan. Les jauges sont à l’échelle de cette page, pas des classes officielles. Les couleurs de l’IFM suivent les classes de danger générales; chaque région fixe les siennes.',
    info: {
      ffmc: [
        'ICL',
        'Indice du combustible léger',
        'Un indicateur de la probabilité d’allumage par une étincelle ou une braise.',
      ],
      dmc: [
        'IH',
        'Indice de l’humus',
        'Utilisé principalement pour évaluer la probabilité d’allumage par la foudre.',
      ],
      isi: [
        'IPI',
        'Indice de propagation initiale',
        'Une valeur numérique de la vitesse prévue de propagation du feu dans un peuplement de pins (type de combustible).',
      ],
      bui: [
        'ICD',
        'Indice du combustible disponible',
        'Une valeur numérique de la quantité totale de combustible disponible.',
      ],
      dc: [
        'IS',
        'Indice de sécheresse',
        'Utilisé principalement pour indiquer les effets saisonniers des sécheresses sur les combustibles forestiers et la probabilité de combustion couvante dans les épaisses couches organiques et les grosses billes de surface.',
      ],
      fwi: [
        'IFM',
        'Indice Forêt-Météo',
        'Une valeur numérique de l’intensité du feu par rapport à un feu qui se propage dans une forêt de pins.',
      ],
    },
    vsDayBefore: (d: string) => `${d} depuis la veille`,
    was: (v: string) => `était à ${v} avant votre changement`,
    quote: (q: string) => `« ${q} »`,
    noneOn: (day: string) => `Pas d’indices le ${day}. `,
    startOn: (day: string) => `Ils démarrent le ${day}.`,
    never: 'Ils ne démarrent jamais cette saison.',
  },
}
