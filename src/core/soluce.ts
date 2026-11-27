import { CODE_COFFRET, CODE_TIROIR } from './enigmes/codes';
import { CIBLE_PLANETAIRE } from './enigmes/planetaire';
import { CODE_TRAPPE } from './enigmes/trappe';
import { solutions } from './enigmes/miroirs';
import type { Action } from './types';

/**
 * La solution complète, action par action : sert aux tests, au robot de parcours
 * et de référence pour vérifier que le jeu est toujours finissable.
 */
export function soluce(): Action[] {
  const miroirs = solutions()[0]!;
  return [
    { type: 'interagir', zone: 'lettre' },
    { type: 'interagir', zone: 'pendule' },
    { type: 'interagir', zone: 'tiroir' },
    { type: 'resoudre', reponse: { enigme: 'tiroir', code: CODE_TIROIR } },
    { type: 'interagir', zone: 'pendule', objet: 'cle_remontage' },
    { type: 'interagir', zone: 'bougie' },
    { type: 'combiner', a: 'allumettes', b: 'bougie' },
    { type: 'interagir', zone: 'cheminee', objet: 'bougie_allumee' },
    { type: 'interagir', zone: 'tableau', objet: 'loupe' },
    { type: 'interagir', zone: 'coffret' },
    { type: 'resoudre', reponse: { enigme: 'coffret', code: CODE_COFFRET } },
    { type: 'interagir', zone: 'porte_atelier', objet: 'cle_atelier' },
    { type: 'interagir', zone: 'etabli' },
    { type: 'interagir', zone: 'porte_cabinet' },
    { type: 'interagir', zone: 'globe', objet: 'tournevis' },
    { type: 'interagir', zone: 'porte_atelier' },
    { type: 'interagir', zone: 'etagere' },
    { type: 'interagir', zone: 'etau', objet: 'burette' },
    { type: 'interagir', zone: 'mecanisme' },
    { type: 'resoudre', reponse: { enigme: 'engrenages', axes: ['grand', 'petit', 'moyen'] } },
    { type: 'interagir', zone: 'porte_serre', objet: 'cle_serre' },
    { type: 'interagir', zone: 'arrosoir' },
    { type: 'interagir', zone: 'fontaine', objet: 'arrosoir' },
    { type: 'interagir', zone: 'pot', objet: 'arrosoir_plein' },
    { type: 'interagir', zone: 'miroirs' },
    { type: 'resoudre', reponse: { enigme: 'miroirs', orientations: miroirs } },
    { type: 'interagir', zone: 'fleur' },
    { type: 'interagir', zone: 'trappe' },
    { type: 'resoudre', reponse: { enigme: 'trappe', symboles: CODE_TRAPPE } },
    { type: 'interagir', zone: 'telescope', objet: 'lentille' },
    { type: 'interagir', zone: 'planetaire', objet: 'etoile_cuivre' },
    { type: 'resoudre', reponse: { enigme: 'planetaire', anneaux: CIBLE_PLANETAIRE } },
  ];
}
