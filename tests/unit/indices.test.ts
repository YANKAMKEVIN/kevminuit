import { describe, expect, it } from 'vitest';
import { indiceCourant, OBJECTIFS, objectifCourant, progression } from '../../src/core/indices';
import { appliquer, etatInitial, jouer } from '../../src/core/moteur';
import { avantMinuit, bilan, heureRecit } from '../../src/core/score';
import { soluce } from '../../src/core/soluce';

describe('indices', () => {
  it('le premier indice parle de la lettre', () => {
    expect(indiceCourant(etatInitial()).objectif).toBe('lettre');
  });
  it('les indices deviennent de plus en plus précis, jusqu’à la solution', () => {
    let e = jouer(etatInitial(), soluce().slice(0, 1)).etat;
    const textes: string[] = [];
    for (let i = 0; i < 5; i++) {
      const r = appliquer(e, { type: 'indice' });
      textes.push(indiceCourant(e).texte);
      e = r.etat;
    }
    expect(textes[0]).not.toBe(textes[1]);
    expect(textes[2]).toContain('1040');
    expect(textes[4]).toBe(textes[2]);
    expect(e.stats.indices).toBe(5);
  });
  it('chaque objectif est atteint au fil de la soluce, dans l’ordre', () => {
    let e = etatInitial();
    const atteints: string[] = [];
    for (const a of soluce()) {
      e = appliquer(e, a).etat;
      const o = objectifCourant(e)?.id ?? 'fin';
      if (atteints.at(-1) !== o) atteints.push(o);
    }
    expect(atteints.at(-1)).toBe('fin');
    expect(progression(e)).toBe(1);
    // Aucun objectif ne reste en arrière.
    for (const o of OBJECTIFS) expect(o.fait(e), o.id).toBe(true);
  });
  it('chaque objectif a au moins un indice', () => {
    for (const o of OBJECTIFS) expect(o.indices.length).toBeGreaterThan(0);
  });
});

describe('horloge et bilan', () => {
  it('l’histoire commence à 23 h et minuit sonne après une heure', () => {
    expect(heureRecit(0).texte).toBe('23 h 00');
    expect(heureRecit(59 * 60_000 + 59_000).texte).toBe('23 h 59');
    expect(heureRecit(60 * 60_000).texte).toBe('00 h 00');
    expect(avantMinuit(59 * 60_000)).toBe(true);
    expect(avantMinuit(60 * 60_000)).toBe(false);
  });
  it('trois étoiles pour une partie rapide sans indice', () => {
    const e = jouer(etatInitial(), [{ type: 'temps', ms: 20 * 60_000 }, ...soluce()]).etat;
    expect(bilan(e)).toMatchObject({ etoiles: 3, rang: 'maitre', comete: true });
  });
  it('une étoile après minuit', () => {
    let e = etatInitial();
    for (let i = 0; i < 70; i++) e = appliquer(e, { type: 'temps', ms: 60_000 }).etat;
    e = jouer(e, soluce()).etat;
    expect(bilan(e)).toMatchObject({ etoiles: 1, comete: false });
  });
  it('beaucoup d’indices : compagnon', () => {
    let e = etatInitial();
    for (let i = 0; i < 4; i++) e = appliquer(e, { type: 'indice' }).etat;
    e = jouer(e, soluce()).etat;
    expect(bilan(e).rang).toBe('compagnon');
  });
});
