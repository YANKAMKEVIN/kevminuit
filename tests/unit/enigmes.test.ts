import { describe, expect, it } from 'vitest';
import { CODE_COFFRET, CODE_TIROIR, normaliserCode, tournerMolette } from '../../src/core/enigmes/codes';
import { assignationValide, diagnostiquer } from '../../src/core/enigmes/engrenages';
import { basculer, DEPART, MIROIRS, solutions, tracer } from '../../src/core/enigmes/miroirs';
import { CIBLE_PLANETAIRE, coupsPlanetaire, DEPART_PLANETAIRE, planetaireAligne, tournerAnneau } from '../../src/core/enigmes/planetaire';
import { CODE_TRAPPE, constellationSuivante, DEPART_TRAPPE, trappeCorrecte } from '../../src/core/enigmes/trappe';
import { CONSTELLATIONS, TAILLES_ROUAGE, type TailleRouage } from '../../src/core/types';

describe('cadenas', () => {
  it('les codes sont distincts et à 4 chiffres', () => {
    expect(CODE_TIROIR).toMatch(/^\d{4}$/);
    expect(CODE_COFFRET).toMatch(/^\d{4}$/);
    expect(CODE_TIROIR).not.toBe(CODE_COFFRET);
  });
  it('les molettes bouclent de 9 à 0 et de 0 à 9', () => {
    expect(tournerMolette('0090', 2, 1)).toBe('0000');
    expect(tournerMolette('0000', 0, -1)).toBe('9000');
  });
  it('normalise les saisies', () => {
    expect(normaliserCode('10 h 40')).toBe('1040');
    expect(normaliserCode('123456')).toBe('1234');
  });
  it('on atteint chaque code depuis 0000 à la molette', () => {
    for (const code of [CODE_TIROIR, CODE_COFFRET]) {
      let c = '0000';
      for (let i = 0; i < 4; i++) for (let k = 0; k < Number(code[i]); k++) c = tournerMolette(c, i, 1);
      expect(c).toBe(code);
    }
  });
});

describe('engrenages', () => {
  const toutes: (TailleRouage | null)[][] = [];
  for (const a of [...TAILLES_ROUAGE, null]) for (const b of [...TAILLES_ROUAGE, null]) for (const c of [...TAILLES_ROUAGE, null]) toutes.push([a, b, c]);

  it('une seule combinaison fait tourner le hibou', () => {
    const ok = toutes.filter((x) => diagnostiquer(x).resolu);
    expect(ok).toEqual([['grand', 'petit', 'moyen']]);
  });
  it('les axes vides et les chevauchements sont diagnostiqués', () => {
    expect(diagnostiquer([null, null, null]).liaisons).toEqual(['vide', 'vide', 'vide', 'vide']);
    const d = diagnostiquer(['grand', 'grand', null]);
    expect(d.collision).toBe(true);
    expect(d.entraines).toBe(0);
  });
  it('compte les rouages entraînés depuis le moteur', () => {
    expect(diagnostiquer(['grand', null, null]).entraines).toBe(1);
    expect(diagnostiquer(['grand', 'petit', null]).entraines).toBe(2);
  });
  it('refuse le même rouage sur deux axes', () => {
    expect(assignationValide(['petit', 'petit', null])).toBe(false);
    expect(assignationValide(['grand', 'petit', 'moyen'])).toBe(true);
  });
});

describe('miroirs', () => {
  it('a exactement une solution, qui utilise les cinq miroirs', () => {
    const s = solutions();
    expect(s).toHaveLength(1);
    const t = tracer(s[0]!);
    expect(t.issue).toBe('fleur');
    for (const m of MIROIRS) expect(t.chemin.some((c) => c.x === m.x && c.y === m.y)).toBe(true);
  });
  it('le départ n’éclaire pas la fleur', () => {
    expect(tracer(DEPART).issue).not.toBe('fleur');
  });
  it('basculer un miroir est réversible', () => {
    expect(basculer(basculer(DEPART, 2), 2)).toEqual([...DEPART]);
    expect(basculer(DEPART, 0)[0]).toBe('\\');
  });
  it('le tracé s’arrête toujours', () => {
    for (let m = 0; m < 32; m++) {
      const o = MIROIRS.map((_, i) => ((m >> i) & 1 ? '\\' : '/') as '/' | '\\');
      expect(['fleur', 'obstacle', 'mur', 'boucle']).toContain(tracer(o).issue);
    }
  });
});

describe('trappe', () => {
  it('le code est correct et le départ ne l’est pas', () => {
    expect(trappeCorrecte(CODE_TRAPPE)).toBe(true);
    expect(trappeCorrecte(DEPART_TRAPPE)).toBe(false);
    expect(trappeCorrecte(['dragon', 'lyre', 'cygne'])).toBe(false);
  });
  it('les molettes font le tour des six constellations', () => {
    let c: (typeof CONSTELLATIONS)[number] = CONSTELLATIONS[0];
    for (let i = 0; i < CONSTELLATIONS.length; i++) c = constellationSuivante(c);
    expect(c).toBe(CONSTELLATIONS[0]);
    expect(constellationSuivante('lyre', -1)).toBe('orion');
  });
});

describe('planétaire', () => {
  it('tourner un anneau entraîne le suivant, pas le précédent', () => {
    expect(tournerAnneau([0, 0, 0, 0], 1, 1)).toEqual([0, 1, 1, 0]);
    expect(tournerAnneau([0, 0, 0, 0], 3, 1)).toEqual([0, 0, 0, 1]);
    expect(tournerAnneau([0, 0, 0, 0], 0, -1)).toEqual([7, 7, 0, 0]);
  });
  it('les coups calculés atteignent la cible depuis n’importe quel départ', () => {
    for (let essai = 0; essai < 200; essai++) {
      const depart = [0, 1, 2, 3].map((i) => (essai * (i + 3) * 7) % 8);
      let a = [...depart];
      coupsPlanetaire(depart).forEach((n, i) => {
        for (let k = 0; k < n; k++) a = tournerAnneau(a, i, 1);
      });
      expect(planetaireAligne(a)).toBe(true);
    }
  });
  it('le départ n’est pas aligné', () => {
    expect(planetaireAligne(DEPART_PLANETAIRE)).toBe(false);
    expect(planetaireAligne(CIBLE_PLANETAIRE)).toBe(true);
  });
});
