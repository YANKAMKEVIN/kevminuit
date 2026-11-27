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
await page.locator('[data-test=nouvelle]').click();
await page.waitForSelector('[data-zone=lettre]');
verifier((await salle()) === 'cabinet', 'la partie commence dans le cabinet');
await capture('02_cabinet');

// ─── Le Cabinet ───
console.log('Le Cabinet');
await toucher('lettre');
verifier(await modaleOuverte(), 'la lettre de Célestine s’ouvre');
await capture('03_lettre');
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
verifier((await salle()) === 'atelier', 'les onglets permettent de changer de salle');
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

if (erreurs.length) console.error(erreurs.join('\n'));
verifier(erreurs.length === 0, 'aucune erreur JavaScript');

await navigateur.close();
serveur.close();
console.log(echecs ? `\n${echecs} vérification(s) en échec` : '\nParcours complet : tout est vert.');
process.exit(echecs ? 1 : 0);
