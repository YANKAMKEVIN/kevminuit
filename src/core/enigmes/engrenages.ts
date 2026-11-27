import type { TailleRouage } from '../types';

/**
 * Panneau d'engrenages de l'automate.
 * Le moteur (à gauche) doit entraîner la sortie (le hibou) à travers trois axes vides.
 * Deux rouages engrènent quand la distance entre leurs axes vaut la somme de leurs rayons.
 * L'unique solution : grand, petit, moyen.
 */
export interface Point {
  x: number;
  y: number;
}

export const RAYONS: Readonly<Record<TailleRouage, number>> = { petit: 1, moyen: 1.5, grand: 2 };

export const MOTEUR = { pos: { x: 1.6, y: 2 }, rayon: 1.5 } as const;
export const SORTIE = { pos: { x: 2.6, y: 7.5 }, rayon: 1 } as const;
export const AXES: readonly Point[] = [
  { x: 5.1, y: 2 },
  { x: 5.1, y: 5 },
  { x: 2.6, y: 5 },
];
export const TOLERANCE = 0.06;

export type Liaison = 'engrene' | 'trop_loin' | 'chevauche' | 'vide';

export interface Diagnostic {
  /** Liaisons successives : moteur→axe1, axe1→axe2, axe2→axe3, axe3→sortie. */
  liaisons: Liaison[];
  /** Vrai si deux rouages non voisins se percutent (bloque tout). */
  collision: boolean;
  /** Nombre de rouages qui tournent depuis le moteur. */
  entraines: number;
  resolu: boolean;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function liaison(a: Point, ra: number | null, b: Point, rb: number | null): Liaison {
  if (ra === null || rb === null) return 'vide';
  const d = distance(a, b) - (ra + rb);
  if (Math.abs(d) <= TOLERANCE) return 'engrene';
  return d > 0 ? 'trop_loin' : 'chevauche';
}

export function diagnostiquer(axes: readonly (TailleRouage | null)[]): Diagnostic {
  const corps: { pos: Point; r: number | null }[] = [
    { pos: MOTEUR.pos, r: MOTEUR.rayon },
    ...AXES.map((pos, i) => {
      const t = axes[i] ?? null;
      return { pos, r: t ? RAYONS[t] : null };
    }),
    { pos: SORTIE.pos, r: SORTIE.rayon },
  ];
  const liaisons: Liaison[] = [];
  for (let i = 0; i + 1 < corps.length; i++) {
    const a = corps[i]!;
    const b = corps[i + 1]!;
    liaisons.push(liaison(a.pos, a.r, b.pos, b.r));
  }
  let collision = false;
  for (let i = 0; i < corps.length; i++)
    for (let j = i + 2; j < corps.length; j++) {
      const a = corps[i]!;
      const b = corps[j]!;
      if (a.r !== null && b.r !== null && distance(a.pos, b.pos) < a.r + b.r - TOLERANCE) collision = true;
    }
  // Chaque rouage chevauchant son voisin bloque aussi le train.
  if (liaisons.includes('chevauche')) collision = true;
  let entraines = 0;
  if (!collision) for (const l of liaisons) {
    if (l !== 'engrene') break;
    entraines++;
  }
  const resolu = !collision && liaisons.every((l) => l === 'engrene');
  return { liaisons, collision, entraines, resolu };
}

/** Le même rouage ne peut pas être posé sur deux axes à la fois. */
export function assignationValide(axes: readonly (TailleRouage | null)[]): boolean {
  const poses = axes.filter((t): t is TailleRouage => t !== null);
  return new Set(poses).size === poses.length && axes.length === AXES.length;
}
