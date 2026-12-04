/**
 * L'astrolabe de Célestine, dessiné en SVG : c'est l'objet qui porte les menus du jeu.
 * Trois pièces, comme sur l'instrument : la mère (disque de laiton, limbe gradué, tympan gravé),
 * l'araignée (carte du ciel ajourée, qui tourne) et le trône (anneau de suspension).
 * Fonctions pures : elles ne renvoient que du texte SVG, sans toucher au DOM.
 */

export const PALETTE = {
  nuit: '#0E1836',
  laiton: '#C6A24A',
  laitonClair: '#E2C778',
  laitonSombre: '#7D6226',
  parchemin: '#E8E4D8',
  etoile: '#6C7FB8',
  encre: '#171204',
} as const;

/** Rayon intérieur du limbe, en unités du dessin (le disque fait 100 de rayon). */
export const RAYON_TYMPAN = 84;

const HEURES = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'] as const;

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/** Point du cercle de rayon r à l'angle a (degrés, 0 en haut, sens horaire). */
export function polaire(r: number, a: number): { x: number; y: number } {
  const rad = ((a - 90) * Math.PI) / 180;
  return { x: r * Math.cos(rad), y: r * Math.sin(rad) };
}

/** Graduations du limbe : un trait tous les 5°, plus long tous les 15° (une heure). */
export function graduations(pas = 5, rInt = RAYON_TYMPAN, court = 3, long = 5.5): string {
  let d = '';
  for (let a = 0; a < 360; a += pas) {
    const p = polaire(rInt, a);
    const q = polaire(rInt + (a % 15 === 0 ? long : court), a);
    d += `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`;
  }
  return d;
}

/** Les vingt-quatre heures du limbe, en chiffres romains (deux fois douze, midi en haut). */
export function heuresLimbe(): string {
  let s = '';
  for (let k = 0; k < 24; k++) {
    const a = k * 15;
    const p = polaire(93.6, a);
    s += `<text x="${f(p.x)}" y="${f(p.y)}" transform="rotate(${a} ${f(p.x)} ${f(p.y)})">${HEURES[k % 12]}</text>`;
  }
  return s;
}

/** Almucantars et arcs d'azimut gravés sur le tympan (la moitié haute, côté ciel). */
function tympan(): string {
  let s = '';
  for (let k = 0; k < 6; k++) s += `<circle cx="0" cy="${-34 + k * 13}" r="${12 + k * 17}"/>`;
  for (const x of [-150, -90, -45, 45, 90, 150]) s += `<path d="M0 -34 Q${x * 0.5} -10 ${x} 40"/>`;
  return s;
}

/**
 * La mère : disque de laiton, limbe gradué en heures, tympan nocturne gravé en haut et dos de
 * laiton en bas (c'est là que se gravent les commandes secondaires).
 */
export function mere(id: string): string {
  const R = RAYON_TYMPAN;
  return `<svg viewBox="-100 -100 200 200" class="astrolabe-mere" aria-hidden="true">
  <defs>
    <linearGradient id="${id}-laiton" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9D38F"/><stop offset=".45" stop-color="${PALETTE.laiton}"/><stop offset="1" stop-color="#8E6F2A"/></linearGradient>
    <linearGradient id="${id}-dos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8943F"/><stop offset="1" stop-color="#A07D30"/></linearGradient>
    <clipPath id="${id}-ciel"><path d="M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z"/></clipPath>
  </defs>
  <circle r="100" fill="url(#${id}-laiton)"/>
  <circle r="99.2" fill="none" stroke="${PALETTE.laitonSombre}" stroke-width=".8"/>
  <circle r="${R + 6.2}" fill="none" stroke="${PALETTE.laitonSombre}" stroke-width=".35"/>
  <path d="${graduations()}" stroke="${PALETTE.encre}" stroke-width=".55" opacity=".8"/>
  <g class="astrolabe-heures" fill="${PALETTE.encre}" text-anchor="middle" dominant-baseline="central">${heuresLimbe()}</g>
  <circle r="${R}" fill="url(#${id}-dos)" stroke="${PALETTE.encre}" stroke-width=".8"/>
  <path d="M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z" fill="${PALETTE.nuit}"/>
  <g clip-path="url(#${id}-ciel)" fill="none" stroke="${PALETTE.etoile}" stroke-width=".5" opacity=".75">${tympan()}</g>
  <g fill="none" stroke="${PALETTE.encre}" opacity=".5">
    <path d="M${f(polaire(74, 112).x)} ${f(polaire(74, 112).y)}A74 74 0 0 1 ${f(polaire(74, 248).x)} ${f(polaire(74, 248).y)}" stroke-width=".5"/>
    <path d="${arcGradue(74, 112, 248)}" stroke-width=".45"/>
  </g>
</svg>`;
}

/** Petite échelle gravée au bas du dos (l'« échelle des ombres » des vrais astrolabes). */
function arcGradue(r: number, de: number, a: number): string {
  let d = '';
  for (let x = de; x <= a; x += 4) {
    const p = polaire(r, x);
    const q = polaire(r + ((x - de) % 20 === 0 ? 5 : 2.5), x);
    d += `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`;
  }
  return d;
}

/** Étoiles pointées par l'araignée : angle et distance au pivot. */
export const ASTRES_ARAIGNEE: readonly { a: number; r: number; nom: string }[] = [
  { a: 12, r: 62, nom: 'Véga' },
  { a: 58, r: 40, nom: 'Deneb' },
  { a: 96, r: 70, nom: 'Altaïr' },
  { a: 141, r: 52, nom: 'Antarès' },
  { a: 187, r: 68, nom: 'Spica' },
  { a: 226, r: 34, nom: 'Arcturus' },
  { a: 262, r: 64, nom: 'Régulus' },
  { a: 305, r: 48, nom: 'Capella' },
  { a: 338, r: 72, nom: 'Aldébaran' },
];

/** Étoile à quatre branches centrée en (x, y). */
export function etoile4(x: number, y: number, r: number): string {
  const c = r * 0.28;
  return `M${f(x)} ${f(y - r)}L${f(x + c)} ${f(y - c)}L${f(x + r)} ${f(y)}L${f(x + c)} ${f(y + c)}L${f(x)} ${f(y + r)}L${f(x - c)} ${f(y + c)}L${f(x - r)} ${f(y)}L${f(x - c)} ${f(y - c)}Z`;
}

/**
 * L'araignée : la carte du ciel ajourée posée sur le tympan. Cercle de l'écliptique excentré,
 * bandeau équatorial, et une griffe de laiton par étoile. C'est elle qui tourne au repos.
 */
export function araignee(): string {
  let griffes = '';
  let astres = '';
  for (const e of ASTRES_ARAIGNEE) {
    const p = polaire(e.r, e.a);
    const base = polaire(e.r + 13, e.a + 16);
    const flanc = polaire(e.r + 10, e.a + 4);
    griffes += `<path d="M${f(base.x)} ${f(base.y)}Q${f(flanc.x)} ${f(flanc.y)} ${f(p.x)} ${f(p.y)}"/>`;
    astres += `<path d="${etoile4(p.x, p.y, 4.2)}"/>`;
  }
  // La voûte tourne dans le dessin lui-même (groupe « voute ») et non comme un calque HTML pivoté.
  return `<svg viewBox="-100 -100 200 200" class="astrolabe-araignee" aria-hidden="true">
  <g class="voute"><g transform="scale(1.19)"><g fill="none" stroke="${PALETTE.laiton}" stroke-linecap="round">
    <circle r="79.5" stroke-width="2.6"/>
    <circle cx="0" cy="26" r="50" stroke-width="4.2"/>
    <circle cx="0" cy="26" r="50" stroke="${PALETTE.encre}" stroke-width="2.4" stroke-dasharray=".5 4.74" opacity=".7"/>
    <path d="M-78 -12Q0 -40 78 -12" stroke-width="3"/>
    <path d="M-62 49Q-30 30 0 76M62 49Q30 30 0 76" stroke-width="2.2"/>
    <g stroke-width="2">${griffes}</g>
  </g>
  <g fill="${PALETTE.parchemin}">${astres}</g>
  </g></g>
</svg>`;
}

/** Le trône : console découpée et anneau de suspension, au sommet du disque. */
export function trone(): string {
  return `<svg viewBox="0 0 100 62" class="astrolabe-trone" aria-hidden="true">
  <circle cx="50" cy="15" r="11.5" fill="none" stroke="${PALETTE.laiton}" stroke-width="3.4"/>
  <circle cx="50" cy="15" r="11.5" fill="none" stroke="#E9D38F" stroke-width=".8"/>
  <path d="M6 62Q26 56 32 40Q22 38 24 30Q38 34 42 24L58 24Q62 34 76 30Q78 38 68 40Q74 56 94 62Z" fill="${PALETTE.laiton}" stroke="${PALETTE.laitonSombre}" stroke-width="1"/>
  <circle cx="50" cy="38" r="4.2" fill="${PALETTE.nuit}" stroke="${PALETTE.laitonSombre}" stroke-width="1"/>
  <path d="M30 54Q50 44 70 54" fill="none" stroke="${PALETTE.laitonSombre}" stroke-width=".9"/>
</svg>`;
}
