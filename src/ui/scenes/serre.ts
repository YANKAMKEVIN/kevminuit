import { FLEUR, HAUTEUR, LARGEUR, MIROIRS, OBSTACLES, solutions, tracer } from '../../core/enigmes/miroirs';
import type { EtatJeu, ZoneId } from '../../core/types';
import { C, etoiles, faisceau, svg, type Rect } from '../art/commun';

/** La Serre de lune : verrière, fontaine au lion, grand pot, banc de miroirs, fleur de lune, trappe. */
export const ZONES_SERRE: Partial<Record<ZoneId, Rect>> = {
  trappe: { x: 330, y: 150, l: 240, h: 130 },
  fontaine: { x: 24, y: 520, l: 230, h: 340 },
  fleur: { x: 640, y: 330, l: 220, h: 300 },
  miroirs: { x: 520, y: 650, l: 360, h: 250 },
  pot: { x: 300, y: 820, l: 240, h: 300 },
  arrosoir: { x: 140, y: 990, l: 150, h: 120 },
  retour_atelier: { x: 10, y: 1080, l: 120, h: 110 },
};

function verriere(e: EtatJeu): string {
  const ouverte = e.drapeaux.includes('trappe_ouverte');
  let g = `<rect width="900" height="520" fill="#0c1a3a"/>
    ${etoiles({ x: 0, y: 0, l: 900, h: 480 }, 120, 21)}
    <circle cx="210" cy="140" r="120" fill="url(#g-halo-lune)"/>
    <circle cx="210" cy="140" r="44" fill="url(#g-lune)"/>`;
  // Armature de la verrière en ogive.
  g += `<g stroke="#1d2a26" stroke-width="10" fill="none">
    <path d="M0 520 Q450 -120 900 520"/>
    ${[-3, -2, -1, 0, 1, 2, 3].map((k) => `<path d="M${450 + k * 130} 520 L${450 + k * 40} 40"/>`).join('')}
    <path d="M0 360 H900 M0 220 H900"/>
  </g>
  <rect x="0" y="0" width="900" height="520" fill="#9fd8ff" opacity=".05"/>`;
  // Trappe vers la coupole, suspendue au faîte.
  g += `<g filter="url(#f-ombre)">
    <rect x="336" y="160" width="228" height="110" rx="8" fill="${ouverte ? '#05070f' : 'url(#g-bois-h)'}" stroke="url(#g-laiton)" stroke-width="6"/>
    ${
      ouverte
        ? `<path d="M360 270 L360 520 M540 270 L540 520" stroke="url(#g-laiton-v)" stroke-width="6"/>${Array.from({ length: 7 }, (_, i) => `<rect x="360" y="${290 + i * 34}" width="180" height="8" fill="url(#g-bois)"/>`).join('')}<circle cx="450" cy="215" r="60" fill="url(#g-halo-lune)" opacity=".5"/>`
        : `<rect x="372" y="196" width="156" height="40" rx="6" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="2"/>
           ${[0, 1, 2, 3].map((k) => `<circle cx="${392 + k * 39}" cy="216" r="14" fill="#1b2350" stroke="${C.laitonClair}" stroke-width="2"/><circle cx="${392 + k * 39}" cy="216" r="3" fill="${C.lune}"/>`).join('')}`
    }
  </g>`;
  return g;
}

function fontaine(): string {
  return `<g filter="url(#f-ombre)">
    <rect x="40" y="520" width="200" height="250" rx="12" fill="#6e7a72" stroke="#3a443e" stroke-width="3"/>
    <rect x="52" y="532" width="176" height="226" rx="8" fill="#5a6660"/>
    <circle cx="140" cy="610" r="44" fill="#8a948c" stroke="#3a443e" stroke-width="3"/>
    <path d="M110 590 q30 -30 60 0 M108 612 q8 -6 14 0 M158 612 q8 -6 14 0" stroke="#3a443e" stroke-width="3" fill="none"/>
    <path d="M124 636 q16 12 32 0" stroke="#3a443e" stroke-width="4" fill="none"/>
    <path d="M140 648 C140 700 146 740 150 780" stroke="#bfe6ff" stroke-width="6" fill="none" opacity=".75" class="eau"/>
    <path d="M30 790 L250 790 L230 860 L50 860 Z" fill="#7a8680" stroke="#3a443e" stroke-width="3"/>
    <ellipse cx="140" cy="792" rx="108" ry="14" fill="#3f7aa0"/>
    <ellipse cx="150" cy="790" rx="30" ry="5" fill="#cfefff" opacity=".6" class="ride"/>
  </g>`;
}

/** Le banc de miroirs, dessiné d'après la grille réelle de l'énigme. */
function banc(e: EtatJeu): string {
  const aligne = e.drapeaux.includes('miroirs_alignes');
  const x0 = 540;
  const y0 = 668;
  const t = 52;
  let g = `<g filter="url(#f-ombre)">
    <path d="M${x0 - 16} ${y0 + HAUTEUR * t * 0.62 + 20} L${x0 - 16} ${y0 - 14} L${x0 + LARGEUR * t + 16} ${y0 - 14} L${x0 + LARGEUR * t + 16} ${y0 + HAUTEUR * t * 0.62 + 20} Z" fill="#3a2a1a" stroke="url(#g-laiton)" stroke-width="4"/>`;
  const cx = (x: number) => x0 + x * t + t / 2;
  const cy = (y: number) => y0 + y * t * 0.62 + t * 0.31;
  for (const o of OBSTACLES) g += `<rect x="${cx(o.x) - 12}" y="${cy(o.y) - 12}" width="24" height="24" rx="4" fill="#2a4a36"/>`;
  const sol = aligne ? solutions()[0]! : MIROIRS.map(() => '/' as const);
  MIROIRS.forEach((m, i) => {
    const o = sol[i];
    g += `<line x1="${cx(m.x) - 13}" y1="${cy(m.y) + (o === '/' ? 9 : -9)}" x2="${cx(m.x) + 13}" y2="${cy(m.y) + (o === '/' ? -9 : 9)}" stroke="#dfe8ff" stroke-width="5" stroke-linecap="round"/>`;
  });
  g += `<circle cx="${cx(FLEUR.x)}" cy="${cy(FLEUR.y)}" r="9" fill="#f4f0ff" opacity=".8"/>`;
  if (aligne) {
    const pts = [`${cx(1)},${y0 - 30}`, ...tracer(sol).chemin.map((c) => `${cx(c.x)},${cy(c.y)}`)].join(' ');
    g += `<polyline points="${pts}" fill="none" stroke="#dfeaff" stroke-width="5" opacity=".9" class="rayon"/>
      <polyline points="${pts}" fill="none" stroke="#a9bfee" stroke-width="16" opacity=".35" filter="url(#f-flou-leger)"/>`;
  }
  return g + '</g>';
}

function fleur(e: EtatJeu): string {
  const ouverte = e.drapeaux.includes('miroirs_alignes');
  const prise = e.drapeaux.includes('etoile_prise');
  const petales = ouverte
    ? Array.from({ length: 8 }, (_, i) => `<ellipse cx="750" cy="400" rx="22" ry="62" fill="#f6f2ff" stroke="#c9c2e8" stroke-width="2" transform="rotate(${i * 45} 750 440) translate(0 -20)"/>`).join('')
    : `<path d="M750 360 C720 400 720 460 750 480 C780 460 780 400 750 360 Z" fill="#e8e2f6" stroke="#b9b2d8" stroke-width="2"/>
       <path d="M750 370 C735 410 738 460 750 480" stroke="#b9b2d8" stroke-width="2" fill="none"/>`;
  return `<g>
    ${ouverte ? `<circle cx="750" cy="440" r="160" fill="url(#g-halo-lune)" opacity=".8"/>` : ''}
    <path d="M750 620 C745 560 760 520 750 470" stroke="#2f6a55" stroke-width="8" fill="none"/>
    <path d="M750 560 C700 540 680 560 670 590 C710 590 730 580 750 560 Z M752 530 C800 510 820 530 830 556 C790 556 770 550 752 530 Z" fill="#3a7a60"/>
    ${petales}
    ${ouverte && !prise ? `<path d="M750 420 l7 14 l15 2 l-11 10 l3 15 l-14 -7 l-14 7 l3 -15 l-11 -10 l15 -2 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="1.5" class="scintille"/>` : ''}
    ${ouverte ? `<circle cx="750" cy="440" r="10" fill="#fff4c8" opacity=".7"/>` : ''}
    <path d="M690 620 L810 620 L790 650 L710 650 Z" fill="#a0583a" stroke="#5e2a14" stroke-width="2"/>
    <rect x="806" y="560" width="50" height="28" rx="3" fill="${C.creme}" transform="rotate(8 830 574)"/>
  </g>`;
}

function pot(e: EtatJeu): string {
  const arrose = e.drapeaux.includes('pot_arrose');
  return `<g filter="url(#f-ombre)">
    <path d="M318 880 L522 880 L496 1110 L344 1110 Z" fill="#b0643e" stroke="#5e2a14" stroke-width="3"/>
    <rect x="306" y="860" width="228" height="34" rx="6" fill="#c4744a" stroke="#5e2a14" stroke-width="3"/>
    <ellipse cx="420" cy="868" rx="104" ry="12" fill="${arrose ? '#2a1a10' : '#6a5038'}"/>
    ${arrose ? `<path d="M380 866 L460 862" stroke="url(#g-cuivre)" stroke-width="10" stroke-linecap="round" opacity=".7"/><path d="M420 860 C410 820 430 790 420 760 M420 800 C400 790 390 795 384 806 M420 790 C440 778 452 782 458 794" stroke="#4a9a70" stroke-width="5" fill="none"/>` : `<path d="M350 868 l20 -4 l14 6 M420 864 l26 4 l18 -6 M470 870 l20 -2" stroke="#3a2a1a" stroke-width="2" fill="none"/><path d="M410 866 C400 830 380 820 370 830 M420 866 C430 834 448 826 456 838" stroke="#6a5a3a" stroke-width="4" fill="none"/>`}
    <rect x="384" y="960" width="72" height="36" rx="3" fill="${C.creme}" stroke="#8a7a5a"/>
    <path d="M394 974 h52 M394 984 h40" stroke="${C.encre}" stroke-width="1.5" opacity=".6"/>
  </g>`;
}

function arrosoir(e: EtatJeu): string {
  if (e.drapeaux.includes('arrosoir_pris')) return '';
  return `<g filter="url(#f-ombre)">
    <path d="M168 1090 L178 1020 L248 1020 L258 1090 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="2"/>
    <path d="M178 1036 Q150 1010 160 1000" stroke="#5e2a14" stroke-width="5" fill="none"/>
    <path d="M248 1040 L286 1000 L292 1006 L256 1052 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="2"/>
    <ellipse cx="290" cy="1002" rx="8" ry="5" fill="#8a4a24"/>
    <path d="M190 1020 Q213 980 236 1020" stroke="#5e2a14" stroke-width="5" fill="none"/>
  </g>`;
}

export function dessinerSerre(e: EtatJeu): string {
  return svg(`
    ${verriere(e)}
    <rect x="0" y="500" width="900" height="700" fill="#10261f"/>
    <rect x="0" y="500" width="900" height="420" fill="#163a30" opacity=".6"/>
    ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${k * 170 - 40} 920 C${k * 170} 760 ${k * 170 + 80} 720 ${k * 170 + 40} 560" stroke="#0c2a20" stroke-width="${14 + (k % 3) * 4}" fill="none"/>
      <ellipse cx="${k * 170 + 40}" cy="${600 + (k % 2) * 60}" rx="70" ry="30" fill="#1f4a3a" transform="rotate(${-20 + k * 9} ${k * 170 + 40} 620)"/>`).join('')}
    <rect x="0" y="920" width="900" height="280" fill="#2a2a26"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 80} 920 L${i * 80 - 60} 1200" stroke="#1a1a18" stroke-width="2"/>`).join('')}
    <path d="M0 1000 H900 M0 1090 H900" stroke="#1a1a18" stroke-width="2"/>
    ${faisceau('140,180 290,180 720,1200 360,1200', C.luneBleu, 0.18)}
    ${fontaine()}
    ${fleur(e)}
    ${banc(e)}
    ${pot(e)}
    ${arrosoir(e)}
    <g opacity=".85"><path d="M30 1170 l40 -40 l0 24 l50 0 l0 32 l-50 0 l0 24 Z" fill="${C.laitonClair}" transform="rotate(180 70 1150)"/></g>
  `);
}
