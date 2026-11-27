import { AXES, MOTEUR, RAYONS, SORTIE } from '../../core/enigmes/engrenages';
import type { EtatJeu, ZoneId } from '../../core/types';
import { C, faisceau, plancher, rouage, svg, type Rect } from '../art/commun';

/** L'Atelier des rouages : hibou automate, panneau d'engrenages, porte vitrée de la serre, établi. */
export const ZONES_ATELIER: Partial<Record<ZoneId, Rect>> = {
  hibou: { x: 40, y: 160, l: 200, h: 360 },
  mecanisme: { x: 272, y: 150, l: 372, h: 410 },
  porte_serre: { x: 680, y: 370, l: 204, h: 630 },
  porte_cabinet: { x: 10, y: 560, l: 170, h: 440 },
  etagere: { x: 200, y: 580, l: 240, h: 90 },
  etau: { x: 500, y: 740, l: 170, h: 140 },
  etabli: { x: 190, y: 830, l: 300, h: 90 },
};

/** Coordonnées du panneau : unité du puzzle → pixels de la scène. */
const P = { x0: 300, y0: 190, u: 40 };
const px = (x: number) => P.x0 + x * P.u;
const py = (y: number) => P.y0 + y * P.u;

function panneau(e: EtatJeu): string {
  const poses = e.drapeaux.includes('engrenages_poses');
  const tourne = poses ? 'tourne' : '';
  const axes = poses ? (['grand', 'petit', 'moyen'] as const) : [null, null, null];
  let g = `<rect x="276" y="154" width="364" height="400" rx="16" fill="url(#g-laiton)" stroke="${C.laitonSombre}" stroke-width="4" filter="url(#f-ombre)"/>
    <rect x="290" y="168" width="336" height="372" rx="10" fill="#2a1c10"/>
    ${[0, 1, 2, 3].map((k) => `<circle cx="${292 + (k % 2) * 332}" cy="${170 + Math.floor(k / 2) * 368}" r="6" fill="${C.laitonClair}"/>`).join('')}`;
  g += rouage(px(MOTEUR.pos.x), py(MOTEUR.pos.y), MOTEUR.rayon * P.u, 18, 'url(#g-cuivre)', tourne ? 'tourne' : '');
  g += `<circle cx="${px(MOTEUR.pos.x)}" cy="${py(MOTEUR.pos.y)}" r="14" fill="#1a0f08" stroke="${C.laitonClair}" stroke-width="2"/>
    <path d="M${px(MOTEUR.pos.x)} ${py(MOTEUR.pos.y)} m-8 0 a8 8 0 1 1 8 8" stroke="${C.laitonClair}" stroke-width="2" fill="none"/>`;
  AXES.forEach((a, i) => {
    const t = axes[i];
    if (t) g += rouage(px(a.x), py(a.y), RAYONS[t] * P.u, t === 'petit' ? 12 : t === 'moyen' ? 18 : 24, t === 'moyen' ? 'url(#g-laiton)' : 'url(#g-laiton)', i % 2 === 0 ? 'tourne-inverse' : 'tourne');
    else g += `<circle cx="${px(a.x)}" cy="${py(a.y)}" r="8" fill="#0d0805" stroke="${C.laiton}" stroke-width="3"/><circle cx="${px(a.x)}" cy="${py(a.y)}" r="22" fill="none" stroke="${C.laiton}" stroke-width="1.5" stroke-dasharray="4 5" opacity=".5"/>`;
  });
  g += rouage(px(SORTIE.pos.x), py(SORTIE.pos.y), SORTIE.rayon * P.u, 12, 'url(#g-cuivre)', poses ? 'tourne-inverse' : '');
  if (!poses) g += rouage(560, 470, RAYONS.grand * P.u * 0.6, 24, 'url(#g-laiton)');
  g += `<path d="M${px(SORTIE.pos.x) - 40} ${py(SORTIE.pos.y)} L240 ${py(SORTIE.pos.y)} L240 420" stroke="url(#g-laiton-v)" stroke-width="6" fill="none"/>`;
  return g;
}

function hibou(e: EtatJeu): string {
  const eveille = e.drapeaux.includes('hibou_ouvert');
  const yeux = eveille ? '#ffcf5a' : '#5a4a2a';
  return `<g filter="url(#f-ombre)" class="${eveille ? 'hibou-eveille' : ''}">
    <rect x="40" y="470" width="200" height="16" rx="4" fill="url(#g-bois)"/>
    <path d="M60 486 L60 520 L80 520" stroke="${C.boisSombre}" stroke-width="6" fill="none"/>
    <path d="M140 470 C70 470 70 300 140 250 C210 300 210 470 140 470 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/>
    ${eveille ? `<path d="M90 360 C40 330 40 430 88 450 Z" fill="url(#g-laiton)" class="aile-g"/><path d="M190 360 C240 330 240 430 192 450 Z" fill="url(#g-laiton)" class="aile-d"/>` : ''}
    <path d="M140 260 C100 240 92 210 104 190 L118 214 C128 206 152 206 162 214 L176 190 C188 210 180 240 140 260 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="3"/>
    <circle cx="118" cy="300" r="26" fill="url(#g-laiton)"/><circle cx="162" cy="300" r="26" fill="url(#g-laiton)"/>
    <circle cx="118" cy="300" r="15" fill="${yeux}"/><circle cx="162" cy="300" r="15" fill="${yeux}"/>
    ${eveille ? `<circle cx="118" cy="300" r="26" fill="url(#g-halo-flamme)" opacity=".6"/><circle cx="162" cy="300" r="26" fill="url(#g-halo-flamme)" opacity=".6"/>` : ''}
    <circle cx="118" cy="300" r="6" fill="#1a0f08"/><circle cx="162" cy="300" r="6" fill="#1a0f08"/>
    <path d="M132 322 L148 322 L140 342 Z" fill="${C.laitonSombre}"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${108 + (i % 3) * 22} ${370 + Math.floor(i / 3) * 26} q11 14 22 0" stroke="#5e2a14" stroke-width="2.5" fill="none"/>`).join('')}
    <path d="M118 470 l-8 12 M128 470 l0 14 M152 470 l0 14 M162 470 l8 12" stroke="${C.laitonSombre}" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}

function porteSerre(e: EtatJeu): string {
  const ouverte = e.drapeaux.includes('porte_serre_ouverte');
  return `<g>
    <rect x="684" y="374" width="196" height="626" fill="#1a0f08"/>
    <rect x="696" y="386" width="172" height="606" fill="${ouverte ? '#2f6a55' : '#163a30'}"/>
    <circle cx="782" cy="560" r="${ouverte ? 220 : 140}" fill="#9fe0c0" opacity="${ouverte ? 0.3 : 0.12}" filter="url(#f-flou)"/>
    ${[0, 1, 2].map((k) => `<path d="M${710 + k * 50} 990 C${700 + k * 50} 900 ${740 + k * 50} 860 ${720 + k * 50} 760" stroke="#0e2a20" stroke-width="10" fill="none" opacity=".8"/>`).join('')}
    ${ouverte ? `<rect x="696" y="386" width="40" height="606" fill="url(#g-bois-h)" opacity=".9"/>` : `
    <g fill="none" stroke="${C.laitonSombre}" stroke-width="6"><rect x="696" y="386" width="172" height="606"/><path d="M782 386 V992 M696 590 H868 M696 790 H868"/></g>
    <path d="M700 400 L760 400 L700 520 Z" fill="#fff" opacity=".07"/>
    <circle cx="856" cy="700" r="10" fill="url(#g-laiton)"/><path d="M846 712 q10 22 20 0" fill="none" stroke="${C.vert}" stroke-width="3"/><path d="M852 690 l-6 -14 l12 4 Z" fill="${C.vert}"/>
    <rect x="851" y="716" width="10" height="16" rx="2" fill="#0a0604"/>`}
  </g>`;
}

function porteCabinet(): string {
  return `<g>
    <path d="M14 1000 L14 600 Q14 560 60 560 L170 560 L170 1000 Z" fill="${C.boisSombre}"/>
    <path d="M26 1000 L26 610 Q26 574 64 574 L158 574 L158 1000 Z" fill="#3a1f0c"/>
    <path d="M26 1000 L26 610 Q26 574 64 574 L158 574 L158 1000 Z" fill="url(#g-halo-lune)" opacity=".18"/>
    <path d="M92 760 l-26 26 l26 26 M66 786 h50" stroke="${C.laitonClair}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>
  </g>`;
}

function etagere(e: EtatJeu): string {
  return `<g filter="url(#f-ombre)">
    <rect x="196" y="664" width="250" height="14" fill="url(#g-bois)"/>
    <path d="M210 678 l0 26 l20 -26" fill="${C.boisSombre}"/><path d="M432 678 l0 26 l-20 -26" fill="${C.boisSombre}"/>
    <!-- lampe à huile -->
    <ellipse cx="262" cy="660" rx="30" ry="8" fill="url(#g-laiton)"/>
    <path d="M240 660 Q238 630 262 622 Q286 630 284 660 Z" fill="url(#g-laiton)"/>
    <path d="M248 622 Q246 560 262 548 Q278 560 276 622 Z" fill="#fff" opacity=".28" stroke="#fff3" stroke-width="2"/>
    <ellipse cx="262" cy="584" rx="6" ry="13" fill="${C.flamme}" class="flamme"/>
    <circle cx="262" cy="584" r="150" fill="url(#g-halo-flamme)" opacity=".55" style="mix-blend-mode:screen"/>
    ${
      e.drapeaux.includes('burette_prise')
        ? ''
        : `<g><path d="M350 660 L350 626 Q352 610 372 610 Q392 610 394 626 L394 660 Z" fill="url(#g-cuivre)" stroke="#5e2a14" stroke-width="2"/>
      <path d="M372 610 L372 600 L420 570" stroke="url(#g-laiton)" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M394 630 q18 4 12 20" stroke="#5e2a14" stroke-width="4" fill="none"/></g>`
    }
    <rect x="300" y="636" width="34" height="28" fill="#4a5a6a"/><rect x="304" y="626" width="26" height="12" fill="#5a6a7a"/>
  </g>`;
}

function etabli(e: EtatJeu): string {
  const desserre = e.drapeaux.includes('etau_desserre');
  return `<g filter="url(#f-ombre)">
    <path d="M100 900 L150 830 L760 830 L810 900 Z" fill="#6a4024"/>
    <rect x="100" y="900" width="710" height="34" fill="url(#g-bois)"/>
    <rect x="120" y="934" width="40" height="266" fill="${C.bois}"/><rect x="750" y="934" width="40" height="266" fill="${C.bois}"/>
    <rect x="160" y="980" width="590" height="18" fill="${C.boisSombre}"/>
    ${Array.from({ length: 14 }, (_, i) => `<path d="M${180 + i * 38} ${860 + (i % 3) * 10} q6 -4 10 2" stroke="${C.laitonClair}" stroke-width="2" fill="none" opacity=".6"/>`).join('')}
    ${rouage(560, 880, 14, 10, 'url(#g-laiton)')}${rouage(600, 870, 9, 8, 'url(#g-laiton)')}
    ${
      e.drapeaux.includes('tournevis_pris')
        ? ''
        : `<g transform="rotate(-8 300 870)"><rect x="236" y="862" width="70" height="16" rx="7" fill="#c8a46a" stroke="#6a4a20" stroke-width="2"/>
      <rect x="306" y="866" width="80" height="7" fill="#c9ced6" stroke="#6a7078"/><path d="M386 866 l10 3 l-10 4 Z" fill="#c9ced6"/></g>`
    }
    <!-- étau -->
    <rect x="520" y="800" width="130" height="36" rx="4" fill="#4a5058" stroke="#22262a" stroke-width="2"/>
    <rect x="534" y="760" width="36" height="46" fill="#5a6068" stroke="#22262a" stroke-width="2"/>
    <rect x="${desserre ? 616 : 596}" y="760" width="36" height="46" fill="#5a6068" stroke="#22262a" stroke-width="2"/>
    <rect x="650" y="808" width="40" height="10" fill="#8a9098"/><rect x="686" y="790" width="8" height="46" rx="3" fill="#8a9098"/>
    ${desserre ? '' : `${rouage(584, 770, 30, 18, '#8a8f98')}<path d="M530 820 q30 -8 60 4 q30 8 60 -2" stroke="#8a4a20" stroke-width="5" fill="none" opacity=".75"/>`}
  </g>`;
}

export function dessinerAtelier(e: EtatJeu): string {
  return svg(`
    <defs>
      <pattern id="briques" width="120" height="60" patternUnits="userSpaceOnUse">
        <rect width="120" height="60" fill="#3a1e14"/>
        <rect x="2" y="2" width="56" height="26" fill="#4e2a1c"/><rect x="62" y="2" width="56" height="26" fill="#47261a"/>
        <rect x="-28" y="32" width="56" height="26" fill="#4a281a"/><rect x="32" y="32" width="56" height="26" fill="#52301f"/><rect x="92" y="32" width="56" height="26" fill="#4a281a"/>
      </pattern>
    </defs>
    <rect width="900" height="1200" fill="url(#briques)"/>
    <rect width="900" height="1200" fill="#0b1028" opacity=".45"/>
    <rect x="0" y="0" width="900" height="90" fill="${C.boisSombre}"/>
    ${[120, 380, 640].map((x) => `<rect x="${x}" y="0" width="34" height="96" fill="${C.bois}"/>`).join('')}
    ${rouage(820, 140, 70, 26, 'url(#g-laiton)', 'tourne-lent')}${rouage(720, 230, 40, 16, 'url(#g-cuivre)', 'tourne-lent-inverse')}
    ${plancher(1000, '#2a1810', '#140a05')}
    ${faisceau('230,560 300,560 520,1200 40,1200', C.flamme, 0.12)}
    ${porteCabinet()}
    ${hibou(e)}
    ${panneau(e)}
    ${porteSerre(e)}
    ${etagere(e)}
    ${etabli(e)}
    <circle cx="262" cy="600" r="420" fill="url(#g-halo-flamme)" opacity=".16" style="mix-blend-mode:screen"/>
  `);
}
