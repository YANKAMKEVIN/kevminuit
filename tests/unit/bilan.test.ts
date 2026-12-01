import { describe, expect, it } from 'vitest';
import { etatInitial } from '../../src/core/moteur';
import { bilan, exploit, suite } from '../../src/core/score';
import type { EtatJeu } from '../../src/core/types';
import { guideActif, OUVERTURE, ZONE_GUIDE } from '../../src/ui/guide';
import { appliquer } from '../../src/core/moteur';

const partie = (minutes: number, indices: number, essaisRates: number): EtatJeu => ({ ...etatInitial(), fini: true, stats: { tempsJeu: minutes * 60_000, indices, essaisRates, actions: 80 } });

describe('bilan de fin : exploit nommé et prochaine marche', () => {
  it('la phrase nomme ce que la partie a eu de plus remarquable', () => {
    expect(exploit(partie(25, 0, 0))).toBe('Pas un indice, pas un essai manqué : du grand art.');
    expect(exploit(partie(25, 0, 3))).toBe('Quinze énigmes résolues sans un seul indice.');
    expect(exploit(partie(27, 2, 1))).toBe('Coupole ouverte à 23 h 27, 33 minutes avant la comète.');
    expect(exploit(partie(59.5, 2, 1))).toBe('Coupole ouverte à 23 h 59, 1 minute avant la comète.');
    expect(exploit(partie(70, 3, 0))).toBe('Aucun essai manqué : chaque mécanisme a cédé du premier coup.');
    expect(exploit(partie(70, 1, 2))).toBe('Quinze énigmes résolues, avec 1 indice.');
    expect(exploit(partie(70, 5, 2))).toBe('Quinze énigmes résolues, avec 5 indices.');
  });
  it('la prochaine marche dépend du rang obtenu', () => {
    expect(suite(3, true)).toMatch(/Célestine vous lègue/);
    expect(suite(2, true)).toMatch(/Maître horloger : finir avant 23 h 40/);
    expect(suite(1, true)).toMatch(/Compagnon des étoiles : six indices/);
    expect(suite(1, false)).toMatch(/avant minuit/);
  });
  it('le bilan porte les deux phrases', () => {
    const b = bilan(partie(20, 1, 0));
    expect(b.etoiles).toBe(3);
    expect(b.exploit).toBe('Coupole ouverte à 23 h 20, 40 minutes avant la comète.');
    expect(b.suite).toBe(suite(3, true));
    expect(bilan(partie(45, 4, 2)).suite).toBe(suite(2, true));
    expect(bilan(partie(45, 9, 2)).suite).toBe(suite(1, true));
    expect(bilan(partie(75, 0, 2)).suite).toBe(suite(1, false));
  });
});

describe('premier geste', () => {
  it('la main montre la lettre tant que rien n’a été touché, puis disparaît', () => {
    const e = etatInitial();
    expect(guideActif(e)).toBe(true);
    expect(ZONE_GUIDE).toBe('lettre');
    // Le temps qui passe ne compte pas pour un geste.
    expect(guideActif(appliquer(e, { type: 'temps', ms: 5000 }).etat)).toBe(true);
    expect(guideActif(appliquer(e, { type: 'interagir', zone: 'lettre' }).etat)).toBe(false);
    expect(guideActif(appliquer(e, { type: 'interagir', zone: 'pendule' }).etat)).toBe(false);
  });
  it('le récit d’ouverture dit où, quand et quoi faire, en moins de 160 caractères', () => {
    expect(OUVERTURE).toMatch(/1910/);
    expect(OUVERTURE).toMatch(/minuit/);
    expect(OUVERTURE.length).toBeLessThanOrEqual(160);
  });
});
