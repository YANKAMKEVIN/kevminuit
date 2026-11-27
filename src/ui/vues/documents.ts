import { CIBLE_PLANETAIRE, PLANETES } from '../../core/enigmes/planetaire';
import { CODE_TRAPPE, NOMS_CONSTELLATIONS } from '../../core/enigmes/trappe';
import { CONSTELLATIONS, type Constellation, type EtatJeu, type VueId } from '../../core/types';
import { C, defsCommuns, etoiles } from '../art/commun';
import { COULEURS_PLANETES, dessinPlanetaire } from '../scenes/coupole';

/** Dessins des constellations (points reliés), dans un carré 100 × 100. */
export const FORMES: Readonly<Record<Constellation, { pts: [number, number][]; liens: [number, number][] }>> = {
  lyre: { pts: [[50, 12], [38, 40], [62, 40], [34, 78], [58, 82]], liens: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
  cygne: { pts: [[50, 10], [50, 40], [50, 70], [50, 92], [16, 34], [84, 46]], liens: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]] },
  aigle: { pts: [[50, 44], [40, 52], [60, 36], [14, 22], [88, 70], [50, 88]], liens: [[1, 0], [0, 2], [0, 3], [0, 4], [0, 5]] },
  dragon: { pts: [[14, 20], [30, 12], [36, 28], [52, 44], [44, 66], [64, 80], [86, 74], [90, 50]], liens: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
  cassiopee: { pts: [[10, 40], [30, 66], [50, 42], [70, 70], [90, 34]], liens: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  orion: { pts: [[30, 12], [72, 18], [44, 50], [52, 52], [60, 54], [26, 88], [78, 84]], liens: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
};

export function constellation(c: Constellation, x: number, y: number, taille: number, couleur = '#fff'): string {
  const f = FORMES[c];
  const k = taille / 100;
  const p = (i: number) => f.pts[i]!;
  return `<g>${f.liens.map(([a, b]) => `<line x1="${x + p(a)[0] * k}" y1="${y + p(a)[1] * k}" x2="${x + p(b)[0] * k}" y2="${y + p(b)[1] * k}" stroke="${couleur}" stroke-width="${Math.max(1, taille / 60)}" opacity=".55"/>`).join('')}
    ${f.pts.map(([px, py]) => `<circle cx="${x + px * k}" cy="${y + py * k}" r="${Math.max(1.6, taille / 30)}" fill="${couleur}"/>`).join('')}</g>`;
}

export function svgVue(viewBox: string, contenu: string): string {
  return `<svg viewBox="${viewBox}" class="vue-svg" xmlns="http://www.w3.org/2000/svg"><defs>${defsCommuns()}</defs>${contenu}</svg>`;
}

export interface Document {
  titre: string;
  html: string;
}

function lettre(): Document {
  return {
    titre: 'Lettre de Célestine',
    html: `<div class="parchemin">
      <p class="date">Observatoire du Mont-Ardent, le 13 avril 1910</p>
      <p>Mon cher apprenti,</p>
      <p>Si tu lis ces lignes, c’est que la porte s’est refermée derrière toi. Ne t’inquiète pas : c’était voulu.</p>
      <p>Cette nuit, à minuit, la comète que j’attends depuis l’enfance repassera au-dessus de nous. J’ai tout préparé pour que tu ouvres la coupole à ma place. Mais un astronome doit savoir chercher : chaque pièce de cet observatoire garde la clé de la suivante.</p>
      <p>Commence par mon tiroir. <em>Il garde l’heure à laquelle ma pendule s’est tue.</em></p>
      <p>Regarde bien, combine, et ne te presse pas trop : les étoiles ont la patience des pierres.</p>
      <p class="signature">Célestine Vauclair</p>
    </div>`,
  };
}

function pendule(): Document {
  const aH = ((10 + 40 / 60) / 12) * 360;
  const aM = (40 / 60) * 360;
  const aig = (a: number, l: number, w: number) => `<line x1="150" y1="150" x2="${150 + l * Math.sin((a * Math.PI) / 180)}" y2="${150 - l * Math.cos((a * Math.PI) / 180)}" stroke="#1a0f08" stroke-width="${w}" stroke-linecap="round"/>`;
  const romains = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  return {
    titre: 'La pendule',
    html: `${svgVue(
      '0 0 300 300',
      `<circle cx="150" cy="150" r="140" fill="url(#g-laiton)"/><circle cx="150" cy="150" r="124" fill="${C.creme}"/>
      ${romains.map((r, i) => `<text x="${150 + 100 * Math.sin((i / 12) * Math.PI * 2)}" y="${157 + -100 * Math.cos((i / 12) * Math.PI * 2)}" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#1a0f08">${r}</text>`).join('')}
      ${Array.from({ length: 60 }, (_, i) => `<line x1="${150 + 118 * Math.sin((i / 60) * Math.PI * 2)}" y1="${150 - 118 * Math.cos((i / 60) * Math.PI * 2)}" x2="${150 + (i % 5 ? 113 : 108) * Math.sin((i / 60) * Math.PI * 2)}" y2="${150 - (i % 5 ? 113 : 108) * Math.cos((i / 60) * Math.PI * 2)}" stroke="#1a0f08" stroke-width="${i % 5 ? 1 : 2.5}"/>`).join('')}
      ${aig(aH, 58, 7)}${aig(aM, 92, 4)}<circle cx="150" cy="150" r="8" fill="${C.laitonSombre}"/>
      <text x="150" y="208" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="12" fill="#6a5030">Vauclair — Mont-Ardent</text>`,
    )}<p class="legende">Le balancier est immobile. La pendule s’est arrêtée à <strong>10 h 40</strong>. Une serrure carrée attend une clé de remontage.</p>`,
  };
}

function tableau(e: EtatJeu): Document {
  const lu = e.drapeaux.includes('annee_lue');
  return {
    titre: 'La Grande Comète',
    html: `${svgVue(
      '0 0 400 300',
      `<rect width="400" height="300" fill="url(#g-laiton)"/><rect x="18" y="18" width="364" height="236" fill="#101838"/>
      ${etoiles({ x: 20, y: 20, l: 360, h: 180 }, 60, 11)}
      <path d="M90 130 Q200 90 300 70" stroke="#dfeaff" stroke-width="22" opacity=".2" fill="none"/>
      <path d="M100 132 Q210 92 310 70" stroke="#fff" stroke-width="4" opacity=".7" fill="none"/>
      <circle cx="312" cy="70" r="12" fill="#fff"/><circle cx="312" cy="70" r="34" fill="url(#g-halo-lune)"/>
      <path d="M18 254 L18 200 L60 184 L90 204 L130 176 L170 196 L210 166 L250 194 L300 176 L382 190 L382 254 Z" fill="#0a0f22"/>
      <rect x="196" y="120" width="26" height="70" fill="#0a0f22"/><path d="M190 124 L209 90 L228 124 Z" fill="#0a0f22"/>
      <rect x="110" y="262" width="180" height="28" rx="3" fill="${C.laitonSombre}"/>
      <text x="200" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="2" fill="${C.laitonClair}">GRANDE COMÈTE DE 18<tspan ${lu ? 'class="revele"' : 'opacity=".35"'}>${lu ? '35' : '··'}</tspan></text>
      ${lu ? `<circle cx="252" cy="276" r="26" fill="none" stroke="${C.laitonClair}" stroke-width="3" opacity=".7"/>` : ''}`,
    )}<p class="legende">${
      lu
        ? 'À la loupe, les chiffres effacés réapparaissent : la Grande Comète de <strong>1835</strong>. Au dos du cadre : « L’année où je suis née. »'
        : 'Les deux derniers chiffres de la date sont usés, minuscules… Il faudrait les voir de plus près.'
    }</p>`,
  };
}

function suie(): Document {
  return {
    titre: 'Au fond de la cheminée',
    html: `<div class="suie"><p>Gravée dans la suie, à la lueur de la bougie :</p>
      <blockquote>« Mon coffret s’ouvre sur l’année<br/>où la comète m’a vue naître. »</blockquote>
      <p class="signature">— C. V.</p></div>`,
  };
}

function carteCiel(): Document {
  // Positions des six constellations ; la traîne passe par celles du code, dans l'ordre.
  const pos: Record<Constellation, [number, number]> = {
    dragon: [40, 40],
    lyre: [190, 90],
    cygne: [300, 200],
    aigle: [190, 300],
    cassiopee: [330, 40],
    orion: [40, 260],
  };
  const centre = (c: Constellation) => [pos[c][0] + 35, pos[c][1] + 35] as const;
  const chemin = CODE_TRAPPE.map(centre);
  const d = `M${chemin.map(([x, y]) => `${x} ${y}`).join(' L')}`;
  const tete = chemin.at(-1)!;
  return {
    titre: 'Carte du ciel',
    html: `${svgVue(
      '0 0 420 420',
      `<rect width="420" height="420" rx="10" fill="#141c48" stroke="url(#g-laiton)" stroke-width="8"/>
      ${etoiles({ x: 10, y: 10, l: 400, h: 400 }, 90, 77, 0.8)}
      <circle cx="210" cy="210" r="190" fill="none" stroke="${C.laiton}" stroke-width="1" opacity=".4"/>
      <path d="${d}" fill="none" stroke="#dfeaff" stroke-width="3" stroke-dasharray="7 6" opacity=".85"/>
      <circle cx="${chemin[0]![0]}" cy="${chemin[0]![1]}" r="5" fill="none" stroke="#dfeaff" stroke-width="2"/>
      <circle cx="${tete[0]}" cy="${tete[1]}" r="9" fill="#fff"/><circle cx="${tete[0]}" cy="${tete[1]}" r="26" fill="url(#g-halo-lune)"/>
      ${CONSTELLATIONS.map((c) => `${constellation(c, pos[c][0], pos[c][1], 70, '#f3e6c0')}<text x="${pos[c][0] + 35}" y="${pos[c][1] + 88}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="13" fill="${C.laitonClair}">${NOMS_CONSTELLATIONS[c]}</text>`).join('')}
      <text x="210" y="404" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="${C.laitonClair}" opacity=".8">« Sa traîne part du cercle et file vers sa tête. »</text>`,
    )}<p class="legende">Une carte du ciel de la main de Célestine. La route de la comète est tracée en pointillés.</p>`,
  };
}

function telescope(): Document {
  const pos = [...CIBLE_PLANETAIRE];
  return {
    titre: 'Dans l’oculaire',
    html: `${svgVue(
      '0 0 400 400',
      `<circle cx="200" cy="200" r="196" fill="#000"/><circle cx="200" cy="200" r="182" fill="#081030"/>
      ${etoiles({ x: 20, y: 20, l: 360, h: 360 }, 70, 55)}
      ${dessinPlanetaire(200, 200, 0.92, pos, true, 1)}
      <circle cx="200" cy="200" r="182" fill="none" stroke="${C.laiton}" stroke-width="2" opacity=".6"/>
      <path d="M200 18 V40 M200 360 V382 M18 200 H40 M360 200 H382" stroke="${C.laitonClair}" stroke-width="2"/>`,
    )}<p class="legende">Une plaque de visée gravée est fixée dans l’oculaire : « Nuit de la comète, minuit ». ${PLANETES.map((p, i) => `<span class="pastille" style="--c:${COULEURS_PLANETES[i]}"></span>${p}`).join(' · ')}</p>`,
  };
}

export function documentVue(v: VueId, e: EtatJeu): Document {
  switch (v) {
    case 'lettre':
      return lettre();
    case 'pendule':
      return pendule();
    case 'tableau':
      return tableau(e);
    case 'suie':
      return suie();
    case 'carte_ciel':
      return carteCiel();
    case 'telescope':
      return telescope();
  }
}
