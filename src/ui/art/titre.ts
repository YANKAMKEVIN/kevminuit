import { C, etoiles } from './commun';

/** Affiche de titre : l'observatoire du Mont-Ardent sous la lune, la comète au-dessus de la coupole. */
export function afficheTitre(comete = true): string {
  return `<svg viewBox="0 0 900 1400" preserveAspectRatio="xMidYMid slice" class="affiche" aria-hidden="true">
  <defs>
    <linearGradient id="t-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050818"/><stop offset=".55" stop-color="#17205a"/><stop offset="1" stop-color="#3a3a78"/></linearGradient>
    <linearGradient id="t-mont" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1f44"/><stop offset="1" stop-color="#070a1c"/></linearGradient>
    <radialGradient id="t-lueur" cx=".5" cy=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".9"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="900" height="1400" fill="url(#t-ciel)"/>
  ${etoiles({ x: 0, y: 0, l: 900, h: 1000 }, 260, 101)}
  <path d="M0 640 Q300 560 900 620" stroke="#a9bfee" stroke-width="140" opacity=".05" fill="none"/>
  <circle cx="690" cy="260" r="200" fill="url(#g-halo-lune)"/>
  <circle cx="690" cy="260" r="74" fill="url(#g-lune)"/>
  <circle cx="668" cy="240" r="12" fill="#cfd8f0"/><circle cx="712" cy="286" r="8" fill="#cfd8f0"/><circle cx="700" cy="228" r="5" fill="#cfd8f0"/>
  ${
    comete
      ? `<g class="comete-titre"><path d="M80 120 Q260 260 410 470" stroke="#dfeaff" stroke-width="60" opacity=".10" fill="none" filter="url(#f-flou-leger)"/>
    <path d="M110 140 Q270 270 412 470" stroke="#dfeaff" stroke-width="16" opacity=".25" fill="none"/>
    <path d="M150 170 Q290 285 414 470" stroke="#fff" stroke-width="4" opacity=".8" fill="none"/>
    <circle cx="416" cy="474" r="14" fill="#fff"/><circle cx="416" cy="474" r="60" fill="url(#g-halo-lune)"/></g>`
      : ''
  }
  <path d="M0 1400 L0 1010 Q120 940 220 960 Q320 900 400 880 L520 870 Q600 900 700 960 Q800 990 900 980 L900 1400 Z" fill="url(#t-mont)"/>
  <path d="M0 1400 L0 1140 Q200 1090 420 1130 Q640 1080 900 1120 L900 1400 Z" fill="#05060f"/>
  <!-- observatoire -->
  <g>
    <rect x="370" y="760" width="190" height="130" fill="#20264e" stroke="#0b0e22" stroke-width="3"/>
    <rect x="350" y="880" width="230" height="20" fill="#141836"/>
    <path d="M370 760 A95 95 0 0 1 560 760 Z" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="3"/>
    ${[-60, -30, 0, 30, 60].map((k) => `<path d="M${465 + k * 1.4} 760 Q${465 + k * 0.6} 690 465 666" stroke="${C.laitonSombre}" stroke-width="3" fill="none" opacity=".6"/>`).join('')}
    <path d="M450 668 L480 668 L486 760 L444 760 Z" fill="#0a0d22"/>
    <rect x="452" y="640" width="22" height="70" fill="url(#g-laiton-v)" transform="rotate(-24 465 700)"/>
    <rect x="300" y="800" width="70" height="90" fill="#1a1f44" stroke="#0b0e22" stroke-width="3"/>
    <path d="M296 800 L335 770 L374 800 Z" fill="#141836"/>
    <rect x="560" y="820" width="60" height="70" fill="#1a1f44" stroke="#0b0e22" stroke-width="3"/>
    ${[[392, 800], [430, 800], [500, 800], [538, 800], [318, 830], [580, 840]].map(([x, y]) => `<rect x="${x}" y="${y}" width="16" height="26" rx="8" fill="#ffcf7a"/><circle cx="${x! + 8}" cy="${y! + 13}" r="30" fill="url(#t-lueur)" opacity=".5"/>`).join('')}
    <circle cx="465" cy="800" r="18" fill="#ffcf7a" opacity=".9"/><circle cx="465" cy="800" r="60" fill="url(#t-lueur)" opacity=".7"/>
  </g>
  ${[[120, 1030], [180, 1000], [760, 1040], [820, 1060]].map(([x, y]) => `<path d="M${x} ${y} l-22 70 h44 Z" fill="#070a1c"/>`).join('')}
  </svg>`;
}
