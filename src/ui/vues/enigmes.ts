import { tournerMolette } from '../../core/enigmes/codes';
import { AXES, assignationValide, diagnostiquer, MOTEUR, RAYONS, SORTIE } from '../../core/enigmes/engrenages';
import { basculer, DEPART, ENTREE, FLEUR, HAUTEUR, LARGEUR, MIROIRS, OBSTACLES, tracer } from '../../core/enigmes/miroirs';
import { DEPART_PLANETAIRE, PLANETES, planetaireAligne, tournerAnneau } from '../../core/enigmes/planetaire';
import { constellationSuivante, DEPART_TRAPPE } from '../../core/enigmes/trappe';
import { TAILLES_ROUAGE, type Constellation, type EnigmeId, type EtatJeu, type Orientation, type ReponseEnigme, type TailleRouage } from '../../core/types';
import { C, rouage } from '../art/commun';
import { COULEURS_PLANETES, dessinPlanetaire } from '../scenes/coupole';
import { h } from '../dom';
import { fondAlidade } from '../habillage/fond-alidade';
import { constellation, svgVue } from './documents';

export interface Rappels {
  /** Soumet une réponse au moteur ; renvoie vrai si l'énigme est résolue. */
  soumettre: (r: ReponseEnigme) => boolean;
  clic: () => void;
}

export interface VueEnigme {
  titre: string;
  consigne: string;
  el: HTMLElement;
}

// ─────────────── Cadenas à molettes ───────────────
function cadenas(enigme: 'tiroir' | 'coffret', r: Rappels): VueEnigme {
  let code = '0000';
  const chiffres: HTMLElement[] = [];
  const molettes = h('div.molettes');
  for (let i = 0; i < 4; i++) {
    const chiffre = h('div.chiffre', { 'data-test': `chiffre-${i}` }, '0');
    chiffres.push(chiffre);
    const tourner = (sens: 1 | -1) => {
      code = tournerMolette(code, i, sens);
      chiffre.textContent = code[i]!;
      chiffre.classList.remove('roule-haut', 'roule-bas');
      void chiffre.offsetWidth;
      chiffre.classList.add(sens > 0 ? 'roule-haut' : 'roule-bas');
      r.clic();
    };
    molettes.append(
      h(
        'div.molette',
        {},
        h('button.fleche', { 'aria-label': `Chiffre ${i + 1} : plus`, 'data-test': `plus-${i}`, on: { click: () => tourner(1) } }, '▲'),
        chiffre,
        h('button.fleche', { 'aria-label': `Chiffre ${i + 1} : moins`, 'data-test': `moins-${i}`, on: { click: () => tourner(-1) } }, '▼'),
      ),
    );
  }
  const boite = h('div.cadenas', {}, molettes);
  const ouvrir = h(
    'button.bouton.principal',
    {
      'data-test': 'valider',
      on: {
        click: () => {
          if (!r.soumettre({ enigme, code })) {
            boite.classList.remove('secoue');
            void boite.offsetWidth;
            boite.classList.add('secoue');
          }
        },
      },
    },
    fondAlidade(),
    'Ouvrir',
  );
  return {
    titre: enigme === 'tiroir' ? 'Le tiroir du bureau' : 'Le coffret de Célestine',
    consigne: enigme === 'tiroir' ? 'Un cadenas à quatre molettes.' : 'Un coffret de voyage verrouillé par quatre molettes de laiton.',
    el: h('div.enigme-cadenas', {}, boite, ouvrir),
  };
}

// ─────────────── Engrenages ───────────────
function engrenages(r: Rappels): VueEnigme {
  const axes: (TailleRouage | null)[] = [null, null, null];
  const u = 42;
  const ox = 30;
  const oy = 24;
  const X = (x: number) => ox + x * u;
  const Y = (y: number) => oy + y * u;
  const zone = h('div.engrenages-zone');
  const statut = h('p.statut');
  const reserve = h('div.reserve');
  let resolu = false;

  const dessiner = () => {
    const d = diagnostiquer(axes);
    const tourne = (k: number) => (!d.collision && k <= d.entraines ? (k % 2 === 0 ? 'tourne' : 'tourne-inverse') : '');
    let s = rouage(X(MOTEUR.pos.x), Y(MOTEUR.pos.y), MOTEUR.rayon * u, 18, 'url(#g-cuivre)', 'tourne');
    AXES.forEach((a, i) => {
      const t = axes[i];
      s += t
        ? rouage(X(a.x), Y(a.y), RAYONS[t] * u, t === 'petit' ? 12 : t === 'moyen' ? 18 : 24, t === 'moyen' ? '#9aa0aa' : 'url(#g-laiton)', tourne(i + 1))
        : `<circle cx="${X(a.x)}" cy="${Y(a.y)}" r="${u * 0.55}" fill="none" stroke="${C.laitonClair}" stroke-width="2" stroke-dasharray="5 5" opacity=".6"/><circle cx="${X(a.x)}" cy="${Y(a.y)}" r="7" fill="#0d0805" stroke="${C.laiton}" stroke-width="3"/>`;
    });
    s += rouage(X(SORTIE.pos.x), Y(SORTIE.pos.y), SORTIE.rayon * u, 12, 'url(#g-cuivre)', d.resolu ? tourne(4) : '');
    s += `<text x="${X(MOTEUR.pos.x)}" y="${Y(MOTEUR.pos.y) - MOTEUR.rayon * u - 6}" text-anchor="middle" class="etiquette">ressort</text>
      <text x="${X(SORTIE.pos.x)}" y="${Y(SORTIE.pos.y) + SORTIE.rayon * u + 18}" text-anchor="middle" class="etiquette">hibou</text>`;
    // Pastilles de liaison.
    const corps = [MOTEUR.pos, ...AXES, SORTIE.pos];
    d.liaisons.forEach((l, i) => {
      const a = corps[i]!;
      const b = corps[i + 1]!;
      const mx = (X(a.x) + X(b.x)) / 2;
      const my = (Y(a.y) + Y(b.y)) / 2;
      const couleur = l === 'engrene' ? '#7ee0a0' : l === 'vide' ? 'transparent' : '#ff7a6a';
      if (l !== 'vide') s += `<circle cx="${mx}" cy="${my}" r="7" fill="${couleur}" stroke="#000" stroke-width="1.5"/>`;
    });
    zone.innerHTML = svgVue(`0 0 ${X(7.2)} ${Y(9)}`, `<rect width="100%" height="100%" rx="12" fill="#2a1c10"/>${s}`);
    // Zones tactiles par-dessus les axes.
    AXES.forEach((a, i) => {
      const b = h('button.axe', {
        'data-test': `axe-${i}`,
        'aria-label': `Axe ${i + 1} : ${axes[i] ?? 'vide'}`,
        style: `left:${(X(a.x) / X(7.2)) * 100}%;top:${(Y(a.y) / Y(9)) * 100}%`,
        on: { click: () => changer(i) },
      });
      zone.append(b);
    });
    statut.textContent = d.resolu
      ? 'Tout s’entraîne !'
      : d.collision
        ? 'Deux rouages se chevauchent : le mécanisme est bloqué.'
        : axes.every((x) => x === null)
          ? 'Touche un axe pour y poser un rouage.'
          : `Liaisons qui entraînent : ${d.entraines} sur 4.`;
    reserve.innerHTML = TAILLES_ROUAGE.map((t) => `<span class="rouage-dispo ${axes.includes(t) ? 'pose' : ''}">${t}</span>`).join('');
    if (d.resolu && !resolu) {
      resolu = true;
      window.setTimeout(() => r.soumettre({ enigme: 'engrenages', axes: [...axes] }), 900);
    }
  };
  const changer = (i: number) => {
    if (resolu) return;
    const cycle: (TailleRouage | null)[] = [null, ...TAILLES_ROUAGE];
    let k = cycle.indexOf(axes[i] ?? null);
    for (let n = 0; n < cycle.length; n++) {
      k = (k + 1) % cycle.length;
      const essai = [...axes];
      essai[i] = cycle[k]!;
      if (assignationValide(essai)) {
        axes[i] = cycle[k]!;
        break;
      }
    }
    r.clic();
    dessiner();
  };
  dessiner();
  return {
    titre: "Le panneau d'engrenages",
    consigne: 'Pose tes trois rouages (petit, moyen, grand) sur les axes pour relier le ressort au hibou. Touche un axe pour changer de rouage.',
    el: h('div.enigme-engrenages', {}, zone, statut, h('div.reserve-titre', {}, 'Rouages : '), reserve),
  };
}

// ─────────────── Miroirs ───────────────
function miroirs(r: Rappels): VueEnigme {
  let o: Orientation[] = [...DEPART];
  const t = 60;
  const zone = h('div.miroirs-zone');
  let resolu = false;
  const dessiner = () => {
    const tr = tracer(o);
    let s = `<rect width="${LARGEUR * t}" height="${HAUTEUR * t + 40}" rx="10" fill="#10261f"/>`;
    for (let y = 0; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) s += `<rect x="${x * t + 2}" y="${y * t + 42}" width="${t - 4}" height="${t - 4}" rx="6" fill="#163a30" opacity=".7"/>`;
    s += `<rect x="${ENTREE.x * t + 8}" y="0" width="${t - 16}" height="30" rx="4" fill="#a9bfee" opacity=".5"/><text x="${ENTREE.x * t + t / 2}" y="20" text-anchor="middle" class="etiquette" fill="#0b1028">lune</text>`;
    for (const ob of OBSTACLES) s += `<g><rect x="${ob.x * t + 10}" y="${ob.y * t + 50}" width="${t - 20}" height="${t - 20}" rx="6" fill="#a0583a" stroke="#5e2a14" stroke-width="2"/><path d="M${ob.x * t + t / 2} ${ob.y * t + 52} q-14 -14 -4 -26 M${ob.x * t + t / 2} ${ob.y * t + 52} q14 -12 6 -24" stroke="#3a7a60" stroke-width="4" fill="none"/></g>`;
    const fx = FLEUR.x * t + t / 2;
    const fy = FLEUR.y * t + 40 + t / 2;
    s += `<g>${Array.from({ length: 6 }, (_, i) => `<ellipse cx="${fx}" cy="${fy - 10}" rx="7" ry="16" fill="${tr.issue === 'fleur' ? '#fff' : '#cfc8e8'}" transform="rotate(${i * 60} ${fx} ${fy})"/>`).join('')}<circle cx="${fx}" cy="${fy}" r="6" fill="#ffe9a0"/></g>`;
    const pts = [`${ENTREE.x * t + t / 2},30`, ...tr.chemin.map((c) => `${c.x * t + t / 2},${c.y * t + 40 + t / 2}`)].join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="#a9bfee" stroke-width="14" opacity=".35" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="#f2f6ff" stroke-width="4" stroke-linejoin="round" class="rayon"/>`;
    MIROIRS.forEach((m, i) => {
      const cx = m.x * t + t / 2;
      const cy = m.y * t + 40 + t / 2;
      const d = o[i] === '/' ? 1 : -1;
      s += `<circle cx="${cx}" cy="${cy}" r="${t * 0.42}" fill="url(#g-laiton)" opacity=".9"/><line x1="${cx - 18}" y1="${cy + 18 * d}" x2="${cx + 18}" y2="${cy - 18 * d}" stroke="#eef3ff" stroke-width="7" stroke-linecap="round"/>`;
    });
    zone.innerHTML = svgVue(`0 0 ${LARGEUR * t} ${HAUTEUR * t + 40}`, s);
    MIROIRS.forEach((m, i) =>
      zone.append(
        h('button.case-miroir', {
          'data-test': `miroir-${i}`,
          'aria-label': `Miroir ${i + 1}`,
          style: `left:${((m.x + 0.5) / LARGEUR) * 100}%;top:${((m.y * t + 40 + t / 2) / (HAUTEUR * t + 40)) * 100}%;width:${(100 / LARGEUR) * 0.9}%`,
          on: {
            click: () => {
              if (resolu) return;
              o = basculer(o, i);
              r.clic();
              dessiner();
            },
          },
        }),
      ),
    );
    if (tr.issue === 'fleur' && !resolu) {
      resolu = true;
      window.setTimeout(() => r.soumettre({ enigme: 'miroirs', orientations: [...o] }), 900);
    }
  };
  dessiner();
  return {
    titre: 'Le banc de miroirs',
    consigne: 'Touche un miroir pour le basculer. Amène le rayon de lune jusqu’à la fleur, sans toucher les pots.',
    el: h('div.enigme-miroirs', {}, zone),
  };
}

// ─────────────── Trappe aux constellations ───────────────
function trappe(r: Rappels): VueEnigme {
  const s: Constellation[] = [...DEPART_TRAPPE];
  const boite = h('div.trappe');
  const cadrans = s.map((_, i) => {
    const b = h('button.cadran', {
      'data-test': `cadran-${i}`,
      'aria-label': `Cadran ${i + 1}`,
      on: {
        click: () => {
          s[i] = constellationSuivante(s[i]!);
          r.clic();
          maj();
        },
      },
    });
    boite.append(h('div.cadran-bloc', {}, h('span.numero', {}, String(i + 1)), b));
    return b;
  });
  const maj = () =>
    cadrans.forEach((b, i) => {
      b.innerHTML = svgVue('0 0 100 100', `<circle cx="50" cy="50" r="48" fill="#141c48" stroke="url(#g-laiton)" stroke-width="4"/>${constellation(s[i]!, 18, 18, 64, '#f3e6c0')}`);
      b.dataset.valeur = s[i]!;
    });
  maj();
  const levier = h(
    'button.bouton.principal',
    {
      'data-test': 'valider',
      on: {
        click: () => {
          if (!r.soumettre({ enigme: 'trappe', symboles: [...s] })) {
            boite.classList.remove('secoue');
            void boite.offsetWidth;
            boite.classList.add('secoue');
          }
        },
      },
    },
    fondAlidade(),
    'Tirer le levier',
  );
  return {
    titre: 'La trappe du plafond',
    consigne: 'Quatre cadrans d’étoiles. Touche-les pour faire défiler les constellations.',
    el: h('div.enigme-trappe', {}, boite, levier),
  };
}

// ─────────────── Planétaire ───────────────
function planetaire(r: Rappels): VueEnigme {
  let a = [...DEPART_PLANETAIRE];
  const zone = h('div.planetaire-zone');
  let resolu = false;
  const dessiner = () => {
    zone.innerHTML = svgVue('0 0 440 300', `<rect width="440" height="300" rx="12" fill="#101632"/>${dessinPlanetaire(220, 150, 1.05, a, true, 0.62)}`);
  };
  const commandes = h(
    'div.commandes-planetes',
    {},
    ...PLANETES.map((p, i) =>
      h(
        'div.commande',
        {},
        h('button.fleche', { 'data-test': `moins-${i}`, 'aria-label': `${p} : reculer`, on: { click: () => tourner(i, -1) } }, '↺'),
        h('span.nom-planete', { style: `--c:${COULEURS_PLANETES[i]}` }, p),
        h('button.fleche', { 'data-test': `plus-${i}`, 'aria-label': `${p} : avancer`, on: { click: () => tourner(i, 1) } }, '↻'),
      ),
    ),
  );
  const tourner = (i: number, sens: 1 | -1) => {
    if (resolu) return;
    a = tournerAnneau(a, i, sens);
    r.clic();
    dessiner();
    if (planetaireAligne(a)) {
      resolu = true;
      window.setTimeout(() => r.soumettre({ enigme: 'planetaire', anneaux: [...a] }), 700);
    }
  };
  dessiner();
  return {
    titre: 'Le planétaire',
    consigne: 'Faites tourner les planètes. Les anneaux sont liés : chaque anneau entraîne aussi le suivant.',
    el: h('div.enigme-planetaire', {}, zone, commandes),
  };
}

export function creerEnigme(id: EnigmeId, _etat: EtatJeu, r: Rappels): VueEnigme {
  switch (id) {
    case 'tiroir':
    case 'coffret':
      return cadenas(id, r);
    case 'engrenages':
      return engrenages(r);
    case 'miroirs':
      return miroirs(r);
    case 'trappe':
      return trappe(r);
    case 'planetaire':
      return planetaire(r);
  }
}
