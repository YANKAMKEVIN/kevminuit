import { describe, expect, it } from 'vitest';
import { appliquer, etatInitial } from '../../src/core/moteur';
import { ChronoRecit } from '../../src/ui/chrono';

/** Rejoue des tics (instant, premier plan ?) et renvoie le total compté. */
const tics = (c: ChronoRecit, pas: [number, boolean][]) => pas.reduce((s, [t, devant]) => s + c.tic(t, devant), 0);

describe('horloge du récit : seul compte le temps au premier plan', () => {
  it('compte les tics au premier plan, rien derrière', () => {
    const c = new ChronoRecit(0);
    expect(tics(c, [[1000, true], [2000, true], [3000, false], [4000, false], [5000, true]])).toBe(3000);
  });

  it('signal de pause en retard, après un tic qui a compté toute l’absence : le temps est retiré', () => {
    // Appareil lent : rien n'a tourné pendant que l'appli était derrière (de 1 300 à 3 600) ; au
    // retour, le tic en retard passe avant le signal de pause, qui porte l'heure du passage.
    const c = new ChronoRecit(0);
    expect(tics(c, [[1000, true], [3800, true]])).toBe(3800);
    // `visibilitychange` sans heure arrive d'abord : il ne doit rien effacer de ce qu'on sait.
    expect(c.coupure(3850)).toBe(0);
    expect(c.coupure(3900, 1300)).toBe(2500); // 3 800 − 1 300 retirés
    expect(c.coupure(3950)).toBe(0); // reprise : rien de plus
    expect(tics(c, [[4950, true]])).toBe(1000);
  });

  it('signal de pause en retard pendant que les tics continuent : chaque tic compté derrière est retiré', () => {
    const c = new ChronoRecit(0);
    expect(tics(c, [[1000, true], [2000, true], [3000, true]])).toBe(3000);
    expect(c.coupure(3200, 1500)).toBe(1500);
    // Signal répété (plugin App, visibilité) : aucun double retrait.
    expect(c.coupure(3300, 1500)).toBe(0);
    expect(tics(c, [[4300, false]])).toBe(0);
  });

  it('pause signalée à temps : aucun retrait, rien compté derrière', () => {
    const c = new ChronoRecit(0);
    tics(c, [[1000, true]]);
    expect(c.coupure(1400, 1400)).toBe(0);
    expect(tics(c, [[2000, false], [3000, false]])).toBe(0);
    expect(c.coupure(3500)).toBe(0);
    expect(tics(c, [[4500, true]])).toBe(1000); // compté depuis la reprise, pas depuis le dernier tic
  });

  it('le moteur accepte la correction sans descendre sous zéro', () => {
    let e = appliquer(etatInitial(), { type: 'temps', ms: 3800 }).etat;
    e = appliquer(e, { type: 'temps', ms: -2500 }).etat;
    expect(e.stats.tempsJeu).toBe(1300);
    expect(appliquer(e, { type: 'temps', ms: -5000 }).etat.stats.tempsJeu).toBe(0);
  });
});
