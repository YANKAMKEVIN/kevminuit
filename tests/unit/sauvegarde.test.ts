import { describe, expect, it } from 'vitest';
import { etatInitial, jouer } from '../../src/core/moteur';
import {
  charger,
  CLE,
  CLE_SECOURS,
  emballer,
  enregistrer,
  normaliserPartie,
  sauvegardeNeuve,
  somme,
  StockageMemoire,
  VERSION_SAUVEGARDE,
} from '../../src/core/sauvegarde';
import { soluce } from '../../src/core/soluce';

describe('sauvegarde', () => {
  it('aller-retour sans perte d’une partie en cours', () => {
    const st = new StockageMemoire();
    const s = sauvegardeNeuve();
    s.partie = jouer(etatInitial(), soluce().slice(0, 15)).etat;
    enregistrer(st, s);
    const c = charger(st);
    expect(c.origine).toBe('principale');
    expect(c.sauvegarde.partie).toEqual(s.partie);
  });

  it('une sauvegarde corrompue bascule sur la copie de secours', () => {
    const st = new StockageMemoire();
    const s = sauvegardeNeuve();
    s.partie = jouer(etatInitial(), soluce().slice(0, 5)).etat;
    enregistrer(st, s);
    s.partie = jouer(etatInitial(), soluce().slice(0, 10)).etat;
    enregistrer(st, s);
    st.setItem(CLE, st.getItem(CLE)!.slice(0, 40));
    const c = charger(st);
    expect(c.origine).toBe('secours');
    expect(c.reparee).toBe(true);
    expect(c.sauvegarde.partie?.inventaire).toEqual(jouer(etatInitial(), soluce().slice(0, 5)).etat.inventaire);
  });

  it('une somme de contrôle fausse est détectée', () => {
    const st = new StockageMemoire();
    const env = JSON.parse(emballer(sauvegardeNeuve())) as { v: number; somme: string; donnees: string };
    env.donnees = env.donnees.replace('"introVue":false', '"introVue":true');
    st.setItem(CLE, JSON.stringify(env));
    const c = charger(st);
    expect(c.origine).toBe('neuve');
    expect(c.reparee).toBe(true);
  });

  it('tout illisible : partie neuve, sans planter', () => {
    const st = new StockageMemoire();
    st.setItem(CLE, '{pas du json');
    st.setItem(CLE_SECOURS, 'null');
    expect(charger(st).sauvegarde).toMatchObject({ partie: null, version: VERSION_SAUVEGARDE });
  });

  it('migre une sauvegarde v1', () => {
    const st = new StockageMemoire();
    const v1 = {
      version: 1,
      majLe: 1,
      partie: { salle: 'atelier', inventaire: ['loupe'], drapeaux: ['porte_atelier_ouverte'], visitees: ['cabinet', 'atelier'], stats: { tempsJeu: 1000, indices: 1, essaisRates: 0, actions: 9 }, fini: false },
      reglages: { son: false, musique: true, vibrations: true, animationsReduites: false },
      records: {},
      introVue: true,
    };
    const donnees = JSON.stringify(v1);
    st.setItem(CLE, JSON.stringify({ v: 1, somme: somme(donnees), donnees }));
    const c = charger(st);
    expect(c.origine).toBe('principale');
    expect(c.sauvegarde.version).toBe(2);
    expect(c.sauvegarde.partie?.indicesVus).toEqual([]);
    expect(c.sauvegarde.partie?.salle).toBe('atelier');
    expect(c.sauvegarde.reglages.son).toBe(false);
    expect(c.sauvegarde.reglages.zonesVisibles).toBe(false);
  });

  it('ne touche jamais une sauvegarde d’une version future', () => {
    const st = new StockageMemoire();
    const donnees = JSON.stringify({ version: 99 });
    const brut = JSON.stringify({ v: 99, somme: somme(donnees), donnees });
    st.setItem(CLE, brut);
    const c = charger(st);
    expect(c.origine).toBe('future');
    expect(enregistrer(st, c.sauvegarde, c.origine)).toBe(false);
    expect(st.getItem(CLE)).toBe(brut);
  });

  it('normalise les champs invalides', () => {
    const p = normaliserPartie({ salle: 'grenier', inventaire: ['loupe', 'bazooka', 'loupe'], drapeaux: 'x', stats: { tempsJeu: -5, indices: 'beaucoup' } });
    expect(p).toMatchObject({ salle: 'cabinet', inventaire: ['loupe'], drapeaux: [], stats: { tempsJeu: 0, indices: 0 } });
    expect(normaliserPartie(42)).toBeNull();
  });

  it('survit à un stockage qui lève des exceptions', () => {
    const casse = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
    expect(charger(casse).origine).toBe('neuve');
    expect(enregistrer(casse, sauvegardeNeuve())).toBe(false);
  });
});
