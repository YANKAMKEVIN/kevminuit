/**
 * Le laiton de l'alidade (bouton principal), dessiné en SVG dans le bouton, sous son libellé :
 * deux pointes de 22 px étirées en hauteur, le corps entre elles, les pinnules (fentes de visée)
 * et le liseré de focus. Aucun clip-path CSS ni image : l'émulateur Android de la CI
 * (SwiftShader) s'arrête net en dessinant un élément HTML détouré, ou une image SVG de fond.
 *
 * Les longueurs relatives à la largeur du bouton passent par des sous-dessins décalés :
 * <svg x="100%"> place une origine au bord droit, <svg x="22"> suivi de <svg x="-44"> borne
 * le corps entre les deux pointes, sans calcul CSS dans le dessin.
 */
import { h } from '../dom';

let compteur = 0;

const POINTE_G = 'M22 0V58L0 29Z';
const POINTE_D = 'M0 0L22 29L0 58Z';
/** Pointe étirée à la hauteur du bouton. */
const pointe = (x: number, d: string) => `<svg x="${x}" width="22" height="100%" viewBox="0 0 22 58" preserveAspectRatio="none"><path d="${d}"/></svg>`;
/** Contenu placé depuis le bord droit (coordonnées négatives). */
const aDroite = (contenu: string) => `<svg x="100%" width="100%" height="100%" overflow="visible">${contenu}</svg>`;
/** Contenu borné au corps, entre les deux pointes. */
const auCorps = (contenu: string) => `<svg x="22" width="100%" height="100%"><svg x="-44" width="100%" height="100%">${contenu}</svg></svg>`;
/** Fente de visée et trait de pinnule, à `x` px du bord (négatif : depuis la droite). */
const pinnules = (fente: number, trait: number) =>
  `<rect x="${fente}" y="22%" width="2" height="56%" fill="#171204"/><rect x="${trait}" y="50%" width="22" height="1" transform="translate(0 -.5)" fill="rgba(23,18,4,.55)"/>`;

/** Fond de l'alidade, à placer en premier enfant d'un bouton `.bouton.principal`. */
export function fondAlidade(): HTMLElement {
  const id = `laiton-alidade${++compteur}`;
  const laiton =
    `<linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="#f0dda0"/><stop offset=".16" stop-color="#d9ba62"/>` +
    `<stop offset=".56" stop-color="#c6a24a"/><stop offset="1" stop-color="#9a7a2e"/></linearGradient>`;
  // Liseré de focus : 3 px de nuit le long des bords, dans la forme.
  const cadre =
    `<g class="alidade-cadre" fill="#0e1836">${auCorps('<rect width="100%" height="3"/><rect y="100%" width="100%" height="3" transform="translate(0 -3)"/>')}` +
    `<svg width="22" height="100%" viewBox="0 0 22 58" preserveAspectRatio="none"><path fill-rule="evenodd" d="${POINTE_G}M22 3H19.72L3 25.05V32.95L19.72 55H22Z"/></svg>` +
    aDroite(`<svg x="-22" width="22" height="100%" viewBox="0 0 22 58" preserveAspectRatio="none"><path fill-rule="evenodd" d="${POINTE_D}M0 3H2.28L19 25.05V32.95L2.28 55H0Z"/></svg>`) +
    '</g>';
  const svg =
    `<svg width="100%" height="100%"><defs>${laiton}</defs>` +
    `<g fill="url(#${id})">${pointe(0, POINTE_G)}${auCorps('<rect width="100%" height="100%"/>')}${aDroite(pointe(-22, POINTE_D))}</g>` +
    `${pinnules(36, 12)}${aDroite(pinnules(-38, -34))}${cadre}</svg>`;
  return h('span.alidade-fond', { 'aria-hidden': 'true', html: svg });
}
