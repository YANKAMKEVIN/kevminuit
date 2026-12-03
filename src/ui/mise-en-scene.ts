/**
 * Mise en scène de l'observatoire, façon The Room : la scène respire (poussière dorée dans le rayon de
 * lune, lueur qui vacille), chaque salle s'annonce par un cartel à son arrivée, et chaque énigme résolue
 * est scellée d'un grand sceau de laiton (« Énigme 2 sur 6 ») qui irradie avant que la scène reprenne.
 * Fonctions pures, testées ; jeu.ts les applique.
 */
import { ENIGMES, type Drapeau, type EnigmeId, type EtatJeu, type SalleId } from '../core/types';

/** Drapeau posé par chaque énigme quand elle est résolue. */
export const DRAPEAU_ENIGME: Readonly<Record<EnigmeId, Drapeau>> = {
  tiroir: 'tiroir_ouvert',
  coffret: 'coffret_ouvert',
  engrenages: 'engrenages_poses',
  miroirs: 'miroirs_alignes',
  trappe: 'trappe_ouverte',
  planetaire: 'planetaire_aligne',
};

/** Nombre d'énigmes résolues. */
export function enigmesResolues(e: Pick<EtatJeu, 'drapeaux'>): number {
  return ENIGMES.filter((id) => e.drapeaux.includes(DRAPEAU_ENIGME[id])).length;
}

/** Texte du sceau : « Énigme 1 sur 6 », et « Dernière énigme ! » pour la sixième. */
export function texteSceau(resolues: number, total = ENIGMES.length): { titre: string; sous: string } {
  if (resolues >= total) return { titre: 'Dernière énigme !', sous: 'La coupole t’attend' };
  return { titre: 'Énigme résolue', sous: `${resolues} sur ${total}` };
}

/** Durée (ms) du sceau : il irradie puis s'efface, sans bloquer la main (le joueur peut toucher la scène). */
export function dureeSceau(reduit: boolean): number {
  return reduit ? 900 : 1900;
}

/** Une nouvelle salle a été ouverte par cette action : on annonce son arrivée par un cartel. */
export function nouvelleSalle(avant: readonly SalleId[], apres: readonly SalleId[]): SalleId | null {
  return apres.find((s) => !avant.includes(s)) ?? null;
}

/** Durée (ms) du cartel de salle (titre, sous-titre et heure), plus court en mouvement réduit. */
export function dureeCartel(reduit: boolean): number {
  return reduit ? 1200 : 2600;
}

/** Ambiance par salle : couleur de la poussière et du rayon de lune, et nombre de grains. */
export const AMBIANCE: Readonly<Record<SalleId, { grains: number; teinte: string; rayon: string }>> = {
  cabinet: { grains: 18, teinte: '255, 214, 140', rayon: '200, 215, 255' },
  atelier: { grains: 22, teinte: '255, 180, 110', rayon: '255, 200, 140' },
  serre: { grains: 16, teinte: '190, 235, 255', rayon: '170, 220, 255' },
  coupole: { grains: 26, teinte: '230, 230, 255', rayon: '190, 200, 255' },
};

export interface Grain {
  /** Position de départ (% de la scène). */
  x: number;
  y: number;
  /** Taille (px). */
  t: number;
  /** Durée d'une dérive (s) et décalage de départ (s, négatif : déjà en route). */
  d: number;
  delai: number;
  /** Dérive horizontale (px). */
  dx: number;
}

/** Grains de poussière déterministes (même scène, même poussière), répartis sur toute la scène. */
export function grains(salle: SalleId, n = AMBIANCE[salle].grains): Grain[] {
  let s = 0;
  for (const c of salle) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const alea = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: n }, () => ({
    x: Math.round(alea() * 1000) / 10,
    y: Math.round((20 + alea() * 75) * 10) / 10,
    t: Math.round((1.5 + alea() * 2.5) * 10) / 10,
    d: Math.round((7 + alea() * 9) * 10) / 10,
    delai: -Math.round(alea() * 160) / 10,
    dx: Math.round((alea() - 0.5) * 60),
  }));
}

/** Motifs de vibration (Android) ; vide = pas de vibration. */
export function vibration(kind: 'sceau' | 'salle' | 'gain' | 'echec'): number[] {
  if (kind === 'sceau') return [20, 50, 30, 50, 70];
  if (kind === 'salle') return [14, 40, 14];
  if (kind === 'gain') return [12];
  return [40];
}
