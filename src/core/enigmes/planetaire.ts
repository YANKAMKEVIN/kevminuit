/**
 * Le planétaire de la coupole : quatre anneaux (Mercure, Vénus, Terre, Mars), huit crans chacun.
 * Les anneaux sont liés : tourner un anneau entraîne aussi l'anneau suivant d'un cran.
 * La plaque de visée du télescope donne la position à atteindre pour la nuit de la comète.
 */
export const CRANS = 8;
export const PLANETES = ['Mercure', 'Vénus', 'Terre', 'Mars'] as const;
export const CIBLE_PLANETAIRE: readonly number[] = [3, 6, 1, 4];
export const DEPART_PLANETAIRE: readonly number[] = [0, 0, 0, 0];

const mod = (n: number) => ((n % CRANS) + CRANS) % CRANS;

export function tournerAnneau(anneaux: readonly number[], i: number, sens: 1 | -1): number[] {
  return anneaux.map((v, k) => (k === i || k === i + 1 ? mod(v + sens) : mod(v)));
}

export function planetaireAligne(anneaux: readonly number[]): boolean {
  return anneaux.length === CIBLE_PLANETAIRE.length && anneaux.every((v, i) => mod(v) === CIBLE_PLANETAIRE[i]);
}

/**
 * Nombre de crans à donner à chaque anneau (sens +) pour passer de `depart` à `cible`.
 * Le système est triangulaire, donc toujours soluble : c'est ce qu'utilise l'indice.
 */
export function coupsPlanetaire(depart: readonly number[], cible: readonly number[] = CIBLE_PLANETAIRE): number[] {
  const coups: number[] = [];
  let report = 0;
  for (let i = 0; i < cible.length; i++) {
    const c = mod((cible[i] ?? 0) - (depart[i] ?? 0) - report);
    coups.push(c);
    report = c;
  }
  return coups;
}
