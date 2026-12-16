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
  lang: { other: 'en', button: 'EN', title: 'Show this page in English', label: 'EN, English' },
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
      try: 'Essayer',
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
    labTitle: 'Remettre le vent, l’ICL et l’ICD de ce jour',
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
        'Cette page n’a pas pu joindre le service météo en direct. Vérifiez votre connexion et réessayez. Les saisons intégrées ci-dessous fonctionnent quand même.',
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
  lab: {
    canvasLabel:
      'Versant en voxels montrant la zone brûlée et le front de flammes après la durée choisie. Faites glisser pour tourner.',
    canvasKeys: 'Flèches : tourner et incliner ; + et - : zoom.',
    clockSmall: 'Temps depuis l’allumage',
    tagSmall: 'L’image montre',
    tagDay: 'Un nouveau feu, météo de ce jour',
    tagEdited: 'Un nouveau feu, votre météo modifiée',
    scaleSmall: 'Taille du terrain · glisser pour tourner',
    out: {
      ros: 'Propagation du front',
      hfi: 'Intensité',
      ft: 'Type de feu',
      size: 'Taille actuelle',
    },
    noGl: 'La vue 3D a besoin de WebGL, que ce navigateur a désactivé. Les chiffres fonctionnent quand même.',
    noLib:
      'La vue 3D n’a pas pu charger sa bibliothèque graphique depuis Internet. Les chiffres fonctionnent quand même.',
    grow: '▶ Voir grandir',
    pause: '❚❚ Pause',
    fuels: {
      C1: 'C-1 Pessière à lichens',
      C2: 'C-2 Pessière boréale',
      C3: 'C-3 Pins gris ou pins tordus latifoliés matures',
      C4: 'C-4 Jeunes pins gris ou pins tordus latifoliés',
      C5: 'C-5 Pins rouges et pins blancs',
      C6: 'C-6 Plantation de conifères',
      C7: 'C-7 Pins ponderosa et douglas verts',
      D1: 'D-1 Peupliers faux-trembles, sans feuilles',
      M1: 'M-1 Forêt boréale mixte, sans feuilles',
      M2: 'M-2 Forêt boréale mixte, avec feuilles',
      O1a: 'O-1a Herbes aplaties',
      O1b: 'O-1b Herbes mortes sur pied',
      S1: 'S-1 Rémanents de pins gris ou de pins tordus latifoliés',
      S2: 'S-2 Rémanents d’épinettes blanches et de sapins baumiers',
      S3: 'S-3 Rémanents de thuyas, de pruches et de douglas verts côtiers',
    },
    fireTypes: { S: 'Surface', I: 'Cimes intermittent', C: 'Cimes continu' },
    ros: (v: number) => `${v.toFixed(1).replace('.', ',')} m/min`,
    hfi: (v: number) => `${Math.round(v).toLocaleString('fr-CA')} kW/m`,
    // the legacy French copy puts a non-breaking space before the per cent sign here
    ft: (name: string, cfb: number | null) =>
      cfb === null ? name : `${name} ${Math.round(cfb * 100)}\u00a0%`,
    dist: (m: number) =>
      m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2).replace('.', ',')} km`,
    size: (length: string, width: string) => `${length} × ${width}`,
    clock: (et: number, ha: number) => `${et} min · ${ha.toFixed(1).replace('.', ',')} ha`,
    scale: (d: string) => `${d} de côté`,
    minutes: (et: number) => `${et} min`,
    percent: (v: number) => `${v} %`,
    windSpeed: (v: number) => `${Math.round(v)} km/h`,
    windDir: (wd: number) => {
      const a = Math.abs(wd)
      return a === 0
        ? 'vers l’amont'
        : a === 180
          ? 'vers l’aval'
          : a === 90
            ? 'en travers de la pente'
            : `${a}° de l’amont`
    },
    srcCustom: 'personnalisé',
    srcFrom: (day: string) => `du ${day}`,
    setup: {
      where: 'Où est le feu',
      fuel: 'Type de combustible',
      pc: 'Proportion de conifères',
      cur: 'Degré de dessèchement des herbes',
      ps: 'Pente',
      weather: 'Météo au feu',
      weatherHelp:
        'Ces valeurs partent du jour choisi. Déplacez un curseur pour essayer votre propre valeur.',
      ws: 'Vitesse du vent',
      wd: 'Le vent souffle',
      ffmc: 'ICL (combustible léger)',
      bui: 'ICD (combustible disponible)',
      useDay: '↺ Reprendre les valeurs du jour choisi',
      time: 'Durée',
      et: 'Temps depuis l’allumage',
      help: 'La Méthode PCI suppose le même combustible, la même pente et la même météo tout autour d’un feu allumé en un point, et le fait grandir en ellipse. Les vrais feux rencontrent des combustibles, un relief et une météo qui changent. Suivre cela demande un modèle de croissance des feux, ce que cette page ne tente pas de faire. La teneur en eau du feuillage est calculée pour un site boréal à 55° N, 115° O, 600 m.',
    },
    compare: {
      heading: 'Tous les combustibles le jour choisi',
      help: 'Propagation du front sur terrain plat avec le vent du réglage du feu. Cliquez sur un combustible pour le charger dans le labo 3D.',
      key: { S: 'Surface', I: 'Cimes intermittent', C: 'Cimes continu' },
    },
  },
  try: {
    heading: 'Que se passerait-il?',
    count: (n: number, total: number) => `${n} sur ${total}`,
    guess: 'Choisissez une réponse, puis la page fait le calcul.',
    found: 'Ce qui se passe',
    yours: 'Votre réponse',
    right: 'C’est bien ce qui se passe.',
    wrong: 'Pas cette fois.',
    next: 'Question suivante',
    again: 'Recommencer',
    note: 'Votre saison et vos réglages reviennent quand vous quittez cet onglet.',
    sourceFbp: 'Source : Méthode de prévision du comportement des incendies (PCI)',
    sourceFwi: 'Source : Méthode de l’indice Forêt-Météo (IFM)',
    ha: (v: number) => `${v.toFixed(0)} ha`,
    q: {
      aspen: {
        now: (ros: string) => `Ce feu brûle dans l’épinette boréale. Son front avance à ${ros}.`,
        ask: 'Même jour, même vent, même pente. À quelle vitesse avancerait-il dans le peuplier sans feuilles?',
        options: [
          'À peu près aussi vite',
          'Environ deux fois moins vite',
          'Plus de quatre fois moins vite',
        ],
        bars: ['Épinette boréale', 'Peuplier sans feuilles'],
        why: (crown: string) =>
          `Le feu d’épinette grimpe dans les arbres et brûle ${crown} des cimes. Le feu de peuplier reste au sol.`,
      },
      wind: {
        now: (ros: string) => `Le vent est léger et le front avance à ${ros}.`,
        ask: 'Le vent double. Que fait le front?',
        options: [
          'Presque rien ne change',
          'Il va environ deux fois plus vite',
          'Il va cinq fois plus vite',
        ],
        bars: ['Ce vent', 'Vent doublé'],
        why: () =>
          'Ici, un vent doublé donne une vitesse environ doublée. Le lien n’est pas toujours aussi simple : il change avec le combustible et sa sécheresse.',
      },
      downhill: {
        now: (ros: string) =>
          `Le vent souffle vers le haut de la pente et le front avance à ${ros}.`,
        ask: 'Le même vent tourne et souffle vers le bas. Que fait le front?',
        options: ['Il accélère', 'Il va environ deux fois moins vite', 'Il s’arrête presque'],
        bars: ['Vent montant', 'Vent descendant'],
        why: () =>
          'Un feu monte une pente plus facilement qu’il ne la descend. Le vent et la pente tirent maintenant en sens contraire.',
      },
      time: {
        now: (area: string) => `Après une heure, ce feu couvre ${area}.`,
        ask: 'Rien d’autre ne change. Quelle est sa taille après deux heures?',
        options: [
          'Environ deux fois plus grand',
          'Environ cinq fois plus grand',
          'Environ vingt fois plus grand',
        ],
        bars: ['Après 1 heure', 'Après 2 heures'],
        why: () =>
          'Le feu s’allonge et s’élargit en même temps, et un nouveau feu met du temps à atteindre sa pleine vitesse. Deux fois plus de temps donne donc bien plus que deux fois la superficie.',
      },
      grass: {
        now: (hfi: string) => `Le feu d’épinette dégage ${hfi} le long de son front.`,
        ask: 'Dans l’herbe sèche sur pied, le front avance un peu plus vite. Quelle est son intensité?',
        options: ['Plus forte', 'À peu près la même', 'Environ dix fois plus faible'],
        bars: ['Épinette boréale', 'Herbe sur pied'],
        why: () =>
          'L’herbe brûle vite, mais il y en a peu. L’intensité dépend de la quantité de combustible qui brûle autant que de la vitesse du front.',
      },
      rain: {
        now: (fwi: string, cls: string) =>
          `L’indice Forêt-Météo (IFM) du jour est de ${fwi} : ${cls}.`,
        ask: 'Donnez plutôt 10 mm de pluie à cette journée. Où se retrouve l’IFM?',
        options: ['Toujours Très élevé', 'Élevé', 'Modéré ou moins'],
        bars: ['Tel quel', 'Avec 10 mm de pluie'],
        why: () =>
          'La pluie mouille la litière et l’humus. Le feu se propagerait moins vite et aurait moins de combustible à brûler.',
      },
      deep: {
        now: (dc: string) =>
          `L’indice de sécheresse (IS) est de ${dc}. Il suit la couche profonde et compacte; plus il est élevé, plus elle est sèche.`,
        ask: 'Après ces 10 mm de pluie, de combien baisse l’IS?',
        options: ['Presque jusqu’à zéro', 'D’environ la moitié', 'D’environ un dixième'],
        bars: ['Tel quel', 'Avec 10 mm de pluie'],
        why: () =>
          'Une seule journée de pluie atteint à peine la couche profonde. La surface peut être humide alors que le feu couve encore en dessous.',
      },
      drizzle: {
        now: () =>
          'Trois couches peuvent sécher : la litière en surface, l’humus en dessous et la couche profonde.',
        ask: 'Il ne tombe que 1 mm de pluie. Quelles couches sont plus humides que lors d’une journée sans pluie?',
        options: ['Seulement la litière', 'La litière et l’humus', 'Les trois'],
        bars: ['Litière (ICL), sans pluie', 'Litière (ICL), 1 mm'],
        why: () =>
          'L’humus ignore une pluie de moins de 1,5 mm, et la couche profonde, une pluie de moins de 2,8 mm. Seule la litière réagit.',
      },
      gust: {
        now: (fwi: string) => `L’IFM du jour est de ${fwi}.`,
        ask: 'Doublez le vent sans rien changer d’autre. Que fait l’IFM?',
        options: ['Presque rien', 'Il monte d’environ la moitié', 'Il triple'],
        bars: ['Tel quel', 'Vent doublé'],
        why: () =>
          'Le vent change à peine la sécheresse du combustible. Il fait monter l’IFM parce qu’un feu se propagerait plus vite.',
      },
      recover: {
        now: (dc: string) => `La veille, l’indice de sécheresse était de ${dc}.`,
        ask: 'Un orage apporte 25 mm de pluie. Combien de temps faut-il pour que la couche profonde redevienne aussi sèche?',
        options: ['Environ une semaine', 'Environ deux semaines', 'Plus d’un mois'],
        bars: ['IS la veille', 'IS après l’orage'],
        why: (days: string) =>
          `Il faut ${days} jours cette saison-là. La couche profonde change lentement, dans les deux sens.`,
      },
    },
  },
}
