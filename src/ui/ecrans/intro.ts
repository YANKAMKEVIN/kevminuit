import type { Audio } from '../audio';
import { h } from '../dom';

const PAGES = [
  'Mont-Ardent, le 13 avril 1910. Vingt-trois heures.',
  'Célestine Vauclair, astronome et horlogère, vous a fait venir à son observatoire. « Ce soir, la comète revient », disait son billet.',
  'Mais l’observatoire est désert. À peine entré dans son cabinet, la porte se referme derrière vous, et une serrure claque.',
  'Là-haut, la coupole est close. Si elle n’est pas ouverte à minuit, la comète passera sans témoin.',
];

/** Courte introduction en cartons, à la manière d'un film muet. */
export function ecranIntro(suite: () => void, audio: Audio): HTMLElement {
  let i = 0;
  const texte = h('p.carton-texte', {}, PAGES[0]!);
  const points = h('div.points', {}, ...PAGES.map((_, k) => h('span' + (k === 0 ? '.actif' : ''))));
  const avancer = () => {
    audio.reveiller();
    i++;
    if (i >= PAGES.length) return suite();
    texte.classList.remove('apparait');
    void texte.offsetWidth;
    texte.textContent = PAGES[i]!;
    texte.classList.add('apparait');
    [...points.children].forEach((p, k) => p.classList.toggle('actif', k === i));
  };
  return h(
    'div.ecran.ecran-intro',
    { on: { click: avancer } },
    h('div.carton', {}, texte, points, h('p.tape', {}, 'Touchez pour continuer')),
    h('button.passer', { 'data-test': 'passer-intro', on: { click: (e) => (e.stopPropagation(), suite()) } }, 'Passer'),
  );
}
