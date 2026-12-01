/**
 * Premier geste : la partie s'ouvre directement dans le cabinet. Une ligne plante le décor, une
 * main fantôme tapote la lettre et le reste de la scène s'assombrit jusqu'au premier toucher.
 */
import type { EtatJeu, ZoneId } from '../core/types';

/** Ce que l'ancienne introduction disait en quatre cartons, en une ligne au-dessus des poches. */
export const OUVERTURE = '13 avril 1910, 23 h. La porte s’est refermée derrière vous, une serrure a claqué. Ouvrez la coupole avant minuit : la comète n’attendra pas.';

/** La zone que la main désigne : la lettre de Célestine, premier pas de l'aventure. */
export const ZONE_GUIDE: ZoneId = 'lettre';

/** Vrai tant que le joueur n'a encore rien touché dans une partie neuve. */
export function guideActif(e: EtatJeu): boolean {
  return e.stats.actions === 0 && e.drapeaux.length === 0 && e.inventaire.length === 0 && e.salle === 'cabinet';
}

export const MAIN_GUIDE =
  '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 30V12a5 5 0 0110 0v14l12.600 3.200A6 6 0 0151 35.600L49 50a8 8 0 01-8 7H30.500a8 8 0 01-6.400-3.200L13.600 39.700a4.400 4.400 0 016.800-5.500L24 38z" fill="#f4e9d0" stroke="#2a1a06" stroke-width="2.500" stroke-linejoin="round"/></svg>';
