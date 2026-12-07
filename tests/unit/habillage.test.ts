// Habillage « astrolabe et carte du ciel » : géométrie du limbe, constellation des salles, cadran, feuilles de style.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { SALLES } from '../../src/core/types';
import { heureRecit, MINUIT_MS } from '../../src/core/score';
import { araignee, ASTRES_ARAIGNEE, etoile4, graduations, heuresLimbe, mere, PALETTE, polaire, RAYON_TYMPAN, trone } from '../../src/ui/habillage/astrolabe';
import { angleAlidade, minutesDepuis23 } from '../../src/ui/habillage/cadran';
import { carteCiel, FIGURES } from '../../src/ui/habillage/carte-ciel';
import { abscisse, ASTRES_SALLES, traits } from '../../src/ui/habillage/constellation';

const ROOT = new URL('../../', import.meta.url).pathname;
const CSS_DIR = join(ROOT, 'src/ui/habillage/css');
const css = (f: string) => readFileSync(join(CSS_DIR, f), 'utf8');
const toutLeCss = readdirSync(CSS_DIR).map(css).join('\n') + readFileSync(join(ROOT, 'src/styles.css'), 'utf8');

describe('astrolabe', () => {
  it('la palette est celle de la planche', () => {
    expect([PALETTE.nuit, PALETTE.laiton, PALETTE.parchemin, PALETTE.etoile]).toEqual(['#0E1836', '#C6A24A', '#E8E4D8', '#6C7FB8']);
    const racine = readFileSync(join(ROOT, 'src/styles.css'), 'utf8').toLowerCase();
    for (const c of [PALETTE.nuit, PALETTE.laiton, PALETTE.parchemin, PALETTE.etoile]) expect(racine).toContain(c.toLowerCase());
  });

  it('les angles se comptent depuis le haut, dans le sens des aiguilles', () => {
    expect(polaire(100, 0).y).toBeCloseTo(-100);
    expect(polaire(100, 90).x).toBeCloseTo(100);
    expect(polaire(100, 180).y).toBeCloseTo(100);
  });

  it('le limbe porte 72 graduations et deux fois douze heures', () => {
    expect(graduations().match(/M/g)).toHaveLength(72);
    const heures = heuresLimbe().match(/>([IVX]+)</g)!.map((t) => t.slice(1, -1));
    expect(heures).toHaveLength(24);
    expect(heures[0]).toBe('XII');
    expect(heures.slice(0, 12)).toEqual(heures.slice(12));
    expect(new Set(heures).size).toBe(12);
  });

  it('la mère, l’araignée et le trône sont des dessins décoratifs, sans identifiant en double', () => {
    for (const s of [mere('a'), araignee(), trone()]) {
      expect(s.startsWith('<svg')).toBe(true);
      expect(s).toContain('aria-hidden="true"');
      expect(s).not.toMatch(/NaN|undefined/);
    }
    const ids = (s: string) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids(mere('a')).some((i) => ids(mere('b')).includes(i))).toBe(false);
    expect(araignee()).not.toContain(' id=');
  });

  it('chaque étoile de l’araignée tient dans le tympan', () => {
    expect(ASTRES_ARAIGNEE.length).toBeGreaterThanOrEqual(8);
    // L'araignée est agrandie de 1,19 pour remplir le tympan (rayon 100 dans son propre repère).
    for (const e of ASTRES_ARAIGNEE) expect(e.r * 1.19, e.nom).toBeLessThan(100);
    expect(RAYON_TYMPAN).toBeLessThan(100);
    expect(etoile4(0, 0, 9).match(/L/g)).toHaveLength(7);
  });
});

describe('constellation des salles', () => {
  it('une étoile par salle, dans l’ordre du chemin', () => {
    expect(ASTRES_SALLES.map((a) => a.salle)).toEqual([...SALLES]);
    for (const a of ASTRES_SALLES) {
      expect(a.y).toBeGreaterThan(0.2);
      expect(a.y).toBeLessThan(0.65);
    }
    expect(abscisse(0)).toBeCloseTo(0.125);
    expect(abscisse(3)).toBeCloseTo(0.875);
  });

  it('un trait n’est relié que si les deux salles sont ouvertes', () => {
    expect(traits(['cabinet']).map((t) => t.relie)).toEqual([false, false, false]);
    expect(traits(['cabinet', 'atelier']).map((t) => t.relie)).toEqual([true, false, false]);
    expect(traits(['cabinet', 'atelier', 'serre']).map((t) => t.relie)).toEqual([true, true, false]);
    expect(traits([...SALLES]).every((t) => t.relie)).toBe(true);
    const t = traits([...SALLES]);
    for (let i = 0; i + 1 < t.length; i++) expect([t[i]!.x2, t[i]!.y2]).toEqual([t[i + 1]!.x1, t[i + 1]!.y1]);
  });
});

describe('cadran de l’heure', () => {
  it('l’alidade monte de l’horizon (23 h) au zénith (minuit), puis redescend sans dépasser', () => {
    expect(angleAlidade(23, 0)).toBe(-90);
    expect(angleAlidade(23, 30)).toBe(-45);
    expect(angleAlidade(0, 0)).toBe(0);
    expect(angleAlidade(0, 30)).toBe(45);
    expect(angleAlidade(1, 0)).toBe(90);
    expect(angleAlidade(3, 12)).toBe(90);
    expect(minutesDepuis23(0, 10)).toBe(70);
  });

  it('suit l’horloge du récit : zénith exactement à minuit', () => {
    const t = heureRecit(MINUIT_MS);
    expect(angleAlidade(t.h, t.m)).toBe(0);
    const avant = heureRecit(MINUIT_MS - 60_000);
    expect(angleAlidade(avant.h, avant.m)).toBeLessThan(0);
  });
});

describe('carte du ciel', () => {
  it('les constellations relient des astres qui existent', () => {
    for (const f of FIGURES) for (const [a, b] of f.traits) expect(f.astres[a] && f.astres[b], f.nom).toBeTruthy();
  });

  it('la comète et les figures sont optionnelles ; le semis est déterministe', () => {
    expect(carteCiel()).toContain('comete-titre');
    expect(carteCiel({ comete: false })).not.toContain('comete-titre');
    expect(carteCiel({ figures: false })).not.toContain('Lyra');
    expect(carteCiel()).toBe(carteCiel());
  });
});

describe('feuilles de style de l’habillage', () => {
  it('Bodoni Moda est embarquée avec sa licence, sans rien charger en ligne', () => {
    const polices = css('polices.css');
    const fichiers = [...polices.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]!);
    expect(fichiers).toHaveLength(3);
    for (const f of fichiers) {
      expect(f).not.toMatch(/^https?:|^\/\//);
      const chemin = join(CSS_DIR, f);
      expect(existsSync(chemin), f).toBe(true);
      expect(statSync(chemin).size).toBeGreaterThan(5000);
    }
    expect(readFileSync(join(ROOT, 'src/polices/BodoniModa-OFL.txt'), 'utf8')).toContain('SIL Open Font License');
    expect(toutLeCss).not.toMatch(/url\(\s*['"]?(https?:)?\/\//);
    expect(readFileSync(join(ROOT, 'src/styles.css'), 'utf8')).toMatch(/--titre:\s*'Bodoni Moda'/);
  });

  it('les composants génériques ont disparu : ni pastille, ni flou plein écran', () => {
    const habillage = readdirSync(CSS_DIR).map(css).join('\n');
    expect(habillage).not.toMatch(/border-radius:\s*(999px|14px|12px)/);
    expect(toutLeCss).not.toContain('backdrop-filter');
    // La commande principale est une alidade pointée (deux pointes de 22 px), pas un rectangle arrondi :
    // son laiton est dessiné dans le bouton (fondAlidade), sous le libellé.
    expect(css('commandes.css')).toMatch(/\.bouton\.principal \{[^}]*isolation: isolate; background: none;/);
    expect(css('commandes.css')).toMatch(/\.alidade-fond \{[^}]*z-index: -1; pointer-events: none;/);
    const fond = readFileSync(join(ROOT, 'src/ui/habillage/fond-alidade.ts'), 'utf8');
    expect(fond).toContain("'M22 0V58L0 29Z'");
    expect(fond).toContain("'M0 0L22 29L0 58Z'");
    expect(css('commandes.css')).not.toMatch(/\.bouton[^{]*\{[^}]*border-radius/);
  });

  it('cibles tactiles de 48 px au moins pour les commandes de l’habillage', () => {
    const c = css('commandes.css');
    expect(c).toMatch(/\.bouton \{[^}]*min-height: 48px/);
    expect(c).toMatch(/\.icone-bouton, \.fermer \{[^}]*width: 48px; height: 48px/);
    expect(css('astrolabe.css')).toMatch(/\.gravure \{[^}]*min-height: 48px/);
  });

  it('le mouvement signature (la voûte qui tourne) passe par transform et s’arrête en mouvement réduit', () => {
    const a = css('astrolabe.css');
    expect(a).toMatch(/@keyframes voute \{ to \{ transform: rotate\(360deg\); \} \}/);
    expect(a).toMatch(/\.astrolabe-tourne \.voute \{[^}]*animation: voute/);
    expect(toutLeCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
    expect(toutLeCss).toMatch(/html\.sobre \*/);
  });

  it('les menus restent légers à dessiner : mouvements continus par crans, ni filtre ni masque arrondi sur l’astrolabe', () => {
    // Sans carte graphique (émulateur Android de la CI, petits téléphones), un calque pivoté sous
    // un masque arrondi, une ombre filtrée et une comète repeinte à chaque image coûtaient un
    // rendu complet soixante fois par seconde.
    const a = css('astrolabe.css');
    // La voûte tourne dans son dessin SVG : aucun calque HTML pivoté.
    expect(a).toMatch(/\.astrolabe-tourne \.voute \{[^}]*animation: voute \d+s steps\(\d+\) infinite/);
    expect(a).not.toMatch(/\.astrolabe-tourne \{[^}]*animation/);
    expect(araignee()).toMatch(/<g class="voute">/);
    expect(css('menus.css')).toMatch(/\.comete-titre \{[^}]*animation: comete \d+s steps\(\d+\)/);
    expect(a).not.toMatch(/\.astrolabe-ciel \{[^}]*border-radius/);
    expect(a).not.toMatch(/filter:|will-change/);
  });

  it('aucun élément HTML détouré par clip-path (l’émulateur Android de la CI s’y arrête net)', () => {
    // Les découpes sont dessinées dans des images SVG de fond ; seuls les dessins SVG gardent leurs détourages.
    // Ni image SVG de fond : avec elles aussi, l'émulateur s'est arrêté net.
    expect(toutLeCss).not.toMatch(/clip-path\s*:/);
    expect(toutLeCss).not.toContain('data:image/svg');
  });

  it('le focus reste visible sur les pièces découpées', () => {
    const c = css('commandes.css');
    // Liseré de nuit de 3 px, dessiné dans la forme (corps, pointes et pans coupés).
    expect(c).toMatch(/\.bouton\.principal:focus-visible \.alidade-cadre \{ display: inline; \}/);
    expect(readFileSync(join(ROOT, 'src/ui/habillage/fond-alidade.ts'), 'utf8')).toMatch(/class="alidade-cadre" fill="#0e1836"/);
    expect(c).toMatch(/\.icone-bouton:focus-visible[^{]*\{[^}]*outline: none;[^}]*var\(--nuit\)\) 11px 0 \/ calc\(100% - 22px\) 3px/);
    expect(c).toMatch(/\.mini:focus-visible \{[^}]*outline: none;[^}]*var\(--nuit\)\) 8px 0 \/ calc\(100% - 16px\) 3px/);
    expect(css('astrolabe.css')).toMatch(/\.gravure:focus-visible \{[^}]*outline:/);
  });
});
