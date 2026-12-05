// French strings for What drives what, loaded with the mode (not in the first load).
// Sliced from legacy/index.html by a script, not retyped: keep them byte-for-byte (non-breaking spaces).
import type {
  DAMP,
  BuiFacts,
  DryFacts,
  FuelFacts,
  FuelType,
  FwiFacts,
  RainFacts,
  WindFacts,
} from '../engine/explore.ts'

const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',')
const x2 = (v: number): string => '×' + (Math.round(v * 100) / 100).toFixed(2).replace('.', ',')
const dn = (v: number): string => String(v).replace('.', ',')

export const exploreFr = {
  f1,
  spec: {
    ws: { label: 'Vitesse du vent', fmt: (v: number): string => v + ' km/h' },
    ffmc: { label: 'ICL', fmt: (v: number): string => f1(v) },
    dmc: { label: 'IH', fmt: (v: number): string => String(Math.round(v)) },
    dc: { label: 'IS', fmt: (v: number): string => String(Math.round(v)) },
    isi: { label: 'IPI', fmt: (v: number): string => f1(v) },
    bui: { label: 'ICD', fmt: (v: number): string => String(Math.round(v)) },
    rain: { label: 'Pluie en un jour', fmt: (v: number): string => f1(v) + ' mm' },
  },
  topics: {
    wind: {
      q: 'À quel point le vent fait-il monter l’IPI?',
      s: 'IPI selon le vent, pour quelques valeurs d’ICL',
      hint: 'Chaque ligne grise est une valeur d’ICL. La ligne orange est la vôtre.',
      ylab: 'IPI',
      readSub: '',
      keyLab: '',
      read: (n: WindFacts): [string, string | number] => ['IPI', f1(n.isi)],
      ins: (n: WindFacts): string[] => {
        const w = n.w
        return [
          'À un ICL de ' +
            f1(n.ffmc) +
            ', faire passer le vent de ' +
            w +
            ' à ' +
            (w + 10) +
            ' km/h multiplie l’IPI par ' +
            x2(n.mult) +
            '. Dans cette équation, chaque tranche de 10 km/h de plus donne le même multiplicateur : la courbe devient donc de plus en plus raide.',
          'Le vent sert à deux endroits : l’IPI tout de suite, et le séchage de l’ICL du lendemain. L’IH, l’IS et l’ICD ne l’utilisent jamais.',
        ]
      },
    },
    dry: {
      q: 'À quel point la sécheresse de la litière fait-elle monter l’IPI?',
      s: 'IPI selon l’ICL, pour quelques vitesses de vent',
      hint: 'Chaque ligne grise est une vitesse de vent. La ligne orange est la vôtre.',
      ylab: 'IPI',
      readSub: '',
      keyLab: '',
      read: (n: DryFacts): [string, string | number] => ['IPI', f1(n.isi)],
      ins: (n: DryFacts): string[] => {
        const f = n.f,
          m = n.m
        return [
          'ICL ' +
            f1(n.ffmc) +
            ' correspond à environ ' +
            Math.round(m) +
            ' % d’humidité dans la litière fine (masse d’eau sur masse sèche).',
          'À ' +
            n.ws +
            ' km/h, passer d’un ICL de 80 à 85 multiplie l’IPI par ' +
            x2(n.m80) +
            '; de 90 à 95, c’est ' +
            x2(n.m90) +
            '.' +
            (Math.abs(f - 80) > 0.1 && Math.abs(f - 90) > 0.1
              ? ' De ' + f1(f) + ' à ' + f1(f + 5) + ' : ' + x2(n.mf) + '.'
              : ''),
        ]
      },
    },
    rain: {
      q: 'Combien de pluie faut-il à chaque couche?',
      s: 'l’indice du lendemain, comparé au même jour sans pluie',
      hint: (DAMP: DAMPType): string =>
        'Les lignes montrent de combien chaque indice est plus bas le lendemain que si la journée avait été sèche. La journée est fraîche et humide : ' +
        DAMP.T +
        ' °C, ' +
        DAMP.H +
        ' % HR, ' +
        DAMP.W +
        ' km/h, en juin.',
      ylab: '% plus bas qu’un jour sec',
      readSub: 'ICL / IH / IS',
      keyLab: '',
      read: (n: RainFacts): [string, string | number] => [
        'baisse',
        Math.round(n.ffmc) + ' / ' + Math.round(n.dmc) + ' / ' + Math.round(n.dc) + ' %',
      ],
      ins: (n: RainFacts): string[] => [
        'Après ' +
          f1(n.rain) +
          ' mm, l’ICL du lendemain est ' +
          Math.round(n.ffmc) +
          ' % plus bas que sans pluie, l’IH ' +
          Math.round(n.dmc) +
          ' % plus bas et l’IS ' +
          Math.round(n.dc) +
          ' % plus bas.',
        'Les équations ne comptent que la pluie au-delà de 0,5 mm pour l’ICL, de 1,5 mm pour l’IH et de 2,8 mm pour l’IS. C’est la marche au début de chaque ligne.',
      ],
    },
    bui: {
      q: 'Comment l’IH et l’IS forment-ils l’ICD?',
      s: 'ICD pour chaque combinaison d’IH et d’IS',
      hint: 'Chaque carré est une paire IH et IS. Cliquez sur la carte pour déplacer le repère.',
      ylab: '',
      readSub: '',
      keyLab: 'ICD',
      read: (n: BuiFacts): [string, string | number] => ['ICD', Math.round(n.bui)],
      ins: (n: BuiFacts): string[] => {
        const d = n.d,
          c = n.c
        return [
          'Doubler l’IH (' +
            Math.round(d) +
            ' → ' +
            Math.round(2 * d) +
            ') donne un ICD ' +
            x2(n.md) +
            '. Doubler l’IS (' +
            Math.round(c) +
            ' → ' +
            Math.round(2 * c) +
            ') donne ' +
            x2(n.mc) +
            '.',
          'RNCan décrit l’ICD comme une valeur de la quantité totale de combustible disponible; il combine l’IH et l’IS.',
        ]
      },
    },
    fwi: {
      q: 'Comment l’IPI et l’ICD forment-ils l’IFM?',
      s: 'IFM pour chaque combinaison d’IPI et d’ICD, coloré selon la classe de danger',
      hint: 'Chaque carré est une paire IPI et ICD, colorée selon les classes de danger générales de l’IFM.',
      ylab: '',
      readSub: '',
      keyLab: 'IFM',
      read: (n: FwiFacts, classes: readonly string[]): [string, string | number] => {
        const v = n.fwi
        return ['IFM', f1(v) + ' ' + classes[n.cls]]
      },
      ins: (n: FwiFacts, _classes: readonly string[]): string[] => {
        return [
          'À partir d’ici, +20 % d’IPI donne un IFM ' +
            x2(n.mi) +
            ' et +20 % d’ICD donne ' +
            x2(n.mb) +
            '.',
          'L’IPI indique la vitesse à laquelle un feu se propagerait et l’ICD la quantité de combustible qu’il pourrait brûler. L’IFM les combine en une seule cote d’intensité.',
        ]
      },
    },
    fuel: {
      q: 'Le vent compte-t-il autant dans chaque combustible?',
      s: 'Propagation du front (PCI) sur terrain plat, selon la vitesse du vent',
      hint: 'Sept types de combustibles courants en gris, votre choix en orange. La forêt mixte utilise 50 % de conifères, les herbes 80 % de dessèchement.',
      ylab: 'm/min',
      readSub: '',
      keyLab: '',
      read: (n: FuelFacts, name: (f: FuelType) => string): [string, string | number] => [
        name(n.fuel),
        f1(n.ros) + ' m/min',
      ],
      ins: (n: FuelFacts, name: (f: FuelType) => string): string[] => {
        return [
          'À ' +
            n.ws +
            ' km/h : le plus rapide ici est ' +
            name(n.fast) +
            ' à ' +
            f1(n.fastRos) +
            ' m/min, le plus lent ' +
            name(n.slow) +
            ' à ' +
            f1(n.slowRos) +
            ' m/min.',
          name(n.fuel) +
            ' : ' +
            f1(n.ros) +
            ' m/min, ' +
            { S: 'feu de surface', I: 'feu de cimes intermittent', C: 'feu de cimes continu' }[
              n.ft
            ] +
            (n.ws >= 10
              ? '. Les 10 derniers km/h de vent ont multiplié sa propagation par ' +
                x2(n.last) +
                '.'
              : '.'),
        ]
      },
    },
  },
  ffmcLine: (v: number, mine: boolean): string => 'ICL ' + (mine ? f1(v) : v),
  wsLine: (w: number): string => w + ' km/h',
  codes: { ffmc: 'ICL', dmc: 'IH', dc: 'IS' },
  ft: { S: 'feu de surface', I: 'feu de cimes intermittent', C: 'feu de cimes continu' },
  fuelLabel: 'Votre type de combustible',
  dayBefore: ' la veille',
  upSide: ' (axe vertical)',
  sweep: '▶ Balayer',
  stop: '■ Arrêter',
  sweepAria: (label: string): string => 'Balayer : ' + label + ', du plus bas au plus haut',
  load: (day: string): string => 'Valeurs du ' + day + ' (Saison)',
  xUnit: { ws: ' (km/h)', rain: ' (mm)' },
  heatAxes: { x: ' (horizontal)', y: ' (vertical)' },
  vline: (l: string, v: number): string => l + ' ' + dn(v) + ' mm',
  keyClass: (name: string): string => name.replace('Très élevé', 'T. élevé'),
  result: 'Résultat',
  chartLabel: 'Graphique en direct pour la question choisie',
  pane: {
    pick: 'Choisir une question',
    try: 'Essayez',
    load: 'Valeurs du jour de la saison',
    sweep: '▶ Balayer',
    help: 'Chaque courbe et chaque chiffre sont calculés en direct avec les mêmes équations cffdrs_ts que les deux autres modes. Les phrases sous le graphique sont de l’arithmétique sur ces équations, pas de nouveaux résultats. Les couleurs de l’IFM suivent les classes de danger générales; chaque région fixe les siennes.',
  },
}

type DAMPType = typeof DAMP
