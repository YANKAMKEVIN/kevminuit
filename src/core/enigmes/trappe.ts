import { CONSTELLATIONS, type Constellation } from '../types';

/**
 * Trappe de la serre : quatre molettes de constellations.
 * La carte du ciel montre la traîne de la comète qui traverse quatre constellations :
 * il faut les entrer dans l'ordre de son passage.
 */
export const CODE_TRAPPE: readonly Constellation[] = ['dragon', 'lyre', 'cygne', 'aigle'];
export const DEPART_TRAPPE: readonly Constellation[] = ['orion', 'orion', 'orion', 'orion'];

export const NOMS_CONSTELLATIONS: Readonly<Record<Constellation, string>> = {
  lyre: 'la Lyre',
  cygne: 'le Cygne',
  aigle: "l'Aigle",
  dragon: 'le Dragon',
  cassiopee: 'Cassiopée',
  orion: 'Orion',
};

export function constellationSuivante(c: Constellation, sens: 1 | -1 = 1): Constellation {
  const i = CONSTELLATIONS.indexOf(c);
  return CONSTELLATIONS[(i + sens + CONSTELLATIONS.length) % CONSTELLATIONS.length]!;
}

export function trappeCorrecte(s: readonly Constellation[]): boolean {
  return s.length === CODE_TRAPPE.length && s.every((c, i) => c === CODE_TRAPPE[i]);
}
