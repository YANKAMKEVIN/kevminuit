import { progression } from '../../core/indices';
import { DEF_SALLES } from '../../core/monde';
import type { Records } from '../../core/sauvegarde';
import { formaterDuree, heureRecit, TITRES_RANG } from '../../core/score';
import type { EtatJeu } from '../../core/types';
import { afficheTitre } from '../art/titre';
import type { Audio } from '../audio';
import { h } from '../dom';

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
  const boutons = h('div.boutons-titre');
  if (p) {
    boutons.append(
      h(
        'button.bouton.principal',
        { 'data-test': 'continuer', on: { click: reveil(o.continuer) } },
        h('span', {}, 'Continuer'),
        h('small', {}, `${DEF_SALLES[p.salle].nom} · ${heureRecit(p.stats.tempsJeu).texte} · ${Math.round(progression(p) * 100)} %`),
      ),
    );
  }
  boutons.append(
    h('button.bouton' + (p ? '' : '.principal'), { 'data-test': 'nouvelle', on: { click: reveil(() => (p && !confirmerNouvelle() ? undefined : o.nouvelle())) } }, 'Nouvelle partie'),
    h('button.bouton.discret', { 'data-test': 'reglages', on: { click: o.reglages } }, 'Réglages'),
  );
  const r = o.records;
  const palmares = r.parties
    ? h(
        'div.palmares',
        {},
        h('span', {}, `Meilleur temps : ${formaterDuree(r.meilleurTemps ?? 0)}`),
        h('span', {}, '★'.repeat(r.meilleuresEtoiles) + '☆'.repeat(3 - r.meilleuresEtoiles)),
        r.rangs.includes('maitre') ? h('span', {}, TITRES_RANG.maitre) : null,
      )
    : null;
  return h(
    'div.ecran.ecran-titre',
    {},
    h('div.fond-affiche', { html: afficheTitre() }),
    h(
      'div.contenu-titre',
      {},
      h('p.surtitre', {}, 'Un escape game au clair de lune'),
      h('h1.logo', {}, h('span.kev', {}, 'KEV'), 'MINUIT'),
      h('p.soustitre', {}, 'Minuit à l’Observatoire'),
      boutons,
      palmares,
    ),
    h('p.mention', {}, 'Quatre salles, quinze énigmes, une comète. Sauvegarde automatique.'),
  );
}

function confirmerNouvelle(): boolean {
  return window.confirm('Recommencer depuis le début ? La partie en cours sera remplacée.');
}
