// Mise en scène : sceau à chaque énigme résolue, cartel à chaque nouvelle salle, ambiance vivante.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { appliquer, etatInitial } from '../../src/core/moteur';
import { soluce } from '../../src/core/soluce';
import { DEF_SALLES } from '../../src/core/monde';
import { ENIGMES, SALLES, type SalleId } from '../../src/core/types';
import { AMBIANCE, dureeCartel, dureeSceau, enigmesResolues, grains, nouvelleSalle, texteSceau, vibration } from '../../src/ui/mise-en-scene';

describe('sceau des énigmes', () => {
  it('la soluce scelle les six énigmes une à une, dans l’ordre, sans en sauter ni en compter deux fois', () => {
    let e = etatInitial();
    const paliers: number[] = [];
    let avant = enigmesResolues(e);
    expect(avant).toBe(0);
    for (const a of soluce()) {
      e = appliquer(e, a).etat;
      const n = enigmesResolues(e);
      if (n !== avant) paliers.push(n);
      avant = n;
    }
    expect(paliers).toEqual([1, 2, 3, 4, 5, 6]);
    expect(e.fini).toBe(true);
  });

  it('texte : « Énigme résolue · n sur 6 », puis « Dernière énigme ! »', () => {
    expect(texteSceau(1)).toEqual({ titre: 'Énigme résolue', sous: `1 sur ${ENIGMES.length}` });
    expect(texteSceau(5).sous).toBe('5 sur 6');
    expect(texteSceau(6).titre).toBe('Dernière énigme !');
  });

  it('le sceau ne s’attarde pas : moins de 2 s, plus court en mouvement réduit', () => {
    expect(dureeSceau(false)).toBeLessThanOrEqual(2000);
    expect(dureeSceau(true)).toBeLessThan(dureeSceau(false));
  });
});

describe('cartel de salle', () => {
  it('annonce une salle seulement la première fois qu’elle s’ouvre', () => {
    expect(nouvelleSalle(['cabinet'], ['cabinet', 'atelier'])).toBe('atelier');
    expect(nouvelleSalle(['cabinet', 'atelier'], ['cabinet', 'atelier'])).toBeNull();
  });

  it('la soluce fait arriver le joueur dans l’atelier, la serre puis la coupole', () => {
    let e = etatInitial();
    const arrivees: SalleId[] = [];
    for (const a of soluce()) {
      const apres = appliquer(e, a).etat;
      const s = nouvelleSalle(e.visitees, apres.visitees);
      if (s) arrivees.push(s);
      e = apres;
    }
    expect(arrivees).toEqual(['atelier', 'serre', 'coupole']);
  });

  it('chaque salle a un nom et un sous-titre pour son cartel, qui reste moins de 3 s', () => {
    for (const s of SALLES) {
      expect(DEF_SALLES[s].nom.length).toBeGreaterThan(3);
      expect(DEF_SALLES[s].sousTitre.length).toBeGreaterThan(3);
    }
    expect(dureeCartel(false)).toBeLessThanOrEqual(3000);
    expect(dureeCartel(true)).toBeLessThan(dureeCartel(false));
  });
});

describe('ambiance vivante', () => {
  it('chaque salle a sa poussière, déterministe et répartie dans la scène', () => {
    for (const s of SALLES) {
      const g = grains(s);
      expect(g).toHaveLength(AMBIANCE[s].grains);
      expect(grains(s)).toEqual(g);
      for (const x of g) {
        expect(x.x).toBeGreaterThanOrEqual(0);
        expect(x.x).toBeLessThanOrEqual(100);
        expect(x.y).toBeGreaterThanOrEqual(20);
        expect(x.y).toBeLessThanOrEqual(95);
        expect(x.d).toBeGreaterThanOrEqual(7);
        expect(x.delai).toBeLessThanOrEqual(0);
      }
      // Répartie : des grains à gauche et à droite.
      expect(g.some((x) => x.x < 40)).toBe(true);
      expect(g.some((x) => x.x > 60)).toBe(true);
    }
    expect(grains('cabinet')).not.toEqual(grains('serre').slice(0, AMBIANCE.cabinet.grains));
  });

  it('l’ambiance ne prend jamais un toucher', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css).toMatch(/\.ambiance \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.cartel \{[^}]*pointer-events: none/);
    expect(css).toMatch(/\.sceau \{[^}]*pointer-events: none/);
  });
});

describe('vibrations', () => {
  it('le sceau vibre plus longtemps qu’une arrivée, une arrivée plus qu’un objet ramassé', () => {
    const total = (p: number[]) => p.reduce((a, b) => a + b, 0);
    expect(total(vibration('sceau'))).toBeGreaterThan(total(vibration('salle')));
    expect(total(vibration('salle'))).toBeGreaterThan(total(vibration('gain')));
    expect(vibration('echec')).toEqual([40]);
  });

  it('toutes les vibrations passent par le réglage « Vibrations »', () => {
    const src = readFileSync('src/ui/jeu.ts', 'utf8');
    expect(src).not.toMatch(/navigator\.vibrate\?\.\(40\)/);
    expect(src).toMatch(/if \(!this\.hotes\.reglages\(\)\.vibrations\) return;/);
  });
});
