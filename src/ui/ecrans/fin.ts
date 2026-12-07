import type { Bilan } from '../../core/score';
import { afficheTitre } from '../art/titre';
import { h } from '../dom';
import { carteCiel } from '../habillage/carte-ciel';
import { alidade } from '../habillage/menu-astrolabe';

export function ecranFin(b: Bilan, o: { rejouer: () => void; titre: () => void }): HTMLElement {
  const recit = b.comete
    ? 'La coupole s’ouvre en grinçant sur le ciel de minuit. Au-dessus de toi, la comète déroule sa chevelure d’argent. Derrière toi, une voix douce : « Je savais que tu y arriverais. » Célestine était là depuis le début, cachée dans l’ombre du télescope.'
    : 'La coupole s’ouvre enfin… mais minuit est passé, et la comète s’éloigne déjà, petite traînée pâle à l’horizon. Célestine pose une main sur ton épaule : « Elle reviendra dans soixante-seize ans. Et toi, tu as trouvé le chemin. »';
  return h(
    'div.ecran.ecran-fin',
    {},
    h('div.fond-carte', { html: carteCiel({ comete: false, figures: false }) }),
    h('div.filet-carte', { 'aria-hidden': 'true' }),
    h(
      'div.contenu-fin.file',
      { 'data-test': 'fin' },
      h(
        'header.entete-fin',
        {},
        h('div', {}, h('p.surtitre', {}, b.comete ? 'La comète de minuit' : 'Après minuit'), h('h1', {}, 'La coupole est ouverte')),
        // L'observatoire peint, vu dans l'oculaire du télescope.
        h('div.oculaire', { 'aria-hidden': 'true', html: afficheTitre(b.comete) }),
      ),
      h('p.recit', {}, recit),
      h('div.etoiles', { role: 'img', 'aria-label': `${b.etoiles} étoiles sur 3` }, ...[1, 2, 3].map((k) => h('span' + (k <= b.etoiles ? '.pleine' : ''), {}, k <= b.etoiles ? '✦' : '·'))),
      h('p.rang', {}, b.titre),
      h('p.exploit', {}, b.exploit),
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
      h('p.suite', {}, b.suite),
      h('div.boutons-titre', {}, alidade({ libelle: 'Viser encore', test: 'rejouer', action: o.rejouer }), h('button.bouton', { type: 'button', on: { click: o.titre } }, 'Écran titre')),
    ),
  );
}
