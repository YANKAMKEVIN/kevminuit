/**
 * Choix de la salle : une constellation à relier. Chaque salle est une étoile ; un trait de
 * laiton relie celles qui sont ouvertes, les autres restent des points pâles à découvrir.
 */
import { DEF_SALLES } from '../../core/monde';
import type { SalleId } from '../../core/types';
import { h, vider } from '../dom';
import { etoile4 } from './astrolabe';

/** Les quatre salles dans l'ordre du chemin, avec la hauteur de leur étoile dans la bande (0 à 1). */
export const ASTRES_SALLES: readonly { salle: SalleId; court: string; y: number }[] = [
  { salle: 'cabinet', court: 'Cabinet', y: 0.5 },
  { salle: 'atelier', court: 'Atelier', y: 0.28 },
  { salle: 'serre', court: 'Serre', y: 0.56 },
  { salle: 'coupole', court: 'Coupole', y: 0.27 },
];

export interface TraitConstellation {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Vrai quand les deux salles sont ouvertes : le trait est tracé en laiton. */
  relie: boolean;
}

/** Abscisse (0 à 1) de l'étoile de rang i : au milieu de sa colonne. */
export const abscisse = (i: number): number => (i + 0.5) / ASTRES_SALLES.length;

/** Les trois segments de la constellation, reliés ou non selon les salles ouvertes. */
export function traits(ouvertes: readonly SalleId[]): TraitConstellation[] {
  const res: TraitConstellation[] = [];
  for (let i = 0; i + 1 < ASTRES_SALLES.length; i++) {
    const [a, b] = [ASTRES_SALLES[i]!, ASTRES_SALLES[i + 1]!];
    res.push({ x1: abscisse(i), y1: a.y, x2: abscisse(i + 1), y2: b.y, relie: ouvertes.includes(a.salle) && ouvertes.includes(b.salle) });
  }
  return res;
}

const ETOILE = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle class="astre-halo" r="10.5"/><path d="${etoile4(0, 0, 9)}"/></svg>`;
const POINT = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle class="astre-vide" r="3.5"/></svg>';

/** Reconstruit la bande : traits derrière, une étoile par salle (bouton si la salle est ouverte). */
export function rendreConstellation(nav: HTMLElement, ouvertes: readonly SalleId[], courante: SalleId, aller: (s: SalleId) => void): void {
  vider(nav);
  nav.classList.add('constellation');
  const lignes = traits(ouvertes)
    .map((t) => `<line x1="${t.x1 * 100}" y1="${t.y1 * 100}" x2="${t.x2 * 100}" y2="${t.y2 * 100}" class="${t.relie ? 'relie' : 'a-relier'}" vector-effect="non-scaling-stroke"/>`)
    .join('');
  nav.append(h('div.constellation-traits', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lignes}</svg>` }));
  for (const a of ASTRES_SALLES) {
    const style = `--y:${a.y}`;
    if (!ouvertes.includes(a.salle)) {
      nav.append(h('span.astre.clos', { style, 'aria-hidden': 'true', html: POINT }));
      continue;
    }
    const actif = a.salle === courante;
    const b = h(`button.astre${actif ? '.actif' : ''}`, { type: 'button', style, 'data-salle': a.salle, 'aria-label': DEF_SALLES[a.salle].nom, ...(actif ? { 'aria-current': 'true' } : {}), html: ETOILE, on: { click: () => aller(a.salle) } });
    b.append(h('span.astre-nom', {}, a.court));
    nav.append(b);
  }
}
