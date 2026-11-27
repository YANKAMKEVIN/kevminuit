import { CIBLE_PLANETAIRE, CRANS, DEPART_PLANETAIRE } from '../../core/enigmes/planetaire';
import type { EtatJeu, ZoneId } from '../../core/types';
import { C, etoiles, faisceau, plancher, svg, type Rect } from '../art/commun';

/** La Coupole : charpente de laiton, grand télescope, planétaire, escalier vers la serre. */
export const ZONES_COUPOLE: Partial<Record<ZoneId, Rect>> = {
  telescope: { x: 250, y: 150, l: 480, h: 620 },
  planetaire: { x: 470, y: 800, l: 400, h: 370 },
  escalier: { x: 14, y: 900, l: 220, h: 280 },
};

export const COULEURS_PLANETES = ['#c9b8a0', '#f0d28a', '#5aa0e0', '#e0704a'] as const;

/** Planétaire (réutilisé en gros plan) : centre, rayons des anneaux et positions des planètes. */
export function dessinPlanetaire(cx: number, cy: number, echelle: number, anneaux: readonly number[], soleil: boolean, ellipse = 0.42): string {
  const rayons = [60, 100, 140, 180].map((r) => r * echelle);
  let g = `<ellipse cx="${cx}" cy="${cy + 30 * echelle}" rx="${200 * echelle}" ry="${200 * echelle * ellipse}" fill="#000" opacity=".35" filter="url(#f-flou-leger)"/>`;
  rayons.forEach((r) => {
    g += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * ellipse}" fill="none" stroke="url(#g-laiton)" stroke-width="${4 * echelle}"/>`;
  });
  for (let k = 0; k < CRANS; k++) {
    const a = (k / CRANS) * Math.PI * 2;
    const r = 196 * echelle;
    g += `<circle cx="${(cx + r * Math.sin(a)).toFixed(1)}" cy="${(cy - r * ellipse * Math.cos(a)).toFixed(1)}" r="${3 * echelle}" fill="${C.laitonClair}" opacity=".7"/>`;
  }
  g += soleil
    ? `<circle cx="${cx}" cy="${cy}" r="${46 * echelle}" fill="url(#g-halo-flamme)"/><path transform="translate(${cx} ${cy}) scale(${1.7 * echelle})" d="M0 -16 l5 10 l11 1 l-8 8 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -8 l11 -1 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="1"/>`
    : `<path transform="translate(${cx} ${cy}) scale(${1.7 * echelle})" d="M0 -16 l5 10 l11 1 l-8 8 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -8 l11 -1 Z" fill="#0a0604" stroke="${C.laiton}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
  rayons.forEach((r, i) => {
    const a = ((anneaux[i] ?? 0) / CRANS) * Math.PI * 2;
    const x = cx + r * Math.sin(a);
    const y = cy - r * ellipse * Math.cos(a);
    g += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.laitonSombre}" stroke-width="${2 * echelle}" opacity=".7"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(10 + i * 2) * echelle}" fill="${COULEURS_PLANETES[i]}" stroke="#1a0f08" stroke-width="${1.5 * echelle}"/>
      <circle cx="${(x - 3 * echelle).toFixed(1)}" cy="${(y - 3 * echelle).toFixed(1)}" r="${3 * echelle}" fill="#fff" opacity=".5"/>`;
  });
  return g;
}

export function dessinerCoupole(e: EtatJeu): string {
  const fini = e.drapeaux.includes('planetaire_aligne');
  const repare = e.drapeaux.includes('telescope_repare');
  const fente = fini
    ? `<path d="M330 0 L570 0 L540 640 L360 640 Z" fill="#0a1640"/>
       ${etoiles({ x: 330, y: 0, l: 240, h: 640 }, 70, 33, 1.3)}
       <g class="comete"><path d="M380 120 Q470 220 520 330" stroke="#dfeaff" stroke-width="22" opacity=".18" filter="url(#f-flou-leger)" fill="none"/>
       <path d="M390 130 Q470 225 522 330" stroke="#fff" stroke-width="5" opacity=".7" fill="none"/>
       <circle cx="524" cy="334" r="12" fill="#fff"/><circle cx="524" cy="334" r="40" fill="url(#g-halo-lune)"/></g>`
    : `<path d="M330 0 L570 0 L540 640 L360 640 Z" fill="#141a30"/>
       ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${334 - k * 2} ${k * 108} H${566 - k * 5}" stroke="#2a3460" stroke-width="4"/>`).join('')}`;
  return svg(`
    <rect width="900" height="1200" fill="#101632"/>
    <!-- voûte de la coupole -->
    <path d="M-40 760 Q450 -260 940 760 Z" fill="#1a2248"/>
    ${[-4, -3, -2, -1, 1, 2, 3, 4].map((k) => `<path d="M${450 + k * 120} 760 Q${450 + k * 70} 200 450 -40" stroke="url(#g-laiton-v)" stroke-width="7" fill="none" opacity=".55"/>`).join('')}
    <path d="M-40 760 Q450 -260 940 760" stroke="url(#g-laiton)" stroke-width="10" fill="none"/>
    <path d="M60 520 Q450 110 840 520" stroke="${C.laitonSombre}" stroke-width="5" fill="none" opacity=".6"/>
    ${fente}
    <path d="M330 0 L360 640 M570 0 L540 640" stroke="url(#g-laiton-v)" stroke-width="10"/>
    ${plancher(760, '#2a1a12', '#120a06')}
    <ellipse cx="450" cy="800" rx="440" ry="30" fill="#000" opacity=".35"/>
    ${fini ? faisceau('360,300 540,300 760,1200 140,1200', C.luneBleu, 0.22) : ''}
    <!-- carte murale et lanterne -->
    <g filter="url(#f-ombre)">
      <rect x="60" y="560" width="170" height="130" rx="4" fill="#e9dcc0" stroke="url(#g-laiton)" stroke-width="5" transform="rotate(-4 145 625)"/>
      <g transform="rotate(-4 145 625)">${etoiles({ x: 70, y: 570, l: 150, h: 110 }, 18, 9, 0.9).replace(/fill="#fff"/g, 'fill="#2a1d14"')}
      <path d="M80 660 Q140 600 210 590" stroke="#7a2a10" stroke-width="2" stroke-dasharray="5 4" fill="none"/></g>
      <rect x="760" y="620" width="26" height="40" rx="4" fill="url(#g-laiton)"/>
      <path d="M752 620 L794 620 L786 600 L760 600 Z" fill="url(#g-laiton)"/>
      <rect x="763" y="626" width="20" height="28" rx="3" fill="#ffcf7a"/>
      <circle cx="773" cy="640" r="120" fill="url(#g-halo-flamme)" opacity=".45" style="mix-blend-mode:screen"/>
      <path d="M773 660 L773 760" stroke="${C.laitonSombre}" stroke-width="5"/>
    </g>
    <!-- télescope -->
    <g filter="url(#f-ombre)">
      <path d="M440 760 L400 900 M460 760 L470 900 M480 760 L540 900" stroke="url(#g-bois)" stroke-width="12" stroke-linecap="round"/>
      <circle cx="460" cy="740" r="34" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="3"/>
      <g transform="rotate(-38 460 700)">
        <rect x="260" y="660" width="460" height="80" rx="16" fill="url(#g-laiton-v)" stroke="${C.laitonSombre}" stroke-width="3"/>
        <rect x="700" y="648" width="50" height="104" rx="10" fill="url(#g-laiton-v)" stroke="${C.laitonSombre}" stroke-width="3"/>
        <ellipse cx="752" cy="700" rx="10" ry="46" fill="#0a1030" stroke="${C.laitonClair}" stroke-width="3"/>
        ${[360, 460, 560].map((x) => `<rect x="${x}" y="656" width="16" height="88" rx="3" fill="${C.laitonClair}" opacity=".7"/>`).join('')}
        <rect x="200" y="674" width="70" height="52" rx="8" fill="url(#g-laiton-v)" stroke="${C.laitonSombre}" stroke-width="3"/>
        <circle cx="198" cy="700" r="${repare ? 18 : 16}" fill="${repare ? '#a9d8ff' : '#05070f'}" stroke="${C.laitonClair}" stroke-width="4"/>
        ${repare ? `<circle cx="194" cy="696" r="5" fill="#fff" opacity=".8"/>` : ''}
      </g>
    </g>
    <!-- escalier -->
    <g>
      <path d="M14 1180 L40 920 L230 920 L230 1180 Z" fill="#05070f" stroke="url(#g-laiton)" stroke-width="5"/>
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${50 + i * 6} ${950 + i * 40} L${220} ${940 + i * 40}" stroke="url(#g-bois)" stroke-width="10"/>`).join('')}
      <circle cx="130" cy="1080" r="140" fill="#2f6a55" opacity=".18" filter="url(#f-flou)"/>
      <path d="M120 1000 l0 50 m-20 -20 l20 22 l20 -22" stroke="${C.laitonClair}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
    </g>
    <!-- planétaire sur son guéridon -->
    <g filter="url(#f-ombre)">
      <path d="M560 1170 L600 1060 L740 1060 L780 1170" fill="url(#g-bois)" stroke="${C.boisSombre}" stroke-width="3"/>
      <ellipse cx="670" cy="1060" rx="190" ry="40" fill="#3a2214" stroke="${C.boisSombre}" stroke-width="3"/>
      ${dessinPlanetaire(670, 980, 0.9, fini ? CIBLE_PLANETAIRE : DEPART_PLANETAIRE, e.drapeaux.includes('soleil_pose'))}
    </g>
    ${fini ? '' : `<circle cx="198" cy="400" r="2" fill="#fff" opacity=".0"/>`}
  `);
}
