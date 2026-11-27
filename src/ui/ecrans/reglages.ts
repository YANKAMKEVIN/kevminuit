import type { Reglages } from '../../core/sauvegarde';
import { h } from '../dom';

const LIBELLES: { cle: keyof Reglages; nom: string; aide: string }[] = [
  { cle: 'son', nom: 'Bruitages', aide: 'Mécanismes, serrures, carillons.' },
  { cle: 'musique', nom: 'Ambiance', aide: 'Nappe nocturne et tic-tac lointain.' },
  { cle: 'vibrations', nom: 'Vibrations', aide: 'Sur téléphone, lors d’une erreur.' },
  { cle: 'animationsReduites', nom: 'Animations réduites', aide: 'Moins de mouvements à l’écran.' },
  { cle: 'zonesVisibles', nom: 'Repérer les zones', aide: 'Entoure en permanence ce qui peut être touché.' },
];

export function panneauReglages(r: Reglages, o: { changer: (r: Partial<Reglages>) => void; effacer: () => void }): HTMLElement {
  const liste = h('div.reglages');
  for (const l of LIBELLES) {
    const c = h('input', { type: 'checkbox', 'data-test': `reglage-${l.cle}`, ...(r[l.cle] ? { checked: true } : {}) }) as HTMLInputElement;
    c.addEventListener('change', () => o.changer({ [l.cle]: c.checked }));
    liste.append(h('label.reglage', {}, h('span', {}, h('strong', {}, l.nom), h('small', {}, l.aide)), c));
  }
  let confirme = false;
  const effacer = h('button.bouton.danger', {
    on: {
      click: () => {
        if (!confirme) {
          confirme = true;
          effacer.textContent = 'Toucher encore pour confirmer';
          return;
        }
        o.effacer();
      },
    },
  }, 'Effacer la sauvegarde');
  liste.append(effacer);
  return liste;
}
