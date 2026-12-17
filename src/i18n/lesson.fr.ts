// La leçon de 10 minutes (#50), en français. Les chiffres viennent du moteur de calcul.
import type { LessonStrings } from './lesson.en.ts'

export const lessonFr: LessonStrings = {
  heading: 'Le danger d’incendie en 10 minutes',
  leave: 'Quitter',
  count: (n: number, total: number, mode: string) => `Étape ${n} sur ${total} · avec ${mode}`,
  back: 'Retour',
  next: 'Étape suivante',
  finish: 'Terminer',
  steps: 'Toutes les étapes',
  note: 'Un outil d’apprentissage, pas un certificat. Pour les feux près de chez vous, consultez votre province ou territoire. Votre saison et vos réglages reviennent quand vous quittez.',
  number: {
    title: 'Ce que dit le chiffre',
    text: (day: string, fwi: string, cls: string) =>
      `Le ${day}, l’indice Forêt-Météo (IFM) est de ${fwi} : ${cls}. Il dit avec quelle force un feu pourrait brûler s’il s’en déclarait un.`,
    more: 'Il ne dit pas qu’un feu va se déclarer. L’image montre un feu seulement pour rendre le chiffre plus facile à voir.',
    act: 'Passez d’un jour à l’autre et regardez l’image :',
  },
  layers: {
    title: 'Pourquoi il est élevé',
    text: 'Le parterre forestier sèche en trois couches, à trois vitesses. Chacune a son indice, et plus il est élevé, plus c’est sec.',
    act: 'Choisissez une couche pour voir toute sa saison sur la ligne du temps :',
    ffmc: 'Litière en surface : heures ou jours',
    dmc: 'Humus dessous : environ deux semaines',
    dc: 'Couche profonde : environ sept semaines',
    more: 'Un jour de pluie peut calmer la surface pendant que la couche profonde reste sèche. L’IFM réunit les couches et le vent.',
  },
  limits: {
    title: (cls: string) => `Ce que « ${cls} » ne dit pas`,
    text: 'Une classe de danger résume la météo, celle du jour et des semaines d’avant, en un ou deux mots.',
    says: 'Elle vous dit',
    saysList: [
      'À quel point la météo a asséché le parterre forestier',
      'Avec quelle force un feu pourrait brûler dans une forêt de pins type',
    ],
    not: 'Elle ne vous dit pas',
    notList: [
      'Si un feu va se déclarer',
      'Ce qui pousse près de chez vous : l’épinette, le peuplier et l’herbe brûlent différemment',
      'Si vous devez partir. Seules vos autorités locales peuvent le dire',
    ],
    more: 'Chaque organisme fixe ses propres limites de classe. Le même chiffre peut donc porter un autre nom chez le voisin.',
  },
  forest: {
    title: 'Même jour, autre forêt',
    more: 'La classe de danger était la même pour les deux feux. C’est la forêt qui a fait la différence.',
  },
  night: {
    title: 'Ce qui change la nuit',
    text: 'L’air plus frais et plus humide ralentit la plupart des feux la nuit. Certaines nuits, non. La ligne bleue montre le nouvel indice FWI2025, calculé pour chaque heure.',
    act: 'Voyez une nuit de chaque sorte :',
    calm: 'Une nuit qui se calme',
    busy: 'Une nuit qui reste active',
    hours: (late: string, night: string) => `${late} à 17 h, ${night} à 2 h`,
    more: 'Donc « ça va se calmer cette nuit » est souvent vrai, mais pas toujours.',
    failed:
      'La météo horaire n’a pas pu être chargée. Les deux nuits ne peuvent donc pas être montrées.',
  },
}
