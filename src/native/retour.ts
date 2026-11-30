import type { Ecran } from '../ui/app';

/** Ce que fait le bouton retour du téléphone. */
export type ActionRetour = 'fermer' | 'menu' | 'titre' | 'quitter' | 'rien';

export interface ContexteRetour {
  ecran: Ecran;
  /** Un panneau est ouvert (pause, énigme, document, indice, réglages). */
  modale: boolean;
  /** La comète est vue : l'écran de fin arrive tout seul. */
  termine: boolean;
}

/**
 * Bouton retour, du plus proche au plus lointain : un panneau ouvert se ferme ; en partie, il
 * ouvre le menu de pause (jamais de sortie en pleine énigme) ; l'introduction et l'écran de fin
 * ramènent au titre ; au titre, on quitte l'appli.
 */
export function actionRetour(c: ContexteRetour): ActionRetour {
  if (c.modale) return 'fermer';
  switch (c.ecran) {
    case 'jeu':
      return c.termine ? 'rien' : 'menu';
    case 'titre':
      return 'quitter';
    case 'intro':
    case 'fin':
      return 'titre';
  }
}
