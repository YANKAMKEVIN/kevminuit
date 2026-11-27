import { etatInitial } from './moteur';
import type { Rang } from './score';
import { DRAPEAUX, OBJETS, SALLES, type EtatJeu } from './types';

/**
 * Sauvegarde versionnée et robuste :
 *  - enveloppe { v, somme, donnees } avec somme de contrôle (détecte la corruption) ;
 *  - copie de secours de la version précédente, utilisée si la principale est illisible ;
 *  - chaîne de migrations version par version ;
 *  - normalisation champ par champ (une donnée invalide reprend sa valeur par défaut) ;
 *  - une sauvegarde d'une version future n'est jamais écrasée.
 */
export const VERSION_SAUVEGARDE = 2;
export const CLE = 'kevminuit.sauvegarde';
export const CLE_SECOURS = 'kevminuit.sauvegarde.secours';

export interface Reglages {
  son: boolean;
  musique: boolean;
  vibrations: boolean;
  animationsReduites: boolean;
  /** Montre en permanence le contour des zones interactives (accessibilité). */
  zonesVisibles: boolean;
}

export interface Records {
  meilleurTemps: number | null;
  meilleuresEtoiles: number;
  rangs: Rang[];
  parties: number;
  cometeVue: boolean;
}

export interface Sauvegarde {
  version: number;
  majLe: number;
  partie: EtatJeu | null;
  reglages: Reglages;
  records: Records;
  introVue: boolean;
}

export interface Stockage {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

export type Migration = (d: { [k: string]: unknown }) => { [k: string]: unknown };

/**
 * MIGRATIONS[n] transforme une sauvegarde v(n) en v(n+1).
 * v1 → v2 : ajout des indices progressifs (`partie.indicesVus`) et du réglage `zonesVisibles`.
 */
export const MIGRATIONS: Readonly<{ [n: number]: Migration }> = {
  1: (d) => {
    const partie = d.partie && typeof d.partie === 'object' ? { ...(d.partie as object), indicesVus: [] } : null;
    const reglages = d.reglages && typeof d.reglages === 'object' ? { ...(d.reglages as object), zonesVisibles: false } : d.reglages;
    return { ...d, partie, reglages, version: 2 };
  },
};

export function sauvegardeNeuve(maintenant = Date.now()): Sauvegarde {
  return {
    version: VERSION_SAUVEGARDE,
    majLe: maintenant,
    partie: null,
    reglages: { son: true, musique: true, vibrations: true, animationsReduites: false, zonesVisibles: false },
    records: { meilleurTemps: null, meilleuresEtoiles: 0, rangs: [], parties: 0, cometeVue: false },
    introVue: false,
  };
}

/** Somme de contrôle FNV-1a 32 bits (suffisante pour détecter une écriture tronquée ou altérée). */
export function somme(texte: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function emballer(s: Sauvegarde): string {
  const donnees = JSON.stringify(s);
  return JSON.stringify({ v: s.version, somme: somme(donnees), donnees });
}

type Brut = { [k: string]: unknown };
const estObjet = (x: unknown): x is Brut => typeof x === 'object' && x !== null && !Array.isArray(x);
const bool = (x: unknown, defaut: boolean) => (typeof x === 'boolean' ? x : defaut);
const nombre = (x: unknown, defaut: number) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : defaut);
function liste<T extends string>(x: unknown, permis: readonly T[]): T[] {
  if (!Array.isArray(x)) return [];
  return [...new Set(x.filter((v): v is T => typeof v === 'string' && (permis as readonly string[]).includes(v)))];
}

export function normaliserPartie(x: unknown): EtatJeu | null {
  if (!estObjet(x)) return null;
  const base = etatInitial();
  const stats = estObjet(x.stats) ? x.stats : {};
  const salle = SALLES.includes(x.salle as never) ? (x.salle as EtatJeu['salle']) : base.salle;
  const visitees = liste(x.visitees, SALLES);
  if (!visitees.includes(salle)) visitees.push(salle);
  return {
    salle,
    inventaire: liste(x.inventaire, OBJETS),
    drapeaux: liste(x.drapeaux, DRAPEAUX),
    visitees,
    indicesVus: Array.isArray(x.indicesVus) ? x.indicesVus.filter((v): v is string => typeof v === 'string').slice(0, 500) : [],
    stats: {
      tempsJeu: nombre(stats.tempsJeu, 0),
      indices: Math.floor(nombre(stats.indices, 0)),
      essaisRates: Math.floor(nombre(stats.essaisRates, 0)),
      actions: Math.floor(nombre(stats.actions, 0)),
    },
    fini: bool(x.fini, false),
  };
}

export function normaliser(x: Brut): Sauvegarde {
  const n = sauvegardeNeuve(nombre(x.majLe, Date.now()));
  const r = estObjet(x.reglages) ? x.reglages : {};
  const rec = estObjet(x.records) ? x.records : {};
  return {
    version: VERSION_SAUVEGARDE,
    majLe: n.majLe,
    partie: normaliserPartie(x.partie),
    reglages: {
      son: bool(r.son, n.reglages.son),
      musique: bool(r.musique, n.reglages.musique),
      vibrations: bool(r.vibrations, n.reglages.vibrations),
      animationsReduites: bool(r.animationsReduites, n.reglages.animationsReduites),
      zonesVisibles: bool(r.zonesVisibles, n.reglages.zonesVisibles),
    },
    records: {
      meilleurTemps: typeof rec.meilleurTemps === 'number' && rec.meilleurTemps > 0 ? rec.meilleurTemps : null,
      meilleuresEtoiles: Math.min(3, Math.floor(nombre(rec.meilleuresEtoiles, 0))),
      rangs: liste(rec.rangs, ['maitre', 'compagnon', 'apprenti'] as const),
      parties: Math.floor(nombre(rec.parties, 0)),
      cometeVue: bool(rec.cometeVue, false),
    },
    introVue: bool(x.introVue, false),
  };
}

export type Origine = 'neuve' | 'principale' | 'secours' | 'future';

export interface Chargement {
  sauvegarde: Sauvegarde;
  origine: Origine;
  /** Vrai si une sauvegarde existait mais était illisible (on prévient le joueur). */
  reparee: boolean;
}

function deballer(texte: string | null): Brut | 'future' | null {
  if (!texte) return null;
  try {
    const env = JSON.parse(texte) as unknown;
    if (!estObjet(env) || typeof env.donnees !== 'string' || typeof env.somme !== 'string') return null;
    if (somme(env.donnees) !== env.somme) return null;
    let d = JSON.parse(env.donnees) as unknown;
    if (!estObjet(d)) return null;
    let v = typeof d.version === 'number' ? d.version : 1;
    if (v > VERSION_SAUVEGARDE) return 'future';
    while (v < VERSION_SAUVEGARDE) {
      const m = MIGRATIONS[v];
      if (!m) return null;
      d = m(d as Brut);
      v++;
    }
    return d as Brut;
  } catch {
    return null;
  }
}

export function charger(stockage: Stockage): Chargement {
  let principal: string | null = null;
  let secours: string | null = null;
  try {
    principal = stockage.getItem(CLE);
    secours = stockage.getItem(CLE_SECOURS);
  } catch {
    return { sauvegarde: sauvegardeNeuve(), origine: 'neuve', reparee: false };
  }
  const p = deballer(principal);
  if (p === 'future') return { sauvegarde: sauvegardeNeuve(), origine: 'future', reparee: false };
  if (p) return { sauvegarde: normaliser(p), origine: 'principale', reparee: false };
  const s = deballer(secours);
  if (s && s !== 'future') return { sauvegarde: normaliser(s), origine: 'secours', reparee: principal !== null };
  return { sauvegarde: sauvegardeNeuve(), origine: 'neuve', reparee: principal !== null };
}

/** Écrit la sauvegarde ; l'ancienne version valide devient la copie de secours. */
export function enregistrer(stockage: Stockage, s: Sauvegarde, origine: Origine = 'principale'): boolean {
  if (origine === 'future') return false;
  try {
    const ancien = stockage.getItem(CLE);
    if (ancien && deballer(ancien) && deballer(ancien) !== 'future') stockage.setItem(CLE_SECOURS, ancien);
    stockage.setItem(CLE, emballer({ ...s, version: VERSION_SAUVEGARDE, majLe: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

export function effacer(stockage: Stockage): void {
  try {
    stockage.removeItem(CLE);
    stockage.removeItem(CLE_SECOURS);
  } catch {
    /* stockage indisponible : rien à effacer */
  }
}

/** Mémoire de repli quand localStorage est inaccessible (navigation privée stricte…). */
export class StockageMemoire implements Stockage {
  private m = new Map<string, string>();
  getItem(c: string) {
    return this.m.get(c) ?? null;
  }
  setItem(c: string, v: string) {
    this.m.set(c, v);
  }
  removeItem(c: string) {
    this.m.delete(c);
  }
}
