// « Que se passerait-il? » : textes français (#44), chargés avec l’onglet Essayer.
import type { TryStrings } from './try.en.ts'

export const tryFr: TryStrings = {
  heading: 'Que se passerait-il?',
  count: (n: number, total: number) => `${n} sur ${total}`,
  guess: 'Choisissez une réponse, puis la page fait le calcul.',
  found: 'Ce qui se passe',
  yours: 'Votre réponse',
  right: 'C’est bien ce qui se passe.',
  wrong: 'Le résultat est différent.',
  next: 'Question suivante',
  again: 'Recommencer',
  lesson: 'Nouveau sujet pour vous? Suivez la leçon de 10 minutes',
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
      now: (ros: string) => `Le vent souffle vers le haut de la pente et le front avance à ${ros}.`,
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
}
