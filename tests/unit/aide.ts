import { CODE_COFFRET, CODE_TIROIR } from '../../src/core/enigmes/codes';
import { CIBLE_PLANETAIRE } from '../../src/core/enigmes/planetaire';
import { CODE_TRAPPE } from '../../src/core/enigmes/trappe';
import { solutions } from '../../src/core/enigmes/miroirs';
import { appliquer } from '../../src/core/moteur';
import { trouverRecette } from '../../src/core/objets';
import { zonesDeLaSalle, zoneVisible, sallesAccessibles } from '../../src/core/monde';
import type { Action, EtatJeu } from '../../src/core/types';

/** Drapeaux purement informatifs (ils ne débloquent rien) : ignorés pour réduire l'espace d'états. */
export const COSMETIQUES = new Set(['lettre_lue', 'pendule_vue', 'tableau_vu', 'globe_vu', 'mecanisme_vu', 'telescope_vu']);

export function cle(e: EtatJeu): string {
  const d = e.drapeaux.filter((x) => !COSMETIQUES.has(x)).sort();
  return `${e.salle}|${[...e.inventaire].sort().join(',')}|${d.join(',')}|${e.fini}`;
}

/** Toutes les actions « sensées » depuis un état (bonnes réponses aux énigmes comprises). */
export function actionsPossibles(e: EtatJeu): Action[] {
  const res: Action[] = [];
  for (const z of zonesDeLaSalle(e.salle)) {
    if (!zoneVisible(e, z)) continue;
    res.push({ type: 'interagir', zone: z });
    for (const o of e.inventaire) res.push({ type: 'interagir', zone: z, objet: o });
  }
  for (const a of e.inventaire) for (const b of e.inventaire) if (a < b && trouverRecette(a, b)) res.push({ type: 'combiner', a, b });
  for (const s of sallesAccessibles(e)) if (s !== e.salle) res.push({ type: 'aller', salle: s });
  res.push(
    { type: 'resoudre', reponse: { enigme: 'tiroir', code: CODE_TIROIR } },
    { type: 'resoudre', reponse: { enigme: 'coffret', code: CODE_COFFRET } },
    { type: 'resoudre', reponse: { enigme: 'engrenages', axes: ['grand', 'petit', 'moyen'] } },
    { type: 'resoudre', reponse: { enigme: 'miroirs', orientations: solutions()[0]! } },
    { type: 'resoudre', reponse: { enigme: 'trappe', symboles: CODE_TRAPPE } },
    { type: 'resoudre', reponse: { enigme: 'planetaire', anneaux: CIBLE_PLANETAIRE } },
  );
  return res;
}

/** Ouvre une énigme seulement si le moteur l'a proposée : on ne résout que ce qui est ouvert. */
export function explorer(depart: EtatJeu): { etats: Map<string, EtatJeu>; aretes: Map<string, Set<string>> } {
  const etats = new Map<string, EtatJeu>([[cle(depart), depart]]);
  const aretes = new Map<string, Set<string>>();
  const file = [depart];
  while (file.length) {
    const e = file.shift()!;
    const k = cle(e);
    const suiv = new Set<string>();
    for (const a of actionsPossibles(e)) {
      const r = appliquer(e, a);
      if (a.type === 'resoudre') {
        // Une énigme ne se résout que depuis sa zone : on vérifie qu'elle était accessible.
        if (!enigmeAccessible(e, a.reponse.enigme)) continue;
      }
      const k2 = cle(r.etat);
      if (k2 === k) continue;
      suiv.add(k2);
      if (!etats.has(k2)) {
        etats.set(k2, r.etat);
        file.push(r.etat);
      }
    }
    aretes.set(k, suiv);
  }
  return { etats, aretes };
}

export function enigmeAccessible(e: EtatJeu, enigme: string): boolean {
  const zone = { tiroir: 'tiroir', coffret: 'coffret', engrenages: 'mecanisme', miroirs: 'miroirs', trappe: 'trappe', planetaire: 'planetaire' }[enigme];
  if (!zone) return false;
  for (const ac of [{ type: 'interagir', zone } as Action]) {
    const r = appliquer(e, ac);
    if (r.evenements.some((v) => v.type === 'enigme' && v.enigme === enigme)) return true;
  }
  return false;
}
