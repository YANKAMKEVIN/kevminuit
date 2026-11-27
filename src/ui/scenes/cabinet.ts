import type { EtatJeu, ZoneId } from '../../core/types';
import { C, etoiles, faisceau, papierPeint, plancher, svg, type Rect } from '../art/commun';

/** Le Cabinet de Célestine : bibliothèque, pendule, porte sous l'œil-de-bœuf, cheminée, bureau. */
export const ZONES_CABINET: Partial<Record<ZoneId, Rect>> = {
  coffret: { x: 52, y: 520, l: 150, h: 92 },
  pendule: { x: 238, y: 300, l: 118, h: 660 },
  porte_atelier: { x: 378, y: 400, l: 184, h: 520 },
  tableau: { x: 624, y: 300, l: 232, h: 250 },
  bougie: { x: 790, y: 500, l: 74, h: 108 },
  cheminee: { x: 610, y: 640, l: 262, h: 330 },
  globe: { x: 24, y: 880, l: 210, h: 280 },
  lettre: { x: 452, y: 950, l: 150, h: 68 },
  tiroir: { x: 560, y: 1050, l: 190, h: 90 },
};

function bibliotheque(e: EtatJeu): string {
  const couleurs = ['#6b2a2a', '#2c4a6b', '#3d5a3a', '#7a5a2a', '#4a2c5a', '#8a3a2a', '#2a3a4a', '#5a4a2a'];
  let livres = '';
  const etageres = [220, 340, 460, 640, 760];
  etageres.forEach((y, k) => {
    let x = 34;
    let i = k * 3;
    while (x < 210) {
      if (k === 3 && x > 40 && x < 205) {
        x += 6;
        i++;
        continue;
      }
      const l = 14 + ((i * 7) % 12);
      const hh = 78 + ((i * 13) % 26);
      const c = couleurs[i % couleurs.length]!;
      livres += `<rect x="${x}" y="${y - hh}" width="${l}" height="${hh}" fill="${c}" stroke="#1a0f08" stroke-width="1"/>
        <rect x="${x + 2}" y="${y - hh + 10}" width="${l - 4}" height="3" fill="${C.laiton}" opacity=".7"/>
        <rect x="${x + 2}" y="${y - 16}" width="${l - 4}" height="3" fill="${C.laiton}" opacity=".5"/>`;
      x += l + 1;
      i++;
    }
  });
  const coffretOuvert = e.drapeaux.includes('coffret_ouvert');
  const coffret = coffretOuvert
    ? `<g filter="url(#f-ombre)"><rect x="62" y="566" width="130" height="40" rx="4" fill="url(#g-bois)"/><rect x="62" y="566" width="130" height="10" fill="#1b2a5a"/>
        <path d="M62 566 L76 518 L178 518 L192 566 Z" fill="#3b2414" stroke="${C.laitonSombre}" stroke-width="2"/><path d="M70 562 L82 526 L172 526 L184 562 Z" fill="#1b2a5a"/></g>`
    : `<g filter="url(#f-ombre)"><rect x="62" y="550" width="130" height="56" rx="5" fill="url(#g-bois)" stroke="${C.laitonSombre}" stroke-width="2"/>
        <path d="M62 552 Q127 520 192 552" fill="#6e4426" stroke="${C.laitonSombre}" stroke-width="2"/>
        <rect x="62" y="566" width="130" height="5" fill="url(#g-laiton)"/>
        <rect x="108" y="574" width="38" height="24" rx="3" fill="url(#g-laiton)" stroke="${C.laitonSombre}"/>
        ${[0, 1, 2, 3].map((k) => `<rect x="${111 + k * 8.5}" y="579" width="6" height="14" rx="1" fill="#2a1a0a"/>`).join('')}</g>`;
  return `<g>
    <rect x="20" y="120" width="210" height="800" fill="url(#g-bois-h)" stroke="${C.boisSombre}" stroke-width="4"/>
    <rect x="30" y="134" width="190" height="770" fill="#20120a"/>
    ${etageres.map((y) => `<rect x="24" y="${y}" width="202" height="14" fill="url(#g-bois)"/>`).join('')}
    <rect x="24" y="616" width="202" height="0" />
    ${livres}
    ${coffret}
    <rect x="14" y="108" width="222" height="22" fill="url(#g-bois)" stroke="${C.boisSombre}" stroke-width="2"/>
    <path d="M60 120 L60 90 Q125 60 190 90 L190 120" fill="none" stroke="${C.bois}" stroke-width="6"/>
  </g>`;
}

function pendule(e: EtatJeu): string {
  const ouverte = e.drapeaux.includes('pendule_ouverte');
  const cx = 297;
  // 10 h 40 tant qu'elle est arrêtée : petite aiguille presque sur 11, grande sur 8.
  const aH = ((10 + 40 / 60) / 12) * 360;
  const aM = (40 / 60) * 360;
  const aiguille = (a: number, l: number, w: number) =>
    `<line x1="${cx}" y1="410" x2="${(cx + l * Math.sin((a * Math.PI) / 180)).toFixed(1)}" y2="${(410 - l * Math.cos((a * Math.PI) / 180)).toFixed(1)}" stroke="#1a0f08" stroke-width="${w}" stroke-linecap="round"/>`;
  const chiffres = Array.from({ length: 12 }, (_, i) => {
    const a = ((i + 1) / 12) * Math.PI * 2;
    return `<circle cx="${(cx + 33 * Math.sin(a)).toFixed(1)}" cy="${(410 - 33 * Math.cos(a)).toFixed(1)}" r="2.4" fill="#1a0f08"/>`;
  }).join('');
  return `<g filter="url(#f-ombre)">
    <path d="M246 360 Q246 300 297 296 Q348 300 348 360 L348 950 L246 950 Z" fill="url(#g-bois-h)" stroke="${C.boisSombre}" stroke-width="3"/>
    <circle cx="${cx}" cy="410" r="46" fill="url(#g-laiton)"/>
    <circle cx="${cx}" cy="410" r="40" fill="${C.creme}"/>
    ${chiffres}
    ${aiguille(aH, 20, 4)}${aiguille(aM, 31, 2.6)}
    <circle cx="${cx}" cy="410" r="3.5" fill="${C.laitonSombre}"/>
    <rect x="262" y="480" width="70" height="380" rx="6" fill="#140b06" stroke="${C.laiton}" stroke-width="2"/>
    <rect x="266" y="484" width="62" height="372" rx="4" fill="rgba(169,191,238,.10)"/>
    <g class="${ouverte ? 'balancier' : ''}" style="transform-origin:${cx}px 490px">
      <line x1="${cx}" y1="490" x2="${cx}" y2="760" stroke="url(#g-laiton-v)" stroke-width="4"/>
      <circle cx="${cx}" cy="770" r="22" fill="url(#g-laiton)" stroke="${C.laitonSombre}"/>
    </g>
    ${ouverte ? '' : `<circle cx="${cx}" cy="840" r="9" fill="url(#g-laiton)"/><circle cx="${cx}" cy="840" r="3" fill="#1a0f08"/>`}
    <path d="M276 500 L290 840" stroke="#fff" stroke-width="3" opacity=".08"/>
    <rect x="240" y="930" width="114" height="30" fill="url(#g-bois)" stroke="${C.boisSombre}" stroke-width="2"/>
    <path d="M262 300 Q297 270 332 300" fill="none" stroke="${C.laiton}" stroke-width="3"/>
  </g>`;
}

function porte(e: EtatJeu): string {
  const ouverte = e.drapeaux.includes('porte_atelier_ouverte');
  return `<g>
    <path d="M370 920 L370 470 Q370 392 470 392 Q570 392 570 470 L570 920 Z" fill="${C.boisSombre}"/>
    ${
      ouverte
        ? `<path d="M380 920 L380 474 Q380 404 470 404 Q560 404 560 474 L560 920 Z" fill="#3a1f0c"/>
           <path d="M380 920 L380 474 Q380 404 470 404 Q560 404 560 474 L560 920 Z" fill="url(#g-halo-flamme)" opacity=".85"/>
           <path d="M380 920 L380 474 Q380 404 420 410 L420 940 Z" fill="url(#g-bois-h)" stroke="${C.boisSombre}" stroke-width="2"/>`
        : `<path d="M380 920 L380 474 Q380 404 470 404 Q560 404 560 474 L560 920 Z" fill="url(#g-bois-h)" stroke="${C.boisSombre}" stroke-width="2"/>
           <rect x="398" y="480" width="64" height="180" rx="6" fill="none" stroke="${C.boisSombre}" stroke-width="3" opacity=".7"/>
           <rect x="478" y="480" width="64" height="180" rx="6" fill="none" stroke="${C.boisSombre}" stroke-width="3" opacity=".7"/>
           <rect x="398" y="690" width="64" height="200" rx="6" fill="none" stroke="${C.boisSombre}" stroke-width="3" opacity=".7"/>
           <rect x="478" y="690" width="64" height="200" rx="6" fill="none" stroke="${C.boisSombre}" stroke-width="3" opacity=".7"/>
           <circle cx="540" cy="680" r="9" fill="url(#g-laiton)"/>
           <path d="M534 700 L546 700 L543 722 L537 722 Z" fill="#120804"/>
           <rect x="440" y="430" width="60" height="22" rx="3" fill="url(#g-laiton)"/>`
    }
  </g>`;
}

function cheminee(e: EtatJeu): string {
  const revelee = e.drapeaux.includes('suie_revelee');
  const bougiePrise = e.drapeaux.includes('bougie_prise');
  return `<g>
    <rect x="600" y="620" width="290" height="40" fill="#cfc4ae" stroke="#7d7462" stroke-width="2"/>
    <rect x="590" y="606" width="300" height="20" fill="#e6dcc4" stroke="#7d7462" stroke-width="2"/>
    <path d="M618 660 L618 980 L680 980 L680 740 Q745 690 810 740 L810 980 L872 980 L872 660 Z" fill="#bfb39a" stroke="#7d7462" stroke-width="2"/>
    <path d="M680 980 L680 740 Q745 690 810 740 L810 980 Z" fill="#0c0705"/>
    <path d="M692 980 L692 752 Q745 712 798 752 L798 980 Z" fill="#160d08"/>
    ${revelee ? `<g opacity=".9"><path d="M712 800 l60 0 M712 820 l70 0 M712 840 l50 0" stroke="${C.flamme}" stroke-width="2.5" stroke-linecap="round" opacity=".55"/></g>` : ''}
    <path d="M700 970 Q745 940 790 970" fill="none" stroke="#3a2a20" stroke-width="10" stroke-linecap="round"/>
    <path d="M714 962 L724 930 L734 958 L746 924 L756 960 L768 936 L776 966" fill="none" stroke="#5a3a2a" stroke-width="4" opacity=".7"/>
    ${
      bougiePrise
        ? ''
        : `<g>
      <ellipse cx="827" cy="604" rx="26" ry="6" fill="url(#g-laiton)"/>
      <rect x="815" y="540" width="24" height="62" rx="3" fill="#f3ead2" stroke="#c9b98f"/>
      <line x1="827" y1="540" x2="827" y2="530" stroke="#2a1a0a" stroke-width="2"/>
    </g>`
    }
    <rect x="636" y="586" width="90" height="20" rx="3" fill="#4a3020"/>
    <rect x="644" y="566" width="20" height="20" fill="#7a3a2a"/><rect x="668" y="570" width="16" height="16" fill="#2c4a6b"/>
  </g>`;
}

function tableau(e: EtatJeu): string {
  return `<g filter="url(#f-ombre)">
    <rect x="626" y="300" width="228" height="246" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="3"/>
    <rect x="644" y="318" width="192" height="196" fill="#101838"/>
    ${etoiles({ x: 646, y: 320, l: 188, h: 150 }, 26, 11)}
    <path d="M690 380 Q750 360 800 350" stroke="${C.lune}" stroke-width="10" stroke-linecap="round" opacity=".25" filter="url(#f-flou-leger)"/>
    <path d="M700 384 Q760 362 806 350" stroke="#fff" stroke-width="3" opacity=".55"/>
    <circle cx="806" cy="350" r="9" fill="#fff"/><circle cx="806" cy="350" r="18" fill="url(#g-halo-lune)"/>
    <path d="M644 514 L644 466 L670 452 L690 470 L716 446 L744 466 L772 440 L800 462 L836 448 L836 514 Z" fill="#0a0f22"/>
    <rect x="752" y="420" width="18" height="40" fill="#0a0f22"/><path d="M748 424 L761 400 L774 424 Z" fill="#0a0f22"/>
    <rect x="700" y="522" width="80" height="16" rx="2" fill="${C.laitonSombre}"/>
    <text x="740" y="534" text-anchor="middle" font-family="Georgia,serif" font-size="9" fill="${C.laitonClair}">GRANDE COMÈTE 18${e.drapeaux.includes('annee_lue') ? '35' : '··'}</text>
  </g>`;
}

function globe(e: EtatJeu): string {
  const ouvert = e.drapeaux.includes('globe_ouvert');
  return `<g filter="url(#f-ombre)">
    <ellipse cx="128" cy="1140" rx="80" ry="16" fill="#000" opacity=".4"/>
    <path d="M128 1050 L90 1140 M128 1050 L166 1140 M128 1050 L128 1140" stroke="url(#g-bois)" stroke-width="10" stroke-linecap="round"/>
    <circle cx="128" cy="975" r="84" fill="none" stroke="url(#g-laiton)" stroke-width="7"/>
    <circle cx="128" cy="975" r="74" fill="#1b2a5e"/>
    <circle cx="128" cy="975" r="74" fill="url(#g-halo-lune)" opacity=".18"/>
    ${etoiles({ x: 70, y: 920, l: 116, h: 110 }, 22, 5)}
    <path d="M62 960 Q128 990 194 960 M60 990 Q128 1016 196 990" stroke="${C.laiton}" stroke-width="1.5" fill="none" opacity=".6"/>
    <path d="M128 901 Q160 975 128 1049 Q96 975 128 901" stroke="${C.laiton}" stroke-width="1.5" fill="none" opacity=".6"/>
    <path d="M80 950 L96 940 L110 952 L124 936" stroke="${C.laitonClair}" stroke-width="1.6" fill="none" opacity=".8"/>
    ${ouvert ? `<ellipse cx="128" cy="912" rx="30" ry="10" fill="#0a0f22"/><path d="M98 912 Q128 860 172 880" fill="#1b2a5e" stroke="${C.laiton}" stroke-width="3"/>` : `<ellipse cx="128" cy="912" rx="30" ry="10" fill="none" stroke="${C.laitonClair}" stroke-width="2.5"/>${[0, 1, 2, 3].map((k) => `<circle cx="${102 + k * 17}" cy="${912 + (k % 3 === 0 ? 3 : -3)}" r="2.6" fill="${C.laitonClair}"/>`).join('')}`}
    <circle cx="128" cy="890" r="6" fill="url(#g-laiton)"/>
  </g>`;
}

function bureau(e: EtatJeu): string {
  const ouvert = e.drapeaux.includes('tiroir_ouvert');
  return `<g filter="url(#f-ombre)">
    <path d="M410 1000 L440 948 L900 948 L900 1010 Z" fill="#4a2a16"/>
    <path d="M410 1000 L900 1010 L900 1030 L410 1022 Z" fill="${C.boisClair}"/>
    <rect x="420" y="1022" width="480" height="190" fill="url(#g-bois-h)"/>
    <rect x="560" y="1054" width="188" height="${ouvert ? 96 : 82}" rx="4" fill="${ouvert ? '#2a160a' : '#6a4024'}" stroke="${C.boisSombre}" stroke-width="3"/>
    ${
      ouvert
        ? `<rect x="552" y="1118" width="204" height="40" fill="url(#g-bois)" stroke="${C.boisSombre}" stroke-width="2"/>`
        : `<rect x="620" y="1084" width="68" height="24" rx="3" fill="url(#g-laiton)" stroke="${C.laitonSombre}"/>
           ${[0, 1, 2, 3].map((k) => `<rect x="${624 + k * 16}" y="1088" width="12" height="16" rx="2" fill="#2a1a0a"/>`).join('')}`
    }
    <g transform="rotate(-6 527 984)">
      <rect x="466" y="962" width="122" height="46" fill="${C.creme}" stroke="#bfae88"/>
      <path d="M478 974 h80 M478 984 h96 M478 994 h70" stroke="${C.encre}" stroke-width="1.6" opacity=".6"/>
      <circle cx="574" cy="998" r="7" fill="#9a1f1f"/>
    </g>
    <path d="M800 960 L800 900 Q805 880 830 878" stroke="${C.encre}" stroke-width="3" fill="none"/>
    <ellipse cx="790" cy="964" rx="22" ry="8" fill="#141414"/>
    <path d="M650 970 l40 -4 l4 18 l-40 4 Z" fill="#3a2a5a"/>
  </g>`;
}

export function dessinerCabinet(e: EtatJeu): string {
  const bougieAllumee = e.inventaire.includes('bougie_allumee');
  return svg(`
    <defs>${papierPeint('pp-cabinet', '#151b3a', '#222c58')}</defs>
    <rect width="900" height="1200" fill="url(#pp-cabinet)"/>
    <rect x="0" y="0" width="900" height="70" fill="${C.boisSombre}"/>
    <rect x="0" y="62" width="900" height="12" fill="url(#g-laiton)" opacity=".6"/>
    <!-- œil-de-bœuf et clair de lune -->
    <circle cx="470" cy="230" r="128" fill="url(#g-laiton)"/>
    <circle cx="470" cy="230" r="116" fill="#0b1336"/>
    <clipPath id="clip-oeil"><circle cx="470" cy="230" r="116"/></clipPath>
    <g clip-path="url(#clip-oeil)">
      <rect x="350" y="110" width="240" height="240" fill="#0d1840"/>
      ${etoiles({ x: 354, y: 114, l: 232, h: 232 }, 60, 3)}
      <circle cx="520" cy="190" r="60" fill="url(#g-halo-lune)"/>
      <circle cx="520" cy="190" r="30" fill="url(#g-lune)"/>
      <circle cx="510" cy="182" r="5" fill="#cfd8f0"/><circle cx="530" cy="200" r="3.5" fill="#cfd8f0"/>
    </g>
    <path d="M354 230 H586 M470 114 V346" stroke="url(#g-laiton)" stroke-width="7"/>
    <circle cx="470" cy="230" r="116" fill="none" stroke="${C.laitonSombre}" stroke-width="4"/>
    <!-- lambris -->
    <rect x="0" y="760" width="900" height="230" fill="${C.boisSombre}"/>
    <rect x="0" y="752" width="900" height="14" fill="url(#g-bois)"/>
    ${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 130 + 14}" y="790" width="104" height="170" rx="4" fill="none" stroke="#1a0d06" stroke-width="3" opacity=".7"/>`).join('')}
    ${plancher(980, '#3a2214', '#1c0f08')}
    ${faisceau('400,330 560,330 760,1200 300,1200', C.luneBleu, 0.16)}
    ${bibliotheque(e)}
    ${porte(e)}
    ${pendule(e)}
    ${cheminee(e)}
    ${tableau(e)}
    ${globe(e)}
    ${bureau(e)}
    <ellipse cx="470" cy="1110" rx="180" ry="40" fill="${C.luneBleu}" opacity=".07"/>
    ${bougieAllumee ? `<circle cx="450" cy="900" r="420" fill="url(#g-halo-flamme)" opacity=".22" style="mix-blend-mode:screen"/>` : ''}
    ${e.drapeaux.includes('bougie_prise') ? '' : `<g class="flamme-scene"><ellipse cx="827" cy="520" rx="7" ry="14" fill="${C.flamme}" opacity="0"/></g>`}
  `);
}
