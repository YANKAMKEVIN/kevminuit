import type { EtatJeu } from './types';

/**
 * Horloge du récit et bilan de fin.
 * L'aventure commence à 23 h 00 : une minute de jeu réelle = une minute dans l'observatoire.
 * Ouvrir la coupole avant minuit permet de voir passer la comète (meilleure fin).
 */
export const DEBUT_MINUTES = 23 * 60;
export const MINUIT_MS = 60 * 60_000;

export function heureRecit(tempsJeuMs: number): { h: number; m: number; texte: string } {
  const total = (DEBUT_MINUTES + Math.floor(tempsJeuMs / 60_000)) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return { h, m, texte: `${String(h).padStart(2, '0')} h ${String(m).padStart(2, '0')}` };
}

export function avantMinuit(tempsJeuMs: number): boolean {
  return tempsJeuMs < MINUIT_MS;
}

export type Rang = 'maitre' | 'compagnon' | 'apprenti';

export interface Bilan {
  rang: Rang;
  titre: string;
  etoiles: 1 | 2 | 3;
  comete: boolean;
  temps: string;
  indices: number;
  essaisRates: number;
  /** Phrase qui nomme la réussite la plus remarquable de la partie. */
  exploit: string;
  /** Ce qu'il reste à conquérir, annoncé en dernier. */
  suite: string;
}

export const TITRES_RANG: Readonly<Record<Rang, string>> = {
  maitre: 'Maître horloger',
  compagnon: 'Compagnon des étoiles',
  apprenti: 'Apprenti curieux',
};

export function formaterDuree(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m} min ${String(s % 60).padStart(2, '0')} s`;
}

const pluriel = (n: number, un: string, plusieurs: string): string => `${n} ${n > 1 ? plusieurs : un}`;

/** Une seule phrase : ce que la partie a eu de plus remarquable. */
export function exploit(e: EtatJeu): string {
  const { tempsJeu, indices, essaisRates } = e.stats;
  if (indices === 0 && essaisRates === 0) return 'Pas un indice, pas un essai manqué : du grand art.';
  if (indices === 0) return 'Quinze énigmes résolues sans un seul indice.';
  if (avantMinuit(tempsJeu)) {
    const avance = Math.max(1, Math.floor((MINUIT_MS - tempsJeu) / 60_000));
    return `Coupole ouverte à ${heureRecit(tempsJeu).texte}, ${pluriel(avance, 'minute', 'minutes')} avant la comète.`;
  }
  if (essaisRates === 0) return 'Aucun essai manqué : chaque mécanisme a cédé du premier coup.';
  return `Quinze énigmes résolues, avec ${pluriel(indices, 'indice', 'indices')}.`;
}

/** La prochaine marche, selon le rang obtenu. */
export function suite(etoiles: 1 | 2 | 3, comete: boolean): string {
  if (etoiles === 3) return 'Trois étoiles : Célestine vous lègue son observatoire.';
  if (!comete) return 'À rejouer : ouvrez la coupole avant minuit pour voir passer la comète.';
  return etoiles === 2 ? 'Prochain rang, Maître horloger : finir avant 23 h 40, avec deux indices au plus.' : 'Prochain rang, Compagnon des étoiles : six indices au plus.';
}

export function bilan(e: EtatJeu): Bilan {
  const { tempsJeu, indices, essaisRates } = e.stats;
  const comete = avantMinuit(tempsJeu);
  let etoiles: 1 | 2 | 3 = 1;
  if (comete && indices <= 6) etoiles = 2;
  if (comete && indices <= 2 && tempsJeu < 40 * 60_000) etoiles = 3;
  const rang: Rang = etoiles === 3 ? 'maitre' : etoiles === 2 ? 'compagnon' : 'apprenti';
  return { rang, titre: TITRES_RANG[rang], etoiles, comete, temps: formaterDuree(tempsJeu), indices, essaisRates, exploit: exploit(e), suite: suite(etoiles, comete) };
}
