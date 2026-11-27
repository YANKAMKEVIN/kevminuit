import type { Bilan } from '../../core/score';
import { afficheTitre } from '../art/titre';
import { h } from '../dom';

export function ecranFin(b: Bilan, o: { rejouer: () => void; titre: () => void }): HTMLElement {
  const recit = b.comete
    ? 'La coupole s’ouvre en grinçant sur le ciel de minuit. Au-dessus de vous, la comète déroule sa chevelure d’argent. Derrière vous, une voix douce : « Je savais que tu y arriverais. » Célestine était là depuis le début, cachée dans l’ombre du télescope.'
    : 'La coupole s’ouvre enfin… mais minuit est passé, et la comète s’éloigne déjà, petite traînée pâle à l’horizon. Célestine pose une main sur votre épaule : « Elle reviendra dans soixante-seize ans. Et toi, tu as trouvé le chemin. »';
  return h(
    'div.ecran.ecran-fin',
    {},
    h('div.fond-affiche', { html: afficheTitre(b.comete) }),
    h(
      'div.contenu-fin',
      { 'data-test': 'fin' },
      h('p.surtitre', {}, b.comete ? 'La comète de minuit' : 'Après minuit'),
      h('h1', {}, 'La coupole est ouverte'),
      h('p.recit', {}, recit),
      h('div.etoiles', { 'aria-label': `${b.etoiles} étoiles sur 3` }, ...[1, 2, 3].map((k) => h('span' + (k <= b.etoiles ? '.pleine' : ''), {}, '★'))),
      h('p.rang', {}, b.titre),
      h(
        'dl.bilan',
        {},
        h('dt', {}, 'Temps'),
        h('dd', {}, b.temps),
        h('dt', {}, 'Indices'),
        h('dd', {}, String(b.indices)),
        h('dt', {}, 'Essais manqués'),
        h('dd', {}, String(b.essaisRates)),
      ),
      h('div.boutons-titre', {}, h('button.bouton.principal', { 'data-test': 'rejouer', on: { click: o.rejouer } }, 'Rejouer'), h('button.bouton', { on: { click: o.titre } }, 'Écran titre')),
      h('p.petit', {}, b.etoiles < 3 ? 'Trois étoiles : finir avant 23 h 40, avec deux indices au plus.' : 'Parfait. Célestine vous lègue son observatoire.'),
    ),
  );
}
