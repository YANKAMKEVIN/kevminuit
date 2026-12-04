/**
 * Parcours complet de l'appli Android de KEVMINUIT sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, carte du ciel, astrolabe et polices embarquées, pont natif,
 * réglages et introduction au doigt, premières énigmes résolues au doigt (lettre, tiroir à code,
 * pendule), bouton retour (panneaux, pause, titre), arrière-plan (horloge du récit arrêtée,
 * partie sauvegardée), paysage, cadence d'images, retour au titre puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { appareilRepond, back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, ouSinon, rotate, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';
const ecran = (page) => page.evaluate(() => window.__kevminuit.ecran());
const etat = (page) => page.evaluate(() => window.__kevminuit.etat());
const modale = (page) => page.evaluate(() => document.querySelector('.modale [role=dialog]')?.getAttribute('aria-label') ?? null);

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  if (!(await until(page, 'le jeu démarre', () => window.__kevminuit?.ecran() === 'titre' && !!document.querySelector('[data-test=nouvelle]'), 30000))) {
    // Sans écran titre, rien de la suite n'a de sens : on dit ce qui ne répond pas, et on s'arrête.
    const vivant = await appareilRepond();
    const vu = vivant ? await ouSinon(page.evaluate(() => `page ${document.readyState}, jeu ${window.__kevminuit ? `chargé (écran « ${window.__kevminuit.ecran()} »)` : 'non chargé'}, bouton ${document.querySelector('[data-test=nouvelle]') ? 'présent' : 'absent'}`), 8000, 'la page ne répond pas (WebView figée)') : "l'appareil ne répond plus à adb (émulateur figé ou arrêté)";
    throw new Error(`écran titre jamais affiché : ${vu}`);
  }
  check(true, `appli ouverte et écran titre affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Le titre est une carte du ciel sur laquelle est posé l'astrolabe ; son alidade (« Viser ») est à l'écran.
  const titre = await page.evaluate(() => {
    const b = document.querySelector('[data-test=nouvelle]').getBoundingClientRect();
    return { carte: !!document.querySelector('.ecran-titre .fond-carte svg'), astrolabe: !!document.querySelector('.ecran-titre .astrolabe-disque svg'), alidade: b.width > 0 && b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1 };
  });
  check(titre.carte && titre.astrolabe && titre.alidade, `carte du ciel et astrolabe du titre dessinés, alidade à l'écran (${JSON.stringify(titre)})`);
  // Charge les polices depuis les fichiers de l'appli (elles ne sont lues qu'à leur premier usage).
  await page.evaluate(() => Promise.all([document.fonts.load('700 20px "Bodoni Moda"'), document.fonts.load('700 20px "Cormorant Garamond"'), document.fonts.load('20px "Nunito Sans"')]).then(() => document.fonts.ready)).catch(() => {});
  check(
    await page.evaluate(() => ['Bodoni Moda', 'Cormorant Garamond', 'Nunito Sans'].every((n) => [...document.fonts].some((f) => f.family.replace(/"/g, '') === n && f.status === 'loaded'))),
    'polices embarquées chargées (hors ligne) : Bodoni Moda, Cormorant Garamond, Nunito Sans',
  );
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVMINUIT natif prêt v${VERSION}`), `plugin App branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => !navigator.serviceWorker?.controller), "pas de service worker dans l'appli (fichiers déjà embarqués)");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await shot('1-titre');

  // Réglages au doigt depuis le titre ; le bouton retour les referme sans quitter l'appli.
  await tapOn(page, '[data-test=reglages]');
  await until(page, 'réglages au toucher', () => !!document.querySelector('.modale [role=dialog]'));
  await back();
  if (await until(page, 'retour dans les réglages : panneau fermé', () => !document.querySelector('.modale') && window.__kevminuit.ecran() === 'titre', 8000)) check(true, 'retour dans les réglages : panneau fermé, titre toujours là');
  else await diag('retour dans les réglages');

  // « Viser » (l'alidade de l'astrolabe) ouvre tout de suite le cabinet : pas d'introduction à passer, une main montre la lettre.
  await tapOn(page, '[data-test=nouvelle]');
  if (!(await until(page, 'la partie commence', () => window.__kevminuit.ecran() === 'jeu' && !!document.querySelector('[data-zone=lettre]'), 15000))) throw new Error('la partie n’a pas commencé');
  const guide = await page.evaluate(() => ({ main: !!document.querySelector('.main-guide'), recit: document.querySelector('.narration.visible')?.textContent ?? '' }));
  check(guide.main && /minuit/.test(guide.recit), `premier lancement : cabinet ouvert directement, main sur la lettre et récit en une ligne (${JSON.stringify(guide.main)})`);
  await sleep(800);
  await shot('3-cabinet');

  // La lettre : un document s'ouvre au doigt, le bouton retour le referme (et non la partie).
  await tapOn(page, '[data-zone=lettre]');
  await until(page, 'la lettre s’ouvre au toucher', () => !!document.querySelector('.modale [role=dialog]'));
  await back();
  if (await until(page, 'retour sur un document : document fermé', () => !document.querySelector('.modale') && window.__kevminuit.ecran() === 'jeu', 8000)) check(true, 'retour sur un document : il se ferme, la partie continue');
  else await diag('retour sur un document');

  // Le tiroir à code (10 h 40 à la pendule) : molettes tournées au doigt.
  await tapOn(page, '[data-zone=tiroir]');
  await until(page, 'le cadenas du tiroir s’ouvre au toucher', () => !!document.querySelector('[data-test=plus-0]'));
  // On tourne chaque molette au doigt en lisant le chiffre affiché, comme un joueur : un toucher
  // perdu par l'émulateur lent est simplement rejoué.
  for (const [i, c] of [...'1040'].entries())
    for (let k = 0; k < 12 && (await page.evaluate((n) => document.querySelector(`[data-test=chiffre-${n}]`)?.textContent, i)) !== c; k++) {
      await tapOn(page, `[data-test=plus-${i}]`);
      await sleep(250);
    }
  const lu = await page.evaluate(() => [0, 1, 2, 3].map((n) => document.querySelector(`[data-test=chiffre-${n}]`)?.textContent).join(''));
  check(lu === '1040', `molettes tournées au doigt jusqu'à 1040 (affiché : ${lu})`);
  await tapOn(page, '[data-test=valider]');
  await until(page, 'tiroir ouvert', () => (window.__kevminuit.etat()?.inventaire.length ?? 0) >= 3, 8000);
  const inv = (await etat(page)).inventaire;
  check(inv.includes('cle_remontage'), `tiroir ouvert au doigt avec le code 1040 (poches : ${inv.join(', ')})`);

  // Objet de l'inventaire utilisé sur la pendule au doigt.
  await sleep(600);
  await tapOn(page, '[data-objet=cle_remontage]');
  await until(page, 'clé choisie', () => !!document.querySelector('.objet.choisi[data-objet=cle_remontage]'), 5000);
  await tapOn(page, '[data-zone=pendule]');
  check(await page.waitForFunction(() => window.__kevminuit.etat()?.inventaire.includes('petit_rouage'), null, { timeout: 8000 }).then(() => true, () => false), 'clé de remontage utilisée sur la pendule : un petit rouage tombe');
  await shot('4-enigmes');

  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence en partie : ${fps.toFixed(0)} images/s (minimum ${MIN_FPS} sur l'émulateur sans carte graphique)`);

  // Bouton retour du téléphone en partie : menu de pause, puis reprise.
  await sleep(500);
  await back();
  if (await until(page, 'retour en partie : pause', () => document.querySelector('.modale [role=dialog]')?.getAttribute('aria-label') === 'Pause', 8000)) check(true, "retour en partie : menu de pause (l'appli ne se ferme pas)");
  else await diag('retour en partie');
  await shot('5-pause');
  await back();
  if (await until(page, 'retour dans la pause : reprise', () => !document.querySelector('.modale'), 8000)) check(true, 'retour dans la pause : la partie reprend');

  // Arrière-plan (bouton accueil) : l'horloge du récit s'arrête, la partie est sauvegardée.
  await page.evaluate(() => localStorage.clear());
  const avant = (await etat(page)).stats.tempsJeu;
  const debut = Date.now();
  await homeAndBack();
  const absent = Date.now() - debut;
  const ecoule = (await etat(page)).stats.tempsJeu - avant;
  await sleep(2500);
  const apres = await etat(page);
  const sauve = await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('kevminuit')));
  if (!check(sauve && (await ecran(page)) === 'jeu' && apres.inventaire.includes('petit_rouage'), `après un passage en arrière-plan : partie sauvegardée et retrouvée (clés : ${sauve})`)) await diag('après accueil');
  check(ecoule < absent - 1000, `horloge du récit arrêtée en arrière-plan (${(ecoule / 1000).toFixed(1)} s comptées sur ${(absent / 1000).toFixed(1)} s)`);

  // Paysage (téléphone tenu à l'horizontale)
  await rotate(page, 1);
  const land = await page.evaluate(() => {
    const inside = (sel) => { const b = document.querySelector(sel)?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1 && b.top >= -1 && b.bottom <= innerHeight + 1; };
    return { w: innerWidth, h: innerHeight, landscape: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, menu: inside('[data-test=menu]'), indice: inside('[data-test=indice]'), scene: inside('.cadre-scene') };
  });
  check(land.landscape && !land.overflow && land.menu && land.indice && land.scene, `paysage : scène, menu et indice à l'écran (${JSON.stringify(land)})`);
  await shot('6-paysage');
  await rotate(page, 0);

  // Retour au titre depuis le menu, « Continuer » proposé, puis sortie par le bouton retour.
  await tapOn(page, '[data-test=menu]');
  await until(page, 'menu ouvert', () => document.querySelector('.modale [role=dialog]')?.getAttribute('aria-label') === 'Pause', 8000);
  await tapOn(page, '[data-test=retour-titre]');
  await until(page, 'retour au titre depuis le menu', () => window.__kevminuit.ecran() === 'titre', 10000);
  check(await page.evaluate(() => !!document.querySelector('[data-test=continuer]')), 'au titre : « Continuer » reprend la partie sauvegardée');
  check((await modale(page)) === null, 'aucun panneau resté ouvert');
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis le titre : l'appli se ferme")) await diag('retour au titre');
} catch (e) {
  error = e;
}
await finish(error);
