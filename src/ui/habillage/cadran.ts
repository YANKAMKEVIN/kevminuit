/**
 * Cadran de l'heure du récit : un petit limbe dont l'alidade monte de l'horizon (23 h) au
 * zénith (minuit). Passé minuit, elle redescend de l'autre côté : la comète s'éloigne.
 */
import { h } from '../dom';
import { graduations, PALETTE } from './astrolabe';

/** Minutes écoulées depuis 23 h, d'après l'heure du récit. */
export function minutesDepuis23(heure: number, minute: number): number {
  return heure === 23 ? minute : 60 + heure * 60 + minute;
}

/** Angle de l'alidade en degrés : −90 à 23 h (horizon), 0 à minuit (zénith), +90 au plus à 1 h. */
export function angleAlidade(heure: number, minute: number): number {
  return Math.min(90, -90 + minutesDepuis23(heure, minute) * 1.5);
}

export interface Cadran {
  el: HTMLElement;
  maj: (t: { h: number; m: number; texte: string }) => void;
}

export function creerCadran(): Cadran {
  const texte = h('span.horloge-texte');
  const el = h('span.horloge', { role: 'timer', 'aria-label': 'Heure du récit' });
  el.innerHTML = `<svg viewBox="-20 -20 40 40" class="cadran-heure" aria-hidden="true">
    <circle r="19" fill="${PALETTE.laiton}"/><circle r="13.5" fill="${PALETTE.nuit}"/>
    <path d="${graduations(30, 14, 2.5, 4)}" stroke="${PALETTE.encre}" stroke-width="1"/>
    <path d="M0 -19.5l2.6 4.5h-5.2z" fill="${PALETTE.encre}"/>
    <g class="cadran-alidade"><path d="M0 -12.5L1.8 0L0 12.5L-1.8 0Z" fill="${PALETTE.parchemin}"/><circle r="2" fill="${PALETTE.laiton}"/></g>
  </svg>`;
  el.append(texte);
  const aiguille = el.querySelector<SVGGElement>('.cadran-alidade')!;
  let dernier = '';
  return {
    el,
    maj(t) {
      if (t.texte === dernier) return;
      dernier = t.texte;
      texte.textContent = t.texte;
      aiguille.style.transform = `rotate(${angleAlidade(t.h, t.m)}deg)`;
    },
  };
}
