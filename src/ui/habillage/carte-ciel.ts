/**
 * Carte du ciel gravée : le fond des écrans de menu. Canevas polaire (cercles de déclinaison,
 * heures d'ascension droite), écliptique pointillé, trois constellations reliées et la comète de 1910.
 * Dessin à plat, sans halo ni dégradé : c'est une planche d'atlas, pas une affiche.
 */
import { etoile4, PALETTE } from './astrolabe';

interface Figure {
  nom: string;
  /** Position de l'étiquette. */
  x: number;
  y: number;
  astres: readonly (readonly [number, number, number])[];
  /** Paires d'indices d'astres à relier. */
  traits: readonly (readonly [number, number])[];
}

export const FIGURES: readonly Figure[] = [
  { nom: 'Lyra', x: 452, y: 262, astres: [[436, 290, 6], [458, 330, 3], [426, 342, 3], [440, 384, 3.5], [472, 372, 3]], traits: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4]] },
  { nom: 'Cygnus', x: 96, y: 520, astres: [[190, 412, 5], [160, 452, 3.5], [102, 430, 3], [212, 492, 3], [136, 490, 4]], traits: [[0, 1], [1, 4], [2, 1], [1, 3]] },
  { nom: 'Draco', x: 318, y: 566, astres: [[262, 588, 3], [300, 606, 3.5], [352, 592, 3], [392, 620, 4], [372, 664, 3], [414, 668, 3]], traits: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5]] },
];

/** Générateur pseudo-aléatoire déterministe : la carte est la même à chaque visite. */
function semis(n: number, graine: number): string {
  let s = graine;
  const alea = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = alea() * 600;
    const y = alea() * 1000;
    const r = alea() > 0.86 ? 1.7 : 0.9;
    d += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" opacity="${(0.3 + alea() * 0.5).toFixed(2)}"/>`;
  }
  return d;
}

function figure(fig: Figure): string {
  const traits = fig.traits.map(([a, b]) => `M${fig.astres[a]![0]} ${fig.astres[a]![1]}L${fig.astres[b]![0]} ${fig.astres[b]![1]}`).join('');
  const astres = fig.astres.map(([x, y, r]) => (r >= 5 ? `<path d="${etoile4(x, y, r * 1.7)}"/>` : `<circle cx="${x}" cy="${y}" r="${r}"/>`)).join('');
  return `<path d="${traits}" fill="none" stroke="${PALETTE.etoile}" stroke-width="1.1"/><g fill="${PALETTE.parchemin}">${astres}</g>
  <text x="${fig.x}" y="${fig.y}" class="carte-nom">${fig.nom}</text>`;
}

/** La comète, tracée comme sur un relevé : un noyau et trois traits de chevelure. */
function comete(): string {
  return `<g class="comete-titre">
    <path d="M330 366Q246 318 112 296M330 366Q240 336 100 336M330 366Q252 300 138 258" fill="none" stroke="${PALETTE.parchemin}" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>
    <path d="${etoile4(330, 366, 13)}" fill="${PALETTE.parchemin}"/>
    <circle cx="330" cy="366" r="19" fill="none" stroke="${PALETTE.laiton}" stroke-width="1"/>
    <path d="M330 342v-9M330 390v9M306 366h-9M354 366h9" stroke="${PALETTE.laiton}" stroke-width="1"/>
    <text x="360" y="402" class="carte-nom laiton">Comète · 1910</text>
  </g>`;
}

export interface OptionsCarte {
  /** Trace la comète de 1910 (absente du bilan quand minuit est passé). */
  comete?: boolean;
  /** Trace les constellations nommées ; sans elles, il reste le canevas et le semis, sous un texte. */
  figures?: boolean;
}

export function carteCiel(o: OptionsCarte = {}): string {
  const { comete: avecComete = true, figures = true } = o;
  const [cx, cy] = [430, 250];
  let cercles = '';
  for (let r = 90; r <= 900; r += 90) cercles += `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
  let rayons = '';
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12;
    rayons += `M${(cx + 90 * Math.cos(a)).toFixed(1)} ${(cy + 90 * Math.sin(a)).toFixed(1)}L${(cx + 990 * Math.cos(a)).toFixed(1)} ${(cy + 990 * Math.sin(a)).toFixed(1)}`;
  }
  return `<svg viewBox="0 0 600 1000" preserveAspectRatio="xMidYMid slice" class="carte-ciel" aria-hidden="true">
  <rect width="600" height="1000" fill="${PALETTE.nuit}"/>
  <g fill="none" stroke="${PALETTE.etoile}" stroke-width=".8" opacity=".3">${cercles}<path d="${rayons}" opacity=".6"/></g>
  <circle cx="318" cy="420" r="330" fill="none" stroke="${PALETTE.laiton}" stroke-width="1.2" stroke-dasharray="2 9" opacity=".55"/>
  <g fill="${PALETTE.parchemin}">${semis(120, 1910)}</g>
  <g class="carte-figures">${figures ? FIGURES.map(figure).join('') : ''}${avecComete ? comete() : ''}</g>
</svg>`;
}
