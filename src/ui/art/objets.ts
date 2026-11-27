import type { ObjetId } from '../../core/types';
import { C, rouage } from './commun';

/** Icônes d'inventaire, 100 × 100, même lumière (haut-gauche) et même trait que les scènes. */
const ICONES: Readonly<Record<ObjetId, string>> = {
  loupe: `<circle cx="42" cy="42" r="26" fill="#a9d8ff" opacity=".35" stroke="url(#g-laiton)" stroke-width="8"/><circle cx="34" cy="34" r="7" fill="#fff" opacity=".7"/><path d="M61 61 L86 86" stroke="${C.bois}" stroke-width="12" stroke-linecap="round"/>`,
  allumettes: `<rect x="18" y="36" width="64" height="40" rx="4" fill="#c63a2a" stroke="#5a140c" stroke-width="3"/><rect x="18" y="48" width="64" height="16" fill="${C.creme}"/><path d="M30 56 h40" stroke="#c63a2a" stroke-width="3"/>${[0, 1, 2].map((k) => `<rect x="${30 + k * 14}" y="18" width="5" height="26" fill="#e8c890"/><circle cx="${32.5 + k * 14}" cy="18" r="5" fill="#8a1a10"/>`).join('')}`,
  cle_remontage: `<path d="M50 50 L50 88" stroke="url(#g-laiton)" stroke-width="10"/><rect x="42" y="80" width="16" height="14" fill="${C.laitonSombre}"/><path d="M16 30 Q50 6 84 30 Q84 52 50 46 Q16 52 16 30 Z" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="3"/><circle cx="50" cy="32" r="6" fill="${C.laitonSombre}"/>`,
  bougie: `<ellipse cx="50" cy="86" rx="30" ry="8" fill="url(#g-laiton)"/><rect x="38" y="30" width="24" height="56" rx="3" fill="#f3ead2" stroke="#c9b98f" stroke-width="2"/><path d="M50 30 v-10" stroke="#2a1a0a" stroke-width="3"/>`,
  bougie_allumee: `<circle cx="50" cy="20" r="26" fill="url(#g-halo-flamme)"/><ellipse cx="50" cy="86" rx="30" ry="8" fill="url(#g-laiton)"/><rect x="38" y="36" width="24" height="50" rx="3" fill="#f3ead2" stroke="#c9b98f" stroke-width="2"/><path d="M50 8 C60 20 58 32 50 34 C42 32 40 20 50 8 Z" fill="${C.flamme}" class="flamme"/><path d="M50 18 C54 24 53 30 50 31 C47 30 46 24 50 18 Z" fill="#fff6d0"/>`,
  petit_rouage: rouage(50, 50, 30, 12),
  cle_atelier: `<circle cx="28" cy="50" r="18" fill="none" stroke="url(#g-laiton)" stroke-width="9"/><path d="M44 50 H90 M78 50 V66 M88 50 V62" stroke="url(#g-laiton)" stroke-width="9" stroke-linecap="square"/>`,
  tournevis: `<g transform="rotate(-40 50 50)"><rect x="8" y="42" width="40" height="18" rx="8" fill="#c8a46a" stroke="#6a4a20" stroke-width="3"/><rect x="48" y="46" width="38" height="9" fill="#c9ced6" stroke="#6a7078" stroke-width="2"/><path d="M86 46 l8 4.5 l-8 4.5 Z" fill="#c9ced6"/></g>`,
  lentille: `<ellipse cx="50" cy="50" rx="34" ry="34" fill="#a9d8ff" opacity=".45" stroke="url(#g-laiton)" stroke-width="7"/><ellipse cx="40" cy="38" rx="10" ry="6" fill="#fff" opacity=".8" transform="rotate(-30 40 38)"/>`,
  burette: `<path d="M24 88 L24 54 Q26 36 46 36 Q66 36 68 54 L68 88 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/><path d="M46 36 V26 L88 8" stroke="url(#g-laiton)" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M68 56 q18 4 12 22" stroke="#5e2a14" stroke-width="5" fill="none"/>`,
  rouage_moyen: rouage(50, 50, 40, 18, '#9aa0aa'),
  cle_serre: `<circle cx="26" cy="50" r="16" fill="none" stroke="#5a6068" stroke-width="8"/><path d="M42 50 H90 M80 50 V66" stroke="#5a6068" stroke-width="8"/><path d="M22 40 q-6 -16 8 -22 q4 14 -8 22 Z" fill="${C.vert}"/>`,
  arrosoir: `<path d="M18 88 L26 40 L70 40 L78 88 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/><path d="M70 56 L94 30" stroke="#a85a30" stroke-width="7"/><path d="M30 40 Q48 10 66 40" stroke="#5e2a14" stroke-width="5" fill="none"/>`,
  arrosoir_plein: `<path d="M18 88 L26 40 L70 40 L78 88 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/><ellipse cx="48" cy="42" rx="20" ry="4" fill="#3f7aa0"/><path d="M70 56 L94 30" stroke="#a85a30" stroke-width="7"/><path d="M30 40 Q48 10 66 40" stroke="#5e2a14" stroke-width="5" fill="none"/><path d="M95 34 q2 8 -2 12 M90 36 q0 10 -4 14" stroke="#9fd0ff" stroke-width="3" fill="none"/>`,
  carte_ciel: `<rect x="14" y="22" width="72" height="56" rx="4" fill="#1b2350" stroke="url(#g-laiton)" stroke-width="5"/><path d="M24 64 L40 40 L56 56 L74 30" stroke="${C.lune}" stroke-width="2" fill="none" stroke-dasharray="4 3"/>${[[24, 64], [40, 40], [56, 56], [74, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fff"/>`).join('')}`,
  etoile_cuivre: `<circle cx="50" cy="50" r="40" fill="url(#g-halo-flamme)" opacity=".5"/><path d="M50 10 l11 24 l26 3 l-20 17 l6 26 l-23 -13 l-23 13 l6 -26 l-20 -17 l26 -3 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/>`,
};

export function iconeObjet(o: ObjetId): string {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONES[o]}</svg>`;
}
