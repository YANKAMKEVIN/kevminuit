import type { ObjetId } from './types';

export interface DefObjet {
  nom: string;
  description: string;
  /** Vue en gros plan ouverte quand on examine l'objet. */
  vue?: 'carte_ciel';
}

export const CATALOGUE: Readonly<Record<ObjetId, DefObjet>> = {
  loupe: { nom: 'Loupe', description: "Une loupe d'horloger cerclée de laiton. Elle grossit les détails les plus fins." },
  allumettes: { nom: 'Allumettes', description: 'Une boîte d’allumettes suédoises. Il en reste trois.' },
  cle_remontage: { nom: 'Clé de remontage', description: 'Une clé carrée à papillon, comme celles qui remontent les grandes pendules.' },
  bougie: { nom: 'Bougie', description: 'Une bougie de cire d’abeille dans son bougeoir. Éteinte.' },
  bougie_allumee: { nom: 'Bougie allumée', description: 'La flamme danse et éclaire les recoins sombres.' },
  petit_rouage: { nom: 'Petit rouage', description: 'Un rouage de laiton, petit et finement denté.' },
  cle_atelier: { nom: "Clé de l'atelier", description: 'Une lourde clé étiquetée « Atelier ».' },
  tournevis: { nom: 'Tournevis', description: "Un tournevis d'horloger à manche de buis." },
  lentille: { nom: 'Lentille', description: 'Une lentille de verre taillé, parfaitement polie. Un oculaire de télescope ?' },
  burette: { nom: "Burette d'huile", description: "Une burette d'huile fine pour mécanismes." },
  rouage_moyen: { nom: 'Rouage moyen', description: 'Un rouage d’acier de taille moyenne, encore luisant d’huile.' },
  cle_serre: { nom: 'Clé de la serre', description: 'Une clé de fer forgé, ornée d’une feuille de vigne.' },
  arrosoir: { nom: 'Arrosoir', description: 'Un arrosoir de cuivre cabossé. Vide.' },
  arrosoir_plein: { nom: 'Arrosoir plein', description: 'Un arrosoir de cuivre rempli d’eau claire.' },
  carte_ciel: { nom: 'Carte du ciel', description: 'Une carte céleste annotée de la main de Célestine.', vue: 'carte_ciel' },
  etoile_cuivre: { nom: 'Étoile de cuivre', description: 'Une étoile de cuivre rouge, tiède comme si elle avait gardé la lumière de la lune.' },
};

export interface Recette {
  a: ObjetId;
  b: ObjetId;
  donne: ObjetId;
  message: string;
}

/** Combinaisons d'objets dans l'inventaire (l'ordre des deux objets est indifférent). */
export const RECETTES: readonly Recette[] = [
  { a: 'allumettes', b: 'bougie', donne: 'bougie_allumee', message: 'Vous craquez une allumette : la bougie s’allume.' },
];

export function trouverRecette(a: ObjetId, b: ObjetId): Recette | undefined {
  return RECETTES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
}
