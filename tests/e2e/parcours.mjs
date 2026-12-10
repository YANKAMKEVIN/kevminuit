/**
 * Parcours automatisé de bout en bout, dans un vrai navigateur (Chromium, format téléphone).
 * Un robot joue toute l'aventure au doigt, comme un joueur, sans jamais appeler le moteur directement :
 *   titre → cabinet (lettre, tiroir à code, pendule, bougie, cheminée, loupe, coffret) →
 *   rechargement de la page (sauvegarde) → atelier (établi, globe du cabinet, burette, étau, engrenages) →
 *   serre (arrosoir, fontaine, pot, miroirs, fleur, trappe) → coupole (télescope, planétaire) → écran de fin.
 * Il vérifie aussi : mauvais code, indices, menu, réglages, sauvegarde corrompue (copie de secours),
 * et qu'aucune erreur JavaScript n'apparaît. Les captures sont écrites dans captures-e2e/.
 */
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const RACINE = new URL('../../dist/', import.meta.url).pathname;
const CAPTURES = process.env.CAPTURES_DIR ?? new URL('../../captures-e2e/', import.meta.url).pathname;
mkdirSync(CAPTURES, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const serveur = createServer((req, res) => {
  const chemin = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  let f = join(RACINE, chemin);
  if (!f.startsWith(RACINE) || !existsSync(f) || statSync(f).isDirectory()) f = join(RACINE, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' });
  res.end(readFileSync(f));
});
await new Promise((r) => serveur.listen(0, r));
const URL_JEU = `http://127.0.0.1:${serveur.address().port}/?robot`;

let echecs = 0;
const verifier = (cond, message) => {
  if (!cond) {
    echecs++;
    console.error(`  ✗ ${message}`);
  } else console.log(`  ✓ ${message}`);
};

const navigateur = await chromium.launch();
const contexte = await navigateur.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, locale: 'fr-FR' });
await contexte.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
const page = await contexte.newPage();
const erreurs = [];
page.on('pageerror', (e) => erreurs.push(String(e)));
page.on('console', (m) => {
  if (m.type() === 'error' && !/fonts\.g|ERR_FAILED|net::/.test(m.text())) erreurs.push(m.text());
});
page.on('dialog', (d) => d.accept());

const capture = (nom) => page.screenshot({ path: `${CAPTURES}${nom}.png` });
const pause = (ms) => page.waitForTimeout(ms);
const etat = () => page.evaluate(() => window.__kevminuit.etat());
const modaleOuverte = async () => (await page.locator('[data-test=modale]').count()) > 0;
const fermerModale = async () => {
  while (await modaleOuverte()) {
    await page.locator('[data-test=modale] [data-test=fermer]').first().click();
    await pause(60);
  }
};

async function toucher(zone, objet) {
  await fermerModale();
  const choisi = page.locator('.objet.choisi');
  if ((await choisi.count()) && (await choisi.getAttribute('data-objet')) !== objet) await choisi.click();
  if (objet && !(await page.locator(`.objet.choisi[data-objet="${objet}"]`).count())) await page.locator(`[data-objet="${objet}"]`).click();
  await page.locator(`[data-zone="${zone}"]`).click();
  await pause(120);
}

async function combiner(a, b) {
  await fermerModale();
  await page.locator(`[data-objet="${a}"]`).click();
  await page.locator(`[data-objet="${b}"]`).click();
  await pause(120);
}

async function cadenas(code) {
  for (let i = 0; i < 4; i++) for (let k = 0; k < Number(code[i]); k++) await page.locator(`[data-test=plus-${i}]`).click();
  await page.locator('[data-test=valider]').click();
  await pause(150);
}

const possede = async (o) => (await etat()).inventaire.includes(o);
const drapeau = async (d) => (await etat()).drapeaux.includes(d);
const salle = async () => (await etat()).salle;
const texteNarration = () => page.locator('.narration').innerText();

console.log('KEVMINUIT — parcours de bout en bout');
await page.goto(URL_JEU);
await page.evaluate(() => localStorage.clear());
await page.goto(URL_JEU);
await page.waitForSelector('[data-test=nouvelle]');
await capture('01_titre');
verifier((await page.locator('[data-test=continuer]').count()) === 0, 'titre : pas de « Continuer » sans partie');

// ─── Grille « top 10 mobile » : accueil, premier geste, cibles, contrastes ───
console.log('Grille top 10 mobile');
const HAUTEUR = page.viewportSize().height;
const NUIT = [14, 24, 54];
const LAITON = [198, 162, 74];
const lum = (c) => {
  const f = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
/** Contraste WCAG d'un texte (couleur et opacité calculées) posé sur un fond opaque. */
async function contraste(selecteur, fond) {
  const { couleur, opacite } = await page.locator(selecteur).first().evaluate((el) => ({ couleur: getComputedStyle(el).color, opacite: Number(getComputedStyle(el).opacity) }));
  const [r, g, b, a = 1] = couleur.match(/[\d.]+/g).map(Number);
  const c = [r, g, b].map((v, k) => v * a * opacite + fond[k] * (1 - a * opacite));
  const [haut, bas] = [lum(c), lum(fond)].sort((x, y) => y - x);
  return (haut + 0.05) / (bas + 0.05);
}
const jouer = await page.locator('[data-test=nouvelle]').boundingBox();
const centreJouer = (jouer.y + jouer.height / 2) / HAUTEUR;
verifier(jouer.width >= 240 && jouer.height >= 52, `accueil : bouton principal de ${Math.round(jouer.width)} × ${Math.round(jouer.height)} px (au moins 240 × 52)`);
verifier(centreJouer >= 0.72 && centreJouer <= 0.79, `accueil : bouton principal à ${(centreJouer * 100).toFixed(1)} % de la hauteur (entre 72 et 79 %)`);
verifier((await page.locator('.ecran-titre .bouton.principal').count()) === 1, 'accueil : un seul bouton principal');
verifier((await page.locator('.ecran-titre button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).length)) === 0, 'accueil : toutes les commandes font au moins 44 px');
// « Réglages » est gravé dans le laiton du dos de l'astrolabe ; le reste se lit sur la carte du ciel.
for (const [sel, fond] of [['.surtitre', NUIT], ['.logo', NUIT], ['.soustitre', NUIT], ['.mention', NUIT], ['[data-test=reglages]', LAITON], ['[data-test=nouvelle]', LAITON]]) {
  const c = await contraste(sel, fond);
  verifier(c >= 4.5, `accueil : « ${sel} » lisible (contraste ${c.toFixed(1)}:1)`);
}
// ─── Identité : l'astrolabe porte le menu ───
{
  const disque = await page.locator('.ecran-titre .astrolabe-disque').boundingBox();
  const pivot = { x: disque.x + disque.width / 2, y: disque.y + disque.height / 2 };
  verifier(Math.abs(pivot.x - (jouer.x + jouer.width / 2)) < 3 && Math.abs(pivot.y - (jouer.y + jouer.height / 2)) < 3, 'identité : l’alidade « Viser » passe par le pivot de l’astrolabe');
  verifier((await page.locator('[data-test=nouvelle]').innerText()).toUpperCase().startsWith('VISER'), 'identité : le verbe du jeu est « Viser »');
  verifier(await page.evaluate(() => document.fonts.check("700 20px 'Bodoni Moda'") && [...document.fonts].some((f) => f.family.includes('Bodoni Moda') && f.status === 'loaded')), 'identité : Bodoni Moda est chargée depuis le jeu, sans réseau');
  verifier((await page.locator('.ecran-titre .astrolabe-tourne .voute').evaluate((el) => getComputedStyle(el).animationName)) === 'voute', 'identité : la voûte de l’araignée tourne au repos');
  const dans = await page.evaluate(() => {
    const d = document.querySelector('.astrolabe-disque').getBoundingClientRect();
    const boite = (el) => el.getBoundingClientRect();
    const tient = [...document.querySelectorAll('.ecran-titre .astrolabe button')].every((el) => boite(el).left >= d.left - 1 && boite(el).right <= d.right + 1 && boite(el).bottom <= d.bottom + 1);
    const cart = boite(document.querySelector('.cartouche'));
    const trone = boite(document.querySelector('.astrolabe-suspension'));
    return { tient, libre: cart.bottom < trone.top, large: document.documentElement.scrollWidth <= innerWidth, mention: boite(document.querySelector('.mention')).top >= d.bottom };
  });
  verifier(dans.tient && dans.libre && dans.large && dans.mention, `identité : rien ne déborde ni ne se chevauche à l’accueil (${JSON.stringify(dans)})`);
  verifier((await page.locator('.ecran-titre').evaluate((el) => el.querySelectorAll('[style*="border-radius"], .rangee').length)) === 0, 'identité : plus de boutons arrondis en rangée');
}
const depart = Date.now();
await page.locator('[data-test=nouvelle]').tap();
await page.waitForSelector('[data-zone=lettre]');
verifier((await salle()) === 'cabinet', 'la partie commence dans le cabinet');
const pret = Date.now() - depart;
verifier((await page.evaluate(() => window.__kevminuit.ecran())) === 'jeu' && pret < 10_000, `un seul écran avant de jouer, premier geste possible en ${(pret / 1000).toFixed(1)} s (moins de 10 s)`);
verifier(/23 h.*minuit/.test(await texteNarration()), 'le récit tient en une ligne dans la scène, sans carton à passer');
const lettre = await page.locator('[data-zone=lettre]').boundingBox();
const main = await page.locator('.main-guide').boundingBox();
verifier(!!main && Math.hypot(main.x + main.width / 2 - (lettre.x + lettre.width / 2), main.y + main.height / 2 - (lettre.y + lettre.height / 2)) < 50, 'une main fantôme désigne la lettre, le reste de la scène est assombri');
verifier((await page.locator('.zones.guidee .zone.guide').count()) === 1, 'une seule zone reste éclairée');
// Cibles : chaque zone se touche sur 44 px au moins, même la bougie (32 px de large à l'écran).
const cibles = await page.evaluate(() =>
  [...document.querySelectorAll('[data-zone]')].map((el) => {
    const r = el.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    const dx = Math.max(r.width, 44) / 2 - 2;
    const dy = Math.max(r.height, 44) / 2 - 2;
    const touche = (x, y) => document.elementFromPoint(x, y)?.closest('[data-zone]');
    const coins = [[cx - dx, cy], [cx + dx, cy], [cx, cy - dy], [cx, cy + dy]].filter(([x, y]) => touche(x, y) === el).length;
    return { zone: el.dataset.zone, l: Math.round(r.width), h: Math.round(r.height), coins, centre: touche(cx, cy) === el };
  }),
);
const petites = cibles.filter((c) => c.l < 44 || c.h < 44);
verifier(cibles.every((c) => c.centre), 'chaque zone répond en son centre');
verifier(petites.length > 0 && petites.every((c) => c.coins >= 3), `les ${petites.length} petites zones (${petites.map((c) => `${c.zone} ${c.l} × ${c.h}`).join(', ')}) se touchent sur 44 px au moins`);
verifier((await page.locator('.barre button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 44 || el.getBoundingClientRect().height < 44).length)) === 0, 'barre du haut : menu, zones et indice font au moins 44 px');
{
  const astres = await page.evaluate(() => ({ etoiles: document.querySelectorAll('.constellation .astre').length, ouvertes: document.querySelectorAll('.constellation button.astre').length, relies: document.querySelectorAll('.constellation-traits .relie').length, actif: document.querySelector('.constellation .astre.actif')?.dataset.salle }));
  verifier(astres.etoiles === 4 && astres.ouvertes === 1 && astres.relies === 0 && astres.actif === 'cabinet', `HUD : la constellation des salles compte quatre étoiles, une seule ouverte (${JSON.stringify(astres)})`);
  verifier((await page.locator('.constellation button.astre').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 48 || el.getBoundingClientRect().height < 48).length)) === 0, 'HUD : chaque étoile ouverte se touche sur 48 px au moins');
  const angle = await page.locator('.cadran-alidade').evaluate((el) => el.style.transform);
  verifier(angle === 'rotate(-90deg)' && /23 h 00/.test(await page.locator('.horloge').innerText()), `HUD : à 23 h, l’alidade du cadran est à l’horizon (${angle})`);
  const debord = await page.evaluate(() => [...document.querySelectorAll('.barre > *, .constellation > *, .narration')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1).length);
  verifier(debord === 0, 'HUD : rien ne déborde de l’écran');
}
await capture('02_cabinet');
// Le premier geste : toucher la lettre là où la main la montre.
await page.touchscreen.tap(lettre.x + lettre.width / 2, lettre.y + lettre.height / 2);
await page.waitForSelector('[data-test=modale]');
verifier((await page.locator('.main-guide').count()) === 0 && (await page.locator('.zones.guidee').count()) === 0, 'au premier toucher, la lettre s’ouvre et la main disparaît');
verifier((await etat()).stats.actions === 1, 'aucun toucher sans effet : le premier geste compte');

// ─── Le Cabinet ───
console.log('Le Cabinet');
await toucher('lettre');
verifier(await modaleOuverte(), 'la lettre de Célestine s’ouvre');
await capture('03_lettre');
// Pause : le même astrolabe, l'alidade reprend la visée.
await fermerModale();
await page.locator('[data-test=menu]').click();
verifier((await page.locator('[data-test=modale] .astrolabe').count()) === 1 && (await page.locator('[data-test=modale] .astrolabe button').count()) === 3, 'pause : menu circulaire gravé, trois commandes sur l’astrolabe');
verifier((await page.locator('[data-test=modale] button').evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width < 48 || el.getBoundingClientRect().height < 48).length)) === 0, 'pause : toutes les commandes font au moins 48 px');
await capture('03b_pause');
await page.locator('[data-test=reprendre]').click();
verifier(!(await modaleOuverte()), 'pause : l’alidade « Reprendre » referme le menu');
await toucher('pendule');
await capture('04_pendule');
await toucher('tiroir');
verifier(await page.locator('.enigme-cadenas').isVisible(), 'le tiroir ouvre un cadenas à molettes');
await cadenas('1234');
verifier(!(await drapeau('tiroir_ouvert')) && (await etat()).stats.essaisRates === 1, 'un mauvais code est refusé et compté');
for (let i = 0; i < 4; i++) for (let k = 0; k < 10 - [1, 2, 3, 4][i]; k++) await page.locator(`[data-test=plus-${i}]`).click();
await capture('05_cadenas');
await cadenas('1040');
verifier(await drapeau('tiroir_ouvert'), 'le code 1040 ouvre le tiroir');
{
  const mes = await page.evaluate(() => window.__kevminuit.miseEnScene());
  verifier(mes?.sceaux === 1 && mes?.cartels === 1, `mise en scène : cartel du cabinet à l’ouverture et sceau de la première énigme (${JSON.stringify(mes)})`);
  verifier(mes?.travellings === 1 && mes?.plongees >= 2 && mes?.vols >= 3, `caméra : travelling d’arrivée, plongée sur la lettre et le tiroir, trois objets envolés vers la poche (${JSON.stringify(mes)})`);
  const sceau = await page.locator('[data-test=sceau]').evaluate((el) => getComputedStyle(el).pointerEvents).catch(() => 'absent');
  verifier(sceau === 'none' || sceau === 'absent', 'le sceau ne prend aucun toucher');
  verifier((await page.locator('.ambiance i').count()) >= 12, 'la scène respire : poussière dorée dans le rayon de lune');
}
verifier((await possede('loupe')) && (await possede('allumettes')) && (await possede('cle_remontage')), 'loupe, allumettes et clé de remontage obtenues');
await toucher('pendule', 'cle_remontage');
verifier(await possede('petit_rouage'), 'la clé de remontage relance la pendule : petit rouage');
await toucher('bougie');
await page.locator('[data-objet=bougie]').click();
await capture('06_inventaire_selection');
await page.locator('[data-objet=bougie]').click();
await combiner('allumettes', 'bougie');
verifier(await possede('bougie_allumee'), 'allumettes + bougie = bougie allumée');
await toucher('cheminee', 'bougie_allumee');
verifier(await drapeau('suie_revelee'), 'la bougie révèle l’inscription de la cheminée');
await capture('07_suie');
await toucher('tableau', 'loupe');
verifier(await drapeau('annee_lue'), 'la loupe révèle l’année 1835');
await capture('08_tableau_loupe');
await toucher('coffret');
await cadenas('1835');
verifier(await possede('cle_atelier'), 'le coffret donne la clé de l’atelier');

// Indice demandé (niveau 1).
await fermerModale();
await page.locator('[data-test=indice]').click();
await page.locator('[data-test=confirmer-indice]').click();
await pause(150);
verifier((await etat()).stats.indices === 1 && (await texteNarration()).includes('porte'), 'un indice pertinent est donné (clé → porte)');
await capture('09_indice');

// Sauvegarde : rechargement complet de la page en pleine partie.
await page.reload();
await page.waitForSelector('[data-test=continuer]');
await capture('10_titre_continuer');
await page.locator('[data-test=continuer]').click();
await page.waitForSelector('[data-zone=porte_atelier]');
verifier((await possede('cle_atelier')) && (await etat()).stats.indices === 1, 'après rechargement, la partie reprend à l’identique');

await toucher('porte_atelier', 'cle_atelier');
verifier((await salle()) === 'atelier', 'la clé ouvre l’atelier');
verifier((await page.locator('[data-test=cartel]').count()) === 1 && (await page.locator('[data-test=cartel] strong').innerText()).includes('Atelier'), 'un cartel annonce l’atelier à son ouverture');
await pause(700);
await capture('11_atelier');

// ─── L'Atelier ───
console.log("L'Atelier");
await toucher('mecanisme');
verifier(!(await modaleOuverte()) && (await texteNarration()).includes('manque'), 'le panneau signale les rouages manquants');
await toucher('etabli');
verifier(await possede('tournevis'), 'tournevis trouvé sur l’établi');
await toucher('porte_cabinet');
await toucher('globe', 'tournevis');
verifier(await possede('lentille'), 'le tournevis ouvre le globe : lentille');
await page.locator('[data-salle=atelier]').click();
await pause(100);
verifier((await salle()) === 'atelier', 'la constellation permet de changer de salle');
verifier((await page.locator('.constellation-traits .relie').count()) >= 1 && (await page.locator('.constellation .astre.actif').getAttribute('data-salle')) === 'atelier', 'la constellation relie les salles ouvertes et marque la salle courante');
await toucher('etagere');
await toucher('etau', 'burette');
verifier(await possede('rouage_moyen'), 'l’huile desserre l’étau : rouage moyen');
await toucher('mecanisme');
verifier(await page.locator('.enigme-engrenages').isVisible(), 'le panneau d’engrenages s’ouvre');
const cible = ['grand', 'petit', 'moyen'];
// Mauvaise tentative d'abord : chevauchement.
await page.locator('[data-test=axe-0]').click();
await page.locator('[data-test=axe-1]').click();
await capture('12_engrenages_essai');
const regler = async (i, t) => {
  for (let n = 0; n < 6; n++) {
    if ((await page.locator(`[data-test=axe-${i}]`).getAttribute('aria-label')).endsWith(t)) return;
    await page.locator(`[data-test=axe-${i}]`).click();
  }
};
await regler(1, 'vide');
await regler(2, 'vide');
for (let i = 0; i < 3; i++) await regler(i, cible[i]);
await capture('13_engrenages_resolus');
await page.waitForFunction(() => window.__kevminuit.etat().drapeaux.includes('engrenages_poses'), null, { timeout: 5000 });
verifier(await possede('cle_serre'), 'les engrenages réveillent le hibou : clé de la serre');
await pause(300);
await capture('14_hibou');
await toucher('porte_serre', 'cle_serre');
verifier((await salle()) === 'serre', 'la clé ouvre la serre');
await pause(700);
await capture('15_serre');

// ─── La Serre ───
console.log('La Serre');
await toucher('pot', 'lentille');
verifier((await etat()).drapeaux.includes('pot_arrose') === false && (await possede('lentille')), 'un mauvais objet est refusé sans être perdu');
await toucher('arrosoir');
await toucher('fontaine', 'arrosoir');
verifier(await possede('arrosoir_plein'), 'l’arrosoir se remplit à la fontaine');
await toucher('pot', 'arrosoir_plein');
verifier(await possede('carte_ciel'), 'arroser le pot révèle la carte du ciel');
await fermerModale();
await page.locator('[data-objet=carte_ciel]').click();
await page.locator('[data-test=examiner]').click();
verifier(await page.locator('.vue-svg').isVisible(), 'la carte du ciel s’examine en gros plan');
await capture('16_carte_ciel');
await fermerModale();
await page.locator('[data-objet=carte_ciel]').click();
await toucher('miroirs');
await capture('17_miroirs_depart');
for (const i of [0, 2, 4]) await page.locator(`[data-test=miroir-${i}]`).click();
await capture('18_miroirs_resolus');
await page.waitForFunction(() => window.__kevminuit.etat().drapeaux.includes('miroirs_alignes'), null, { timeout: 5000 });
verifier(true, 'le rayon de lune atteint la fleur');
await toucher('fleur');
verifier(await possede('etoile_cuivre'), 'la fleur ouverte donne l’étoile de cuivre');
await capture('19_fleur');
await toucher('trappe');
const code = ['dragon', 'lyre', 'cygne', 'aigle'];
for (let i = 0; i < 4; i++)
  for (let n = 0; n < 6 && (await page.locator(`[data-test=cadran-${i}]`).getAttribute('data-valeur')) !== code[i]; n++) await page.locator(`[data-test=cadran-${i}]`).click();
await capture('20_trappe');
await page.locator('[data-test=valider]').click();
await pause(150);
verifier((await salle()) === 'coupole', 'la trappe s’ouvre sur la coupole');
await pause(700);
await capture('21_coupole');

// ─── La Coupole ───
console.log('La Coupole');
await toucher('planetaire');
verifier(!(await modaleOuverte()), 'le planétaire est bloqué tant que le Soleil manque');
await toucher('telescope', 'lentille');
verifier(await drapeau('telescope_repare'), 'la lentille répare le télescope');
await capture('22_telescope');
await toucher('planetaire', 'etoile_cuivre');
verifier(await page.locator('.enigme-planetaire').isVisible(), 'l’étoile libère le planétaire');
// Cible [3, 6, 1, 4] : chaque anneau entraîne le suivant.
const cibleP = [3, 6, 1, 4];
let report = 0;
for (let i = 0; i < 4; i++) {
  const n = (((cibleP[i] - report) % 8) + 8) % 8;
  for (let k = 0; k < n; k++) await page.locator(`[data-test=plus-${i}]`).click();
  report = n;
  if (i === 1) await capture('23_planetaire');
}
await page.waitForSelector('[data-test=fin]', { timeout: 15000 });
await pause(1500);
await capture('24_fin');
verifier(await page.locator('[data-test=fin]').isVisible(), 'écran de fin affiché');
const file = await page.locator('.contenu-fin.file > :not(.boutons-titre)').evaluateAll((els) => els.map((el) => ({ cls: el.className, d: Number(getComputedStyle(el).getPropertyValue('--rang') || 0) })));
verifier(file.at(-1).cls === 'suite' && file.every((f, k) => f.d === k), `bilan en file : ${file.length} lignes, une toutes les 300 ms, la prochaine marche en dernier`);
verifier((await page.locator('.exploit').innerText()).length > 10 && (await page.locator('.suite').innerText()).length > 10, 'le bilan nomme la réussite et annonce la suite');
for (const sel of ['.contenu-fin .surtitre', '.contenu-fin h1', '.recit', '.rang', '.exploit', '.bilan dt', '.bilan dd', '.suite']) {
  const c = await contraste(sel, NUIT);
  verifier(c >= 4.5, `fin : « ${sel} » lisible (contraste ${c.toFixed(1)}:1)`);
}
const rejouer = await page.locator('[data-test=rejouer]').boundingBox();
verifier(rejouer.width >= 240 && rejouer.height >= 52, `fin : « Rejouer » fait ${Math.round(rejouer.width)} × ${Math.round(rejouer.height)} px`);
verifier((await page.locator('.etoiles .pleine').count()) >= 1, 'le bilan affiche des étoiles');

// ─── Sauvegarde corrompue ───
console.log('Robustesse');
await page.evaluate(() => localStorage.setItem('kevminuit.sauvegarde', '{"v":2,"somme":"00000000","donnees":"{}"}'));
await page.reload();
await page.waitForSelector('[data-test=nouvelle]');
verifier((await page.locator('.toast').count()) > 0, 'une sauvegarde abîmée est signalée et la copie de secours reprend');
verifier((await page.locator('.palmares').count()) > 0, 'le palmarès est conservé grâce à la copie de secours');
await capture('25_titre_palmares');

// Réglages depuis le titre.
await page.locator('[data-test=reglages]').click();
await page.locator('[data-test=reglage-zonesVisibles]').click();
verifier(await page.evaluate(() => window.__kevminuit.app.sauvegarde.reglages.zonesVisibles), 'les réglages s’enregistrent');
await capture('26_reglages');

// ─── Caméra et vols, animations actives (hors mode robot) ───
console.log('Caméra et vols');
{
  await page.goto(URL_JEU.replace('?robot', ''));
  await page.evaluate(() => localStorage.clear());
  await page.goto(URL_JEU.replace('?robot', ''));
  await page.locator('[data-test=nouvelle]').click();
  await pause(150);
  verifier((await page.locator('.cadre-scene.arrivee').count()) === 1, 'à l’ouverture, la caméra recule depuis le cœur du cabinet');
  await pause(500);
  verifier((await page.locator('.cadre-scene.claque').count()) === 1, 'la porte claque : la pièce tremble');
  await pause(2400);
  await page.locator('[data-zone=lettre]').click();
  const plonge = await page.evaluate(() => ({ cadre: document.querySelector('.cadre-scene').classList.contains('plonge'), modale: document.querySelector('.modale')?.classList.contains('plongee'), dx: document.querySelector('.modale .panneau')?.style.getPropertyValue('--dy') }));
  verifier(plonge.cadre && plonge.modale && parseInt(plonge.dx) > 50, `toucher la lettre : la caméra s’en rapproche et la lettre surgit de la table (${JSON.stringify(plonge)})`);
  await page.locator('[data-test=modale] [data-test=fermer]').click();
  verifier((await page.locator('.cadre-scene.plonge').count()) === 0, 'fermer la lettre : la caméra recule');
  // Reflets de minuit : la lettre lue, un reflet de lune balaie les autres objets, un à un.
  await pause(520);
  const reflets = await page.evaluate(() => ({ n: document.querySelectorAll('.zone .reflet').length, lettre: !!document.querySelector('[data-zone=lettre] .reflet') }));
  verifier(reflets.n >= 4 && !reflets.lettre, `reflets : la lune balaie ${reflets.n} objets pas encore touchés, pas la lettre déjà lue`);
  await pause(450);
  await capture('28_reflets');
  await pause(2200);
  verifier((await page.locator('.reflet').count()) === 0, 'reflets : le balayage s’efface de lui-même');
  const calque = await page.locator('.zones').boundingBox();
  await page.mouse.click(calque.x + calque.width * 0.5, calque.y + calque.height * 0.04);
  verifier((await page.locator('.zones .onde').count()) === 1, 'toucher un endroit vide : une onde de laiton répond');
  const bougie = await page.locator('[data-zone=bougie]').boundingBox();
  await page.locator('[data-zone=bougie]').click();
  await pause(320);
  const vol = await page.evaluate(() => {
    const v = document.querySelector('.vol-objet')?.getBoundingClientRect();
    return { vol: !!v, y: v ? v.top + v.height / 2 : 0, etincelles: document.querySelectorAll('.etincelle-vol').length, attend: !!document.querySelector('.objet.attend[data-objet=bougie]') };
  });
  verifier(vol.vol && vol.etincelles >= 3 && vol.attend, `la bougie décolle avec une traînée d’étincelles, sa case attend (${JSON.stringify(vol)})`);
  verifier(vol.y < bougie.y + bougie.height / 2, 'la bougie monte au-dessus de la cheminée avant de plonger vers la poche');
  await pause(900);
  const pose = await page.evaluate(() => ({ vols: document.querySelectorAll('.vol-objet, .etincelle-vol').length, nouveau: !!document.querySelector('.objet.nouveau[data-objet=bougie]'), attend: !!document.querySelector('.objet.attend') }));
  verifier(pose.vols === 0 && pose.nouveau && !pose.attend, `la bougie se pose dans sa poche, qui s’allume (${JSON.stringify(pose)})`);
  await capture('27_bougie_posee');
}

if (erreurs.length) console.error(erreurs.join('\n'));
verifier(erreurs.length === 0, 'aucune erreur JavaScript');

await navigateur.close();
serveur.close();
console.log(echecs ? `\n${echecs} vérification(s) en échec` : '\nParcours complet : tout est vert.');
process.exit(echecs ? 1 : 0);
