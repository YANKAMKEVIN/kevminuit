/**
 * Direction artistique : « gravure peinte au clair de lune ».
 * Nuit indigo, lumière de lune argentée, laiton chaud et flamme ambrée.
 * Toutes les scènes sont dessinées en SVG (900 × 1200, format portrait) : nettes sur tous les écrans,
 * légères à charger, et les zones interactives tombent exactement sur les objets dessinés.
 */
export const LARGEUR_SCENE = 900;
export const HAUTEUR_SCENE = 1200;

export const C = {
  nuit: '#0b1028',
  indigo: '#18214a',
  indigoClair: '#2a3770',
  lune: '#e8eefc',
  luneBleu: '#a9bfee',
  laiton: '#d4a24c',
  laitonClair: '#f3d58a',
  laitonSombre: '#7a5320',
  cuivre: '#c46a3a',
  bois: '#5a3520',
  boisClair: '#8a5a34',
  boisSombre: '#2e1a10',
  flamme: '#ffb347',
  vert: '#2f6a55',
  vertSombre: '#163a30',
  creme: '#f4e9d0',
  encre: '#2a1d14',
} as const;

export interface Rect {
  x: number;
  y: number;
  l: number;
  h: number;
}

/** Définitions partagées : dégradés de laiton, halos, ombres portées douces. */
export function defsCommuns(): string {
  return `
  <linearGradient id="g-laiton" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${C.laitonClair}"/><stop offset=".45" stop-color="${C.laiton}"/><stop offset="1" stop-color="${C.laitonSombre}"/>
  </linearGradient>
  <linearGradient id="g-laiton-v" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.laitonClair}"/><stop offset=".5" stop-color="${C.laiton}"/><stop offset="1" stop-color="${C.laitonSombre}"/>
  </linearGradient>
  <linearGradient id="g-cuivre" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#f0a476"/><stop offset=".5" stop-color="${C.cuivre}"/><stop offset="1" stop-color="#5e2a14"/>
  </linearGradient>
  <linearGradient id="g-bois" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${C.boisClair}"/><stop offset="1" stop-color="${C.bois}"/>
  </linearGradient>
  <linearGradient id="g-bois-h" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${C.boisSombre}"/><stop offset=".3" stop-color="${C.bois}"/><stop offset=".7" stop-color="${C.boisClair}"/><stop offset="1" stop-color="${C.bois}"/>
  </linearGradient>
  <radialGradient id="g-halo-lune"><stop offset="0" stop-color="${C.lune}" stop-opacity=".9"/><stop offset=".35" stop-color="${C.luneBleu}" stop-opacity=".35"/><stop offset="1" stop-color="${C.luneBleu}" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-halo-flamme"><stop offset="0" stop-color="#fff2c4" stop-opacity=".95"/><stop offset=".25" stop-color="${C.flamme}" stop-opacity=".45"/><stop offset="1" stop-color="${C.flamme}" stop-opacity="0"/></radialGradient>
  <radialGradient id="g-vignette" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/></radialGradient>
  <radialGradient id="g-lune" cx=".4" cy=".38"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="${C.lune}"/><stop offset="1" stop-color="#c7d3f2"/></radialGradient>
  <filter id="f-flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="f-flou-leger" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="f-ombre" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#000" flood-opacity=".55"/></filter>
  `;
}

/** Étoiles pseudo-aléatoires déterministes dans un rectangle. */
export function etoiles(r: Rect, n: number, graine = 7, eclat = 1): string {
  let s = graine;
  const alea = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = r.x + alea() * r.l;
    const y = r.y + alea() * r.h;
    const t = alea();
    const rayon = (t > 0.93 ? 2.2 : t > 0.7 ? 1.4 : 0.8) * eclat;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rayon}" fill="#fff" opacity="${(0.35 + alea() * 0.65).toFixed(2)}"${t > 0.9 ? ' class="scintille"' : ''}/>`;
  }
  return out;
}

/** Rouage dessiné (dents trapézoïdales), centré en (cx, cy). */
export function rouage(cx: number, cy: number, r: number, dents: number, remplissage = 'url(#g-laiton)', classe = ''): string {
  const pts: string[] = [];
  const ri = r * 0.84;
  for (let i = 0; i < dents; i++) {
    const a0 = (i / dents) * Math.PI * 2;
    const pas = (Math.PI * 2) / dents;
    const seq = [
      [ri, a0],
      [r, a0 + pas * 0.18],
      [r, a0 + pas * 0.5],
      [ri, a0 + pas * 0.68],
    ] as const;
    for (const [rr, a] of seq) pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  const rayons = Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2;
    return `<line x1="${cx}" y1="${cy}" x2="${(cx + ri * 0.75 * Math.cos(a)).toFixed(1)}" y2="${(cy + ri * 0.75 * Math.sin(a)).toFixed(1)}" stroke="rgba(0,0,0,.35)" stroke-width="${Math.max(2, r * 0.12)}" stroke-linecap="round"/>`;
  }).join('');
  return `<g class="${classe}" style="transform-origin:${cx}px ${cy}px">
    <polygon points="${pts.join(' ')}" fill="${remplissage}" stroke="rgba(40,20,0,.6)" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="${ri * 0.78}" fill="rgba(0,0,0,.18)"/>
    ${rayons}
    <circle cx="${cx}" cy="${cy}" r="${Math.max(3, r * 0.16)}" fill="${C.laitonSombre}" stroke="${C.laitonClair}" stroke-width="1.5"/>
  </g>`;
}

/** Lame de lumière (faisceau) en polygone flou et translucide. */
export function faisceau(points: string, couleur: string, opacite = 0.22): string {
  return `<polygon points="${points}" fill="${couleur}" opacity="${opacite}" filter="url(#f-flou)" style="mix-blend-mode:screen"/>`;
}

export function svg(contenu: string, classe = 'scene-svg'): string {
  return `<svg class="${classe}" viewBox="0 0 ${LARGEUR_SCENE} ${HAUTEUR_SCENE}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defsCommuns()}</defs>${contenu}<rect width="${LARGEUR_SCENE}" height="${HAUTEUR_SCENE}" fill="url(#g-vignette)" pointer-events="none"/></svg>`;
}

/** Plancher en perspective (lattes convergentes vers un point de fuite). */
export function plancher(yHaut: number, couleurA: string, couleurB: string, fuiteX = 450): string {
  let out = `<rect x="0" y="${yHaut}" width="900" height="${1200 - yHaut}" fill="${couleurA}"/>`;
  for (let i = -8; i <= 16; i++) {
    const xb = i * 75;
    out += `<line x1="${fuiteX + (xb - fuiteX) * 0.18}" y1="${yHaut}" x2="${xb}" y2="1200" stroke="${couleurB}" stroke-width="2" opacity=".55"/>`;
  }
  for (let k = 1; k < 7; k++) {
    const y = yHaut + (1200 - yHaut) * Math.pow(k / 7, 1.7);
    out += `<line x1="0" y1="${y.toFixed(0)}" x2="900" y2="${y.toFixed(0)}" stroke="${couleurB}" stroke-width="1.2" opacity=".3"/>`;
  }
  return out;
}

/** Motif de papier peint damassé, très discret. */
export function papierPeint(id: string, fond: string, motif: string): string {
  return `<pattern id="${id}" width="90" height="120" patternUnits="userSpaceOnUse">
    <rect width="90" height="120" fill="${fond}"/>
    <path d="M45 10 C60 30 60 50 45 60 C30 50 30 30 45 10 Z M45 60 C62 70 62 100 45 110 C28 100 28 70 45 60 Z" fill="${motif}" opacity=".5"/>
    <circle cx="0" cy="60" r="6" fill="${motif}" opacity=".4"/><circle cx="90" cy="60" r="6" fill="${motif}" opacity=".4"/>
  </pattern>`;
}
