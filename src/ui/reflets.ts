/**
 * Reflets de minuit (version 1.6) : la scène invite à toucher, comme dans The Room où chaque objet
 * utile accroche la lumière.
 * - En arrivant dans une salle (et juste après la lettre d'ouverture), un reflet de lune balaie un à un
 *   les objets qu'on n'a pas encore touchés, dans l'ordre de lecture.
 * - Après 30 s sans geste, le balayage revient, sur les seuls objets encore inexplorés.
 * - Toucher un endroit vide fait naître une onde de laiton : aucun toucher n'est perdu.
 * Fonctions pures, testées dans tests/unit/reflets.test.ts ; jeu.ts les applique.
 */
import type { Rect } from './art/commun';

/** Attente (ms) entre l'arrivée dans une salle et le premier reflet (le travelling se termine). */
export const REFLET_ARRIVEE = 1500;
/** Décalage (ms) entre deux objets du balayage. */
export const REFLET_PAS = 170;
/** Durée (ms) du passage du reflet sur un objet. */
export const REFLET_DUREE = 950;
/** Inactivité (ms) après laquelle le balayage revient. */
export const REFLET_INACTIF = 30_000;
/** Durée (ms) de l'onde sur un endroit vide. */
export const ONDE_DUREE = 600;

/** Ordre de lecture : par bandes de 220 unités de haut, puis de gauche à droite. */
export function ordreReflets<Z extends string>(zones: readonly { id: Z; r: Rect }[], touchees: ReadonlySet<Z>): Z[] {
  return zones
    .filter((z) => !touchees.has(z.id))
    .map((z) => ({ id: z.id, bande: Math.floor((z.r.y + z.r.h / 2) / 220), x: z.r.x + z.r.l / 2 }))
    .sort((a, b) => a.bande - b.bande || a.x - b.x)
    .map((z) => z.id);
}

/** Délai (ms) du reflet du i-ème objet ; durée totale bornée à 2,2 s même dans une salle chargée. */
export function delaiReflet(i: number, n: number): number {
  const pas = n > 1 ? Math.min(REFLET_PAS, 1250 / (n - 1)) : 0;
  return Math.round(i * pas);
}

/** Le balayage doit-il revenir ? Assez de temps sans geste, et depuis le dernier balayage. */
export function doitRelancer(maintenant: number, dernierGeste: number, dernierReflet: number): boolean {
  return maintenant - dernierGeste >= REFLET_INACTIF && maintenant - dernierReflet >= REFLET_INACTIF;
}
