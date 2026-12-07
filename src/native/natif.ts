/**
 * Pont avec l'appli Android (Capacitor). Dans le navigateur, rien ne change. Dans l'appli, le
 * bouton retour suit actionRetour() au lieu de fermer l'appli en pleine énigme, et l'horloge du
 * récit s'arrête quand l'appli passe derrière.
 */
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { App } from '../ui/app';
import { actionRetour } from './retour';
import { VERSION } from './version';

/** Vrai dans l'appli Android. */
export const isNative = (): boolean => Capacitor.isNativePlatform();

/** Branche le bouton retour et la mise en arrière-plan (sans effet dans le navigateur). */
export function initNatif(app: App): void {
  if (!isNative()) return;
  document.documentElement.classList.add('natif');
  // Retour et arrière-plan : événements « kevretour » / « kevpause » / « kevreprise » envoyés au document
  // par MainActivity. Les écouteurs du plugin App peuvent être effacés par Capacitor au démarrage de la page.
  document.addEventListener('kevretour', () => {
    const modale = document.querySelector<HTMLElement>('.modale');
    const a = actionRetour({ ecran: app.ecran, modale: !!modale, termine: !!app.jeu?.termine });
    console.info(`KEVMINUIT retour : ${a}`);
    if (a === 'fermer') {
      if (app.jeu?.modaleOuverte) app.jeu.fermerModale();
      else modale?.remove(); // réglages ouverts depuis le titre
    } else if (a === 'menu') app.menu();
    else if (a === 'titre') app.titre();
    else if (a === 'quitter') void CapApp.exitApp();
  });
  // « pause » arrive dès que l'activité passe derrière (bouton accueil, appel), avec l'heure
  // exacte du passage (`quand`, prise côté Android) ; appStateChange peut n'arriver qu'au retour.
  document.addEventListener('kevpause', (e) => app.jeu?.veille(true, (e as Event & { quand?: number }).quand));
  document.addEventListener('kevreprise', () => app.jeu?.veille(false));
  void CapApp.addListener('appStateChange', ({ isActive }) => app.jeu?.veille(!isActive));
  console.info(`KEVMINUIT natif prêt v${VERSION}`);
}
