/**
 * Menu circulaire gravé : un astrolabe dont l'alidade (la règle de visée) est la commande
 * principale, et dont le dos de laiton porte les commandes secondaires. L'araignée tourne au repos.
 * Sert à l'écran titre, à la pause et au bilan : un seul objet, trois écrans.
 */
import { h } from '../dom';
import { araignee, mere, trone } from './astrolabe';
import { fondAlidade } from './fond-alidade';

export interface CommandeAstrolabe {
  libelle: string;
  /** Petite ligne gravée sous le libellé (salle, heure, avancement…). */
  detail?: string;
  test?: string;
  action: () => void;
}

export interface OptionsMenuAstrolabe {
  /** Nom du menu, lu par les lecteurs d'écran. */
  nom: string;
  principale: CommandeAstrolabe;
  /** Une ou deux commandes gravées sur le dos du disque. */
  secondaires: readonly CommandeAstrolabe[];
}

let compteur = 0;

/** L'alidade : la règle de visée, pointée aux deux bouts, qui traverse le disque. */
export function alidade(c: CommandeAstrolabe, classes = ''): HTMLButtonElement {
  return h<'button'>(
    `button.bouton.principal${classes}${c.libelle.length > 12 ? '.long' : ''}`,
    { type: 'button', ...(c.test ? { 'data-test': c.test } : {}), on: { click: c.action } },
    fondAlidade(),
    h('span', {}, c.libelle),
    c.detail ? h('small', {}, c.detail) : null,
  );
}

export function menuAstrolabe(o: OptionsMenuAstrolabe): HTMLElement {
  const id = `astro${++compteur}`;
  const secondaires = o.secondaires.slice(0, 2).map((c) =>
    h('button.gravure', { type: 'button', ...(c.test ? { 'data-test': c.test } : {}), on: { click: c.action } }, h('span', {}, c.libelle)),
  );
  return h(
    'div.astrolabe',
    { role: 'group', 'aria-label': o.nom },
    h('div.astrolabe-suspension', { html: trone() }),
    h(
      'div.astrolabe-disque',
      {},
      h('div.astrolabe-fond', { html: mere(id) }),
      h('div.astrolabe-ciel', { 'aria-hidden': 'true' }, h('div.astrolabe-tourne', { html: araignee() })),
      h('div.astrolabe-visee', {}, alidade(o.principale, '.grand')),
      h(`div.astrolabe-dos${secondaires.length > 1 ? '.double' : ''}`, {}, ...secondaires),
    ),
  );
}
