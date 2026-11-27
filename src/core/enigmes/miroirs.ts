import type { Orientation } from '../types';

/**
 * Banc de miroirs de la serre.
 * Un rayon de lune tombe de la verrière ; il faut l'amener jusqu'à la fleur de lune
 * en basculant chaque miroir entre « / » et « \ ». Les piliers et les pots arrêtent la lumière.
 */
export interface Case {
  x: number;
  y: number;
}

export const LARGEUR = 6;
export const HAUTEUR = 6;
/** Le rayon entre par le haut de cette colonne, en descendant. */
export const ENTREE: Case = { x: 1, y: -1 };
export const FLEUR: Case = { x: 5, y: 5 };
export const OBSTACLES: readonly Case[] = [
  { x: 3, y: 1 },
  { x: 1, y: 4 },
  { x: 5, y: 2 },
  { x: 3, y: 4 },
];
export const MIROIRS: readonly Case[] = [
  { x: 1, y: 2 },
  { x: 4, y: 2 },
  { x: 4, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 5 },
];
/** Position de départ des miroirs (tous mal orientés). */
export const DEPART: readonly Orientation[] = ['/', '/', '/', '/', '/'];

export type Issue = 'fleur' | 'obstacle' | 'mur' | 'boucle';

export interface Trace {
  chemin: Case[];
  issue: Issue;
}

function reflechir(o: Orientation, dx: number, dy: number): [number, number] {
  // « / » : droite→haut, gauche→bas, bas→gauche, haut→droite. « \ » : l'inverse.
  return o === '/' ? [-dy, -dx] : [dy, dx];
}

export function tracer(orientations: readonly Orientation[]): Trace {
  let x = ENTREE.x;
  let y = ENTREE.y;
  let dx = 0;
  let dy = 1;
  const chemin: Case[] = [];
  const vus = new Set<string>();
  for (let pas = 0; pas < 200; pas++) {
    x += dx;
    y += dy;
    if (x < 0 || y < 0 || x >= LARGEUR || y >= HAUTEUR) return { chemin, issue: 'mur' };
    chemin.push({ x, y });
    if (x === FLEUR.x && y === FLEUR.y) return { chemin, issue: 'fleur' };
    if (OBSTACLES.some((o) => o.x === x && o.y === y)) return { chemin, issue: 'obstacle' };
    const m = MIROIRS.findIndex((c) => c.x === x && c.y === y);
    if (m >= 0) [dx, dy] = reflechir(orientations[m] ?? '/', dx, dy);
    const cle = `${x},${y},${dx},${dy}`;
    if (vus.has(cle)) return { chemin, issue: 'boucle' };
    vus.add(cle);
  }
  return { chemin, issue: 'boucle' };
}

export function basculer(orientations: readonly Orientation[], i: number): Orientation[] {
  return orientations.map((o, k) => (k === i ? (o === '/' ? '\\' : '/') : o));
}

/** Toutes les combinaisons qui éclairent la fleur (utilisé par les tests et l'aide). */
export function solutions(): Orientation[][] {
  const res: Orientation[][] = [];
  const n = MIROIRS.length;
  for (let masque = 0; masque < 1 << n; masque++) {
    const o = Array.from({ length: n }, (_, i): Orientation => ((masque >> i) & 1 ? '\\' : '/'));
    if (tracer(o).issue === 'fleur') res.push(o);
  }
  return res;
}
