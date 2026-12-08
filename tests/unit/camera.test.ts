// Caméra et objets : la scène se rapproche de ce qu'on touche, les objets volent en arc jusqu'à la poche.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { arcVol, decalageSurgir, dureeVol, PLONGEE, TRAINEE, viseeCamera } from '../../src/ui/mise-en-scene';

describe('vol des objets vers la poche', () => {
  const depart = { x: 300, y: 450 };
  const arrivee = { x: 40, y: 800 };

  it('part de l’objet touché et se pose exactement sur sa case', () => {
    const c = arcVol(depart, arrivee);
    expect(c[0]).toEqual(depart);
    expect(c.at(-1)).toEqual(arrivee);
    expect(c).toHaveLength(15);
  });

  it('monte d’abord au-dessus de la scène avant de plonger vers l’inventaire', () => {
    const c = arcVol(depart, arrivee);
    const sommet = Math.min(...c.map((p) => p.y));
    expect(sommet).toBeLessThan(depart.y - 40);
    const iSommet = c.findIndex((p) => p.y === sommet);
    expect(iSommet).toBeGreaterThan(0);
    expect(iSommet).toBeLessThan(c.length - 1);
  });

  it('décolle doucement : les premiers pas sont plus courts que ceux du milieu', () => {
    const c = arcVol(depart, arrivee);
    const pas = (i: number) => Math.hypot(c[i + 1]!.x - c[i]!.x, c[i + 1]!.y - c[i]!.y);
    expect(pas(0)).toBeLessThan(pas(6));
    expect(pas(c.length - 2)).toBeLessThan(pas(6));
  });

  it('même un objet ramassé juste au-dessus de sa poche fait un vrai saut', () => {
    const c = arcVol({ x: 60, y: 760 }, { x: 40, y: 800 });
    expect(Math.min(...c.map((p) => p.y))).toBeLessThanOrEqual(760 - 30);
  });

  it('dure moins d’une seconde, et rien en mouvement réduit', () => {
    expect(dureeVol(false)).toBeGreaterThanOrEqual(600);
    expect(dureeVol(false)).toBeLessThan(1000);
    expect(dureeVol(true)).toBe(0);
    expect(TRAINEE).toBeGreaterThan(0);
  });
});

describe('caméra', () => {
  const boite = { left: 0, top: 260, width: 390, height: 500 };

  it('vise le point touché, dans le repère de la scène', () => {
    expect(viseeCamera({ x: 200, y: 560 }, boite)).toEqual({ x: 200, y: 300 });
  });

  it('ne vise jamais trop près d’un bord, pour ne pas découvrir le vide autour de la scène', () => {
    const v = viseeCamera({ x: 2, y: 758 }, boite);
    expect(v.x).toBeGreaterThanOrEqual(390 * 0.15);
    expect(v.y).toBeLessThanOrEqual(500 * 0.85);
  });

  it('se rapproche franchement sans perdre l’objet de vue', () => {
    expect(PLONGEE).toBeGreaterThan(1.1);
    expect(PLONGEE).toBeLessThan(1.5);
  });

  it('fait surgir la fenêtre depuis l’objet touché', () => {
    expect(decalageSurgir({ x: 195, y: 422 }, { left: 0, top: 0, width: 390, height: 844 })).toEqual({ x: 0, y: 0 });
    expect(decalageSurgir({ x: 300, y: 600 }, { left: 0, top: 0, width: 390, height: 844 })).toEqual({ x: 105, y: 178 });
  });

  it('les transformations de caméra gardent la scène centrée (translate -50 %)', () => {
    const css = readFileSync(new URL('../../src/styles.css', import.meta.url), 'utf8');
    const regles = css.split('\n').filter((l) => /\.cadre-scene\.(plonge|arrivee) > \.scene\b/.test(l) && /transform:|animation:/.test(l));
    expect(regles.length).toBeGreaterThan(0);
    expect(css).toMatch(/\.cadre-scene\.plonge > \.scene \{ transform: translate\(-50%, -50%\) scale/);
    expect(css).toMatch(/@keyframes travelling-scene \{ from \{ transform: translate\(-50%, -50%\)[^}]*\} to \{ transform: translate\(-50%, -50%\); \} \}/);
  });
});
