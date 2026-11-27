import { describe, expect, it } from 'vitest';
import { DEF_ZONES } from '../../src/core/monde';
import { etatInitial, jouer } from '../../src/core/moteur';
import { soluce } from '../../src/core/soluce';
import { ZONES } from '../../src/core/types';
import { HAUTEUR_SCENE, LARGEUR_SCENE } from '../../src/ui/art/commun';
import { dessinerAtelier, ZONES_ATELIER } from '../../src/ui/scenes/atelier';
import { dessinerCabinet, ZONES_CABINET } from '../../src/ui/scenes/cabinet';
import { dessinerCoupole, ZONES_COUPOLE } from '../../src/ui/scenes/coupole';
import { dessinerSerre, ZONES_SERRE } from '../../src/ui/scenes/serre';

const PAR_SALLE = { cabinet: ZONES_CABINET, atelier: ZONES_ATELIER, serre: ZONES_SERRE, coupole: ZONES_COUPOLE };

describe('scènes', () => {
  it('chaque zone a un rectangle tactile dans sa salle, dans les limites de la scène', () => {
    for (const z of ZONES) {
      const r = PAR_SALLE[DEF_ZONES[z].salle][z];
      expect(r, z).toBeDefined();
      expect(r!.x >= 0 && r!.y >= 0 && r!.x + r!.l <= LARGEUR_SCENE && r!.y + r!.h <= HAUTEUR_SCENE, z).toBe(true);
      // Assez grand pour un doigt (≈ 44 px sur un téléphone de 390 px de large).
      expect(Math.min(r!.l, r!.h), z).toBeGreaterThanOrEqual(60);
    }
  });
  it('les scènes se dessinent à chaque étape de la soluce, sans valeur indéfinie', () => {
    let e = etatInitial();
    for (const a of [...soluce(), null]) {
      for (const f of [dessinerCabinet, dessinerAtelier, dessinerSerre, dessinerCoupole]) {
        const svg = f(e);
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/undefined|NaN/);
      }
      if (a) e = jouer(e, [a]).etat;
    }
  });
});
