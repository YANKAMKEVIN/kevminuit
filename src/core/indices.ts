import type { Drapeau, EtatJeu, ObjetId } from './types';

/**
 * Système d'indices progressifs.
 * Les objectifs suivent l'ordre d'une partie type ; l'indice porte sur le premier objectif non atteint.
 * Chaque nouvel indice demandé sur le même objectif est plus explicite, jusqu'à la solution.
 */
export interface Objectif {
  id: string;
  fait: (e: EtatJeu) => boolean;
  indices: readonly string[];
}

const d = (x: Drapeau) => (e: EtatJeu) => e.drapeaux.includes(x);
const aOuA = (x: Drapeau, o: ObjetId) => (e: EtatJeu) => e.drapeaux.includes(x) || e.inventaire.includes(o);

export const OBJECTIFS: readonly Objectif[] = [
  { id: 'lettre', fait: d('lettre_lue'), indices: ['Une lettre attend sur le bureau de Célestine. Lisez-la.'] },
  {
    id: 'tiroir',
    fait: d('tiroir_ouvert'),
    indices: [
      'Le tiroir du bureau est fermé par un cadenas à quatre chiffres. La lettre de Célestine parle de la pendule.',
      'Regardez l’heure à laquelle la pendule s’est arrêtée.',
      'La pendule indique 10 h 40 : le code du tiroir est 1040.',
    ],
  },
  {
    id: 'pendule',
    fait: d('pendule_ouverte'),
    indices: ['Une clé de remontage… et une pendule arrêtée.', 'Sélectionnez la clé de remontage, puis touchez la pendule.'],
  },
  {
    id: 'bougie',
    fait: aOuA('suie_revelee', 'bougie_allumee'),
    indices: [
      'Il y a une bougie sur le manteau de la cheminée, et vous avez des allumettes.',
      'Prenez la bougie, puis combinez-la avec les allumettes dans votre inventaire (touchez l’une, puis l’autre).',
    ],
  },
  {
    id: 'suie',
    fait: d('suie_revelee'),
    indices: ['Quelque chose est gravé au fond de la cheminée, dans le noir.', 'Utilisez la bougie allumée sur la cheminée.'],
  },
  {
    id: 'annee',
    fait: d('annee_lue'),
    indices: [
      'Le tableau de la comète porte une date presque effacée.',
      'Les chiffres sont minuscules : utilisez la loupe sur le tableau.',
    ],
  },
  {
    id: 'coffret',
    fait: d('coffret_ouvert'),
    indices: [
      'La suie de la cheminée dit que le coffret s’ouvre sur l’année de naissance de Célestine, l’année de la comète.',
      'Le tableau, vu à la loupe, date la Grande Comète de 1835. Code du coffret : 1835.',
    ],
  },
  {
    id: 'porte_atelier',
    fait: d('porte_atelier_ouverte'),
    indices: ['Vous avez la clé de l’atelier : utilisez-la sur la porte.'],
  },
  { id: 'tournevis', fait: d('tournevis_pris'), indices: ['L’établi de l’atelier est encombré d’outils. Fouillez-le.'] },
  {
    id: 'globe',
    fait: d('globe_ouvert'),
    indices: [
      'Un objet du cabinet est fermé par quatre vis minuscules.',
      'Retournez au cabinet et utilisez le tournevis sur le globe céleste.',
    ],
  },
  { id: 'burette', fait: d('burette_prise'), indices: ['Quelque chose se cache derrière la lampe, sur l’étagère de l’atelier.'] },
  {
    id: 'etau',
    fait: d('etau_desserre'),
    indices: ['L’étau est grippé par la rouille.', 'Utilisez la burette d’huile sur l’étau.'],
  },
  {
    id: 'engrenages',
    fait: d('engrenages_poses'),
    indices: [
      'Avec le petit rouage de la pendule et le rouage moyen de l’étau, ouvrez le panneau d’engrenages.',
      'Deux rouages s’entraînent quand ils se touchent juste, sans se chevaucher ni laisser d’espace.',
      'Posez, dans l’ordre depuis le moteur : le grand rouage, le petit, puis le moyen.',
    ],
  },
  {
    id: 'porte_serre',
    fait: d('porte_serre_ouverte'),
    indices: ['Le hibou vous a donné la clé de la serre : utilisez-la sur la porte vitrée.'],
  },
  {
    id: 'pot',
    fait: d('pot_arrose'),
    indices: [
      'Le grand pot a soif.',
      'Prenez l’arrosoir près de la porte, remplissez-le à la fontaine, puis arrosez le grand pot.',
    ],
  },
  {
    id: 'miroirs',
    fait: d('miroirs_alignes'),
    indices: [
      'La fleur de lune ne s’ouvre qu’à la lumière de la lune. Le banc de miroirs peut la lui apporter.',
      'Suivez le rayon depuis la verrière : chaque miroir le renvoie à angle droit. Il doit éviter les pots et les piliers.',
      'Dans l’ordre où le rayon les rencontre : « \\ », « / », « \\ », « / », puis « \\ ».',
    ],
  },
  { id: 'etoile', fait: aOuA('etoile_prise', 'etoile_cuivre'), indices: ['La fleur de lune est ouverte : regardez en son cœur.'] },
  {
    id: 'trappe',
    fait: d('trappe_ouverte'),
    indices: [
      'La trappe du plafond attend quatre constellations. La carte du ciel trouvée dans le pot vous guidera.',
      'Examinez la carte du ciel dans votre inventaire : la traîne de la comète traverse quatre constellations, dans un ordre précis.',
      'La comète passe par le Dragon, la Lyre, le Cygne, puis l’Aigle.',
    ],
  },
  {
    id: 'telescope',
    fait: d('telescope_repare'),
    indices: ['Il manque une lentille au télescope. Elle était dans le globe du cabinet.', 'Utilisez la lentille sur le télescope.'],
  },
  {
    id: 'soleil',
    fait: d('soleil_pose'),
    indices: ['Le centre du planétaire a la forme d’une étoile.', 'Posez l’étoile de cuivre sur le planétaire.'],
  },
  {
    id: 'planetaire',
    fait: d('planetaire_aligne'),
    indices: [
      'Le télescope montre la position des planètes la nuit de la comète. Reproduisez-la sur le planétaire.',
      'Attention : chaque anneau entraîne aussi l’anneau suivant. Réglez Mercure d’abord, puis Vénus, la Terre et Mars.',
      'Mercure en bas à droite, Vénus à gauche, la Terre en haut à droite, Mars en bas.',
    ],
  },
];

export interface Indice {
  objectif: string;
  niveau: number;
  texte: string;
  dernier: boolean;
}

export function objectifCourant(e: EtatJeu): Objectif | undefined {
  return OBJECTIFS.find((o) => !o.fait(e));
}

export function indiceCourant(e: EtatJeu): Indice {
  const o = objectifCourant(e);
  if (!o) return { objectif: 'fin', niveau: 0, texte: 'La coupole est ouverte : vous avez réussi !', dernier: true };
  const deja = e.indicesVus.filter((x) => x === o.id).length;
  const niveau = Math.min(deja, o.indices.length - 1);
  return { objectif: o.id, niveau, texte: o.indices[niveau]!, dernier: niveau === o.indices.length - 1 };
}

/** Progression globale, de 0 à 1, pour la jauge de l'interface. */
export function progression(e: EtatJeu): number {
  return OBJECTIFS.filter((o) => o.fait(e)).length / OBJECTIFS.length;
}
