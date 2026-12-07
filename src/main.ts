// Polices embarquées (hors ligne, et dans l'appli Android) : seulement l'alphabet latin.
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-700.css';
import '@fontsource/nunito-sans/latin-400.css';
import '@fontsource/nunito-sans/latin-700.css';
import './styles.css';
// Habillage « astrolabe et carte du ciel » : police de titre, commandes, menus, HUD.
import './ui/habillage/css/polices.css';
import './ui/habillage/css/commandes.css';
import './ui/habillage/css/astrolabe.css';
import './ui/habillage/css/menus.css';
import './ui/habillage/css/hud.css';
import { App } from './ui/app';
import { rectZone } from './ui/jeu';
import { initNatif, isNative } from './native/natif';

/** Grain de papier : une petite texture de bruit générée une fois, posée en surimpression des scènes. */
function grain(): void {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    if (!x) return;
    const img = x.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.random() * 40;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`);
  } catch {
    /* pas de canvas : pas de grain */
  }
}
grain();

const app = new App(document.getElementById('app')!);
app.titre();

// Hors ligne : service worker en production (pas dans la version fichier unique, ni pour le robot,
// ni dans l'appli Android qui embarque déjà tous ses fichiers).
if (import.meta.env.PROD && import.meta.env.MODE !== 'single' && !app.modeRobot && !isNative() && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Points d'observation pour les parcours automatisés (navigateur et appli Android), en lecture seule.
(window as unknown as Record<string, unknown>).__kevminuit = {
  app,
  ecran: () => app.ecran,
  etat: () => app.jeu?.etatCourant ?? null,
  miseEnScene: () => (app.jeu ? { ...app.jeu.miseEnScene } : null),
  rectZone,
};
initNatif(app);
