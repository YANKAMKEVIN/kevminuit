import './styles.css';
import { App } from './ui/app';
import { rectZone } from './ui/jeu';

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

// Hors ligne : service worker en production (pas dans la version fichier unique ni pour le robot).
if (import.meta.env.PROD && import.meta.env.MODE !== 'single' && !app.modeRobot && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

if (app.modeRobot) {
  (window as unknown as Record<string, unknown>).__kevminuit = {
    app,
    etat: () => app.jeu?.etatCourant ?? null,
    rectZone,
  };
}
