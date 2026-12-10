// Reflets de minuit : la lune balaie les objets pas encore touchés, revient après 30 s sans geste.
import { describe, expect, it } from 'vitest';
import { delaiReflet, doitRelancer, ONDE_DUREE, ordreReflets, REFLET_DUREE, REFLET_INACTIF } from '../../src/ui/reflets';
import { ZONES_CABINET } from '../../src/ui/scenes/cabinet';

const cabinet = Object.entries(ZONES_CABINET).map(([id, r]) => ({ id, r: r! }));

describe('ordre du balayage', () => {
  it('suit l’ordre de lecture : de haut en bas, puis de gauche à droite', () => {
    const ordre = ordreReflets(cabinet, new Set());
    expect(ordre).toHaveLength(cabinet.length);
    expect(ordre.indexOf('tableau')).toBeLessThan(ordre.indexOf('globe'));
    expect(ordre.indexOf('globe')).toBeLessThan(ordre.indexOf('tiroir'));
  });

  it('saute les objets déjà touchés', () => {
    const ordre = ordreReflets(cabinet, new Set(['lettre', 'bougie']));
    expect(ordre).not.toContain('lettre');
    expect(ordre).not.toContain('bougie');
    expect(ordre).toHaveLength(cabinet.length - 2);
  });

  it('ne balaie rien quand tout a été touché', () => {
    expect(ordreReflets(cabinet, new Set(cabinet.map((z) => z.id)))).toEqual([]);
  });
});

describe('rythme', () => {
  it('les reflets s’enchaînent et le balayage complet reste court', () => {
    expect(delaiReflet(0, 9)).toBe(0);
    expect(delaiReflet(1, 9)).toBeGreaterThan(0);
    expect(delaiReflet(8, 9) + REFLET_DUREE).toBeLessThanOrEqual(2300);
    expect(delaiReflet(29, 30) + REFLET_DUREE).toBeLessThanOrEqual(2300);
    expect(delaiReflet(0, 1)).toBe(0);
  });

  it('revient après 30 s sans geste, pas plus souvent', () => {
    expect(REFLET_INACTIF).toBe(30_000);
    expect(doitRelancer(60_000, 60_000 - REFLET_INACTIF, 0)).toBe(true);
    expect(doitRelancer(60_000, 45_000, 0)).toBe(false);
    expect(doitRelancer(60_000, 0, 40_000)).toBe(false);
  });

  it('l’onde d’un toucher dans le vide est brève', () => {
    expect(ONDE_DUREE).toBeGreaterThanOrEqual(300);
    expect(ONDE_DUREE).toBeLessThanOrEqual(800);
  });
});
