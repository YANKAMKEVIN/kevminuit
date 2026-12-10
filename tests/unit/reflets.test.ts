// Reflets de minuit : la lune balaie les objets pas encore touchés, une fois par arrivée.
import { describe, expect, it } from 'vitest';
import { delaiReflet, ONDE_DUREE, ordreReflets, REFLET_ARRIVEE, REFLET_DUREE } from '../../src/ui/reflets';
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

  it('attend la fin du travelling d’arrivée avant de briller', () => {
    expect(REFLET_ARRIVEE).toBeGreaterThanOrEqual(1300);
    expect(REFLET_ARRIVEE).toBeLessThanOrEqual(2000);
  });

  it('l’onde d’un toucher dans le vide est brève', () => {
    expect(ONDE_DUREE).toBeGreaterThanOrEqual(300);
    expect(ONDE_DUREE).toBeLessThanOrEqual(800);
  });
});
