import { describe, expect, it } from 'vitest';
import { appliquer, etatInitial, jouer } from '../../src/core/moteur';
import { soluce } from '../../src/core/soluce';
import { DEF_ZONES } from '../../src/core/monde';
import { ZONES, type EtatJeu } from '../../src/core/types';
import { cle, explorer } from './aide';

describe('moteur', () => {
  it('la soluce complète termine le jeu', () => {
    const { etat, evenements } = jouer(etatInitial(), soluce());
    expect(etat.fini).toBe(true);
    expect(evenements.some((e) => e.type === 'fin')).toBe(true);
    expect([...etat.inventaire].sort()).toEqual(['bougie_allumee', 'carte_ciel', 'loupe', 'tournevis']); // outils et documents restent en poche
    expect(etat.salle).toBe('coupole');
    expect(etat.visitees).toEqual(['cabinet', 'atelier', 'serre', 'coupole']);
  });

  it('chaque étape de la soluce change l’état (aucune action inutile)', () => {
    let e = etatInitial();
    for (const a of soluce()) {
      const r = appliquer(e, a);
      expect(cle(r.etat) !== cle(e) || a.type === 'interagir', JSON.stringify(a)).toBe(true);
      e = r.etat;
    }
  });

  it('l’état d’origine n’est jamais modifié (fonction pure)', () => {
    const e = etatInitial();
    const avant = JSON.stringify(e);
    jouer(e, soluce());
    expect(JSON.stringify(e)).toBe(avant);
  });

  it('les zones appartiennent toutes à une salle', () => {
    for (const z of ZONES) expect(DEF_ZONES[z].salle).toBeTruthy();
  });

  it('refuse d’utiliser un objet qu’on n’a pas', () => {
    const r = appliquer(etatInitial(), { type: 'interagir', zone: 'pendule', objet: 'cle_remontage' });
    expect(r.etat.drapeaux).not.toContain('pendule_ouverte');
  });

  it('refuse une zone d’une autre salle', () => {
    const r = appliquer(etatInitial(), { type: 'interagir', zone: 'etabli' });
    expect(r.etat.inventaire).toEqual([]);
  });

  it('les passages fermés restent fermés', () => {
    const r = appliquer(etatInitial(), { type: 'aller', salle: 'coupole' });
    expect(r.etat.salle).toBe('cabinet');
  });

  it('un mauvais code compte un essai raté', () => {
    let e = jouer(etatInitial(), [{ type: 'interagir', zone: 'tiroir' }]).etat;
    e = appliquer(e, { type: 'resoudre', reponse: { enigme: 'tiroir', code: '0000' } }).etat;
    expect(e.stats.essaisRates).toBe(1);
    expect(e.drapeaux).not.toContain('tiroir_ouvert');
  });

  it('la combinaison allumettes + bougie fonctionne dans les deux sens', () => {
    const base = jouer(etatInitial(), soluce().slice(0, 6)).etat;
    for (const [a, b] of [['allumettes', 'bougie'], ['bougie', 'allumettes']] as const) {
      const r = appliquer(base, { type: 'combiner', a, b });
      expect(r.etat.inventaire).toContain('bougie_allumee');
      expect(r.etat.inventaire).not.toContain('bougie');
    }
  });

  it('une combinaison absurde ne fait rien', () => {
    const base = jouer(etatInitial(), soluce().slice(0, 4)).etat;
    const r = appliquer(base, { type: 'combiner', a: 'loupe', b: 'allumettes' });
    expect(r.etat.inventaire).toEqual(base.inventaire);
  });

  it('le temps s’accumule, plafonné par tranche, et s’arrête à la fin', () => {
    let e = appliquer(etatInitial(), { type: 'temps', ms: 1500 }).etat;
    expect(e.stats.tempsJeu).toBe(1500);
    e = appliquer(e, { type: 'temps', ms: 10 * 60_000 }).etat;
    expect(e.stats.tempsJeu).toBe(61_500);
    const fin = jouer(etatInitial(), soluce()).etat;
    expect(appliquer(fin, { type: 'temps', ms: 1000 }).etat.stats.tempsJeu).toBe(fin.stats.tempsJeu);
  });

  it('aucun cul-de-sac : depuis tout état atteignable, la fin reste atteignable', () => {
    const { etats, aretes } = explorer(etatInitial());
    expect(etats.size).toBeGreaterThan(50);
    // Remontée depuis les états finaux.
    const inverse = new Map<string, string[]>();
    for (const [k, s] of aretes) for (const k2 of s) inverse.set(k2, [...(inverse.get(k2) ?? []), k]);
    const ok = new Set<string>([...etats.values()].filter((e: EtatJeu) => e.fini).map(cle));
    expect(ok.size).toBeGreaterThan(0);
    const file = [...ok];
    while (file.length) {
      const k = file.pop()!;
      for (const p of inverse.get(k) ?? []) if (!ok.has(p)) {
        ok.add(p);
        file.push(p);
      }
    }
    const bloques = [...etats.keys()].filter((k) => !ok.has(k));
    expect(bloques).toEqual([]);
  }, 120_000);

  it('chaque objet obtenu finit par servir', () => {
    const { etat, evenements } = jouer(etatInitial(), soluce());
    const gagnes = evenements.flatMap((e) => (e.type === 'gain' ? [e.objet] : []));
    const perdus = evenements.flatMap((e) => (e.type === 'perte' ? [e.objet] : []));
    for (const o of gagnes) expect(perdus.includes(o) || etat.inventaire.includes(o), o).toBe(true);
    // Outils et documents servent puis restent en poche ; tout le reste est consommé.
    const gardes: string[] = ['loupe', 'tournevis', 'bougie_allumee', 'carte_ciel'];
    expect(etat.inventaire.every((o) => gardes.includes(o))).toBe(true);
  });
});
