/**
 * Vocabulaire du jeu : salles, objets, drapeaux d'histoire, énigmes.
 * Tout est typé par unions littérales : une faute de frappe dans les données ne compile pas.
 */

export const SALLES = ['cabinet', 'atelier', 'serre', 'coupole'] as const;
export type SalleId = (typeof SALLES)[number];

export const OBJETS = [
  'loupe',
  'allumettes',
  'cle_remontage',
  'bougie',
  'bougie_allumee',
  'petit_rouage',
  'cle_atelier',
  'tournevis',
  'lentille',
  'burette',
  'rouage_moyen',
  'cle_serre',
  'arrosoir',
  'arrosoir_plein',
  'carte_ciel',
  'etoile_cuivre',
] as const;
export type ObjetId = (typeof OBJETS)[number];

export const DRAPEAUX = [
  'lettre_lue',
  'pendule_vue',
  'tiroir_ouvert',
  'pendule_ouverte',
  'bougie_prise',
  'suie_revelee',
  'tableau_vu',
  'annee_lue',
  'coffret_ouvert',
  'porte_atelier_ouverte',
  'globe_vu',
  'globe_ouvert',
  'tournevis_pris',
  'burette_prise',
  'etau_desserre',
  'mecanisme_vu',
  'engrenages_poses',
  'hibou_ouvert',
  'porte_serre_ouverte',
  'arrosoir_pris',
  'pot_arrose',
  'miroirs_alignes',
  'etoile_prise',
  'trappe_ouverte',
  'telescope_repare',
  'telescope_vu',
  'soleil_pose',
  'planetaire_aligne',
] as const;
export type Drapeau = (typeof DRAPEAUX)[number];

export const ENIGMES = ['tiroir', 'coffret', 'engrenages', 'miroirs', 'trappe', 'planetaire'] as const;
export type EnigmeId = (typeof ENIGMES)[number];

/** Vues en gros plan purement informatives (pas de réponse à donner). */
export const VUES = ['lettre', 'pendule', 'tableau', 'suie', 'carte_ciel', 'telescope'] as const;
export type VueId = (typeof VUES)[number];

export const TAILLES_ROUAGE = ['petit', 'moyen', 'grand'] as const;
export type TailleRouage = (typeof TAILLES_ROUAGE)[number];

export const CONSTELLATIONS = ['lyre', 'cygne', 'aigle', 'dragon', 'cassiopee', 'orion'] as const;
export type Constellation = (typeof CONSTELLATIONS)[number];

export type Orientation = '/' | '\\';

export type ReponseEnigme =
  | { enigme: 'tiroir'; code: string }
  | { enigme: 'coffret'; code: string }
  | { enigme: 'engrenages'; axes: readonly (TailleRouage | null)[] }
  | { enigme: 'miroirs'; orientations: readonly Orientation[] }
  | { enigme: 'trappe'; symboles: readonly Constellation[] }
  | { enigme: 'planetaire'; anneaux: readonly number[] };

export interface Statistiques {
  /** Millisecondes de jeu effectif (pauses exclues). */
  tempsJeu: number;
  indices: number;
  essaisRates: number;
  actions: number;
}

export interface EtatJeu {
  salle: SalleId;
  inventaire: ObjetId[];
  drapeaux: Drapeau[];
  /** Salles déjà visitées (pour la carte et l'ambiance d'arrivée). */
  visitees: SalleId[];
  /** Indices déjà donnés, par objectif (« tiroir », « tiroir »… : un par niveau atteint). */
  indicesVus: string[];
  stats: Statistiques;
  fini: boolean;
}

export type Evenement =
  | { type: 'message'; texte: string; ton?: 'neutre' | 'succes' | 'echec' }
  | { type: 'gain'; objet: ObjetId }
  | { type: 'perte'; objet: ObjetId }
  | { type: 'enigme'; enigme: EnigmeId }
  | { type: 'vue'; vue: VueId }
  | { type: 'salle'; salle: SalleId }
  | { type: 'son'; son: Son }
  | { type: 'fin' };

export type Son = 'clic' | 'ramasser' | 'deverrouiller' | 'echec' | 'mecanisme' | 'tic' | 'eau' | 'lumiere' | 'porte' | 'triomphe';

export type Action =
  | { type: 'interagir'; zone: ZoneId; objet?: ObjetId }
  | { type: 'combiner'; a: ObjetId; b: ObjetId }
  | { type: 'resoudre'; reponse: ReponseEnigme }
  | { type: 'aller'; salle: SalleId }
  | { type: 'indice' }
  /** Temps passé au premier plan ; négatif : correction de temps compté à tort. */
  | { type: 'temps'; ms: number };

export const ZONES = [
  // Cabinet
  'lettre',
  'tiroir',
  'pendule',
  'bougie',
  'cheminee',
  'tableau',
  'coffret',
  'globe',
  'porte_atelier',
  // Atelier
  'porte_cabinet',
  'etabli',
  'etagere',
  'etau',
  'mecanisme',
  'hibou',
  'porte_serre',
  // Serre
  'retour_atelier',
  'arrosoir',
  'fontaine',
  'pot',
  'miroirs',
  'fleur',
  'trappe',
  // Coupole
  'escalier',
  'telescope',
  'planetaire',
] as const;
export type ZoneId = (typeof ZONES)[number];
