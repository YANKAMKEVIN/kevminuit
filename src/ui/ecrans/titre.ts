import { progression } from '../../core/indices';
import { DEF_SALLES } from '../../core/monde';
import type { Records } from '../../core/sauvegarde';
import { formaterDuree, heureRecit, TITRES_RANG } from '../../core/score';
import type { EtatJeu } from '../../core/types';
import type { Audio } from '../audio';
import { h } from '../dom';
import { carteCiel } from '../habillage/carte-ciel';
import { menuAstrolabe, type CommandeAstrolabe } from '../habillage/menu-astrolabe';

export interface OptionsTitre {
  partieEnCours: EtatJeu | null;
  records: Records;
  continuer: () => void;
  nouvelle: () => void;
  reglages: () => void;
  audio: Audio;
}

export function ecranTitre(o: OptionsTitre): HTMLElement {
  const reveil = (f: () => void) => () => {
    o.audio.reveiller();
    f();
  };
  const p = o.partieEnCours;
  // L'alidade de l'astrolabe est la commande principale (sous le pouce) ; les autres sont gravées au dos.
  const nouvelle = reveil(() => (p && !confirmerNouvelle() ? undefined : o.nouvelle()));
  const reglages: CommandeAstrolabe = { libelle: 'Réglages', test: 'reglages', action: o.reglages };
  const menu = p
    ? menuAstrolabe({
        nom: 'Menu principal',
        principale: { libelle: 'Reprendre la visée', detail: `${DEF_SALLES[p.salle].nom} · ${heureRecit(p.stats.tempsJeu).texte} · ${Math.round(progression(p) * 100)} %`, test: 'continuer', action: reveil(o.continuer) },
        secondaires: [{ libelle: 'Nouvelle partie', test: 'nouvelle', action: nouvelle }, reglages],
      })
    : menuAstrolabe({ nom: 'Menu principal', principale: { libelle: 'Viser', detail: 'la comète de minuit', test: 'nouvelle', action: nouvelle }, secondaires: [reglages] });
  const r = o.records;
  const palmares = r.parties
    ? h(
        'p.palmares',
        {},
        h('span', {}, `Meilleur relevé ${formaterDuree(r.meilleurTemps ?? 0)}`),
        h('span', { 'aria-label': `${r.meilleuresEtoiles} étoiles sur 3` }, '★'.repeat(r.meilleuresEtoiles) + '☆'.repeat(3 - r.meilleuresEtoiles)),
        r.rangs.includes('maitre') ? h('span', {}, TITRES_RANG.maitre) : null,
      )
    : null;
  return h(
    'div.ecran.ecran-titre',
    {},
    h('div.fond-carte', { html: carteCiel() }),
    h('div.filet-carte', { 'aria-hidden': 'true' }),
    h(
      'header.cartouche',
      {},
      h('p.surtitre', {}, 'Mont-Ardent · 13 avril 1910 · 23 h'),
      h('h1.logo', {}, h('span.kev', {}, 'Kev'), 'minuit'),
      h('p.soustitre', {}, 'Minuit à l’Observatoire'),
      palmares,
    ),
    menu,
    h('p.mention', {}, 'Quatre salles, quinze énigmes, une comète. Sauvegarde automatique.'),
  );
}

function confirmerNouvelle(): boolean {
  return window.confirm('Recommencer depuis le début ? La partie en cours sera remplacée.');
}
