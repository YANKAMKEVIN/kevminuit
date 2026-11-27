import type { Son } from '../core/types';

/**
 * Sons et ambiance entièrement synthétisés (Web Audio) : aucun fichier à télécharger.
 * Ambiance : nappe grave et douce + tic-tac lointain ; effets : cliquetis, déverrouillage, carillon.
 */
export class Audio {
  private ctx: AudioContext | null = null;
  private maitre: GainNode | null = null;
  private nappe: { arreter: () => void } | null = null;
  son = true;
  musique = true;

  private contexte(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
      this.maitre = this.ctx.createGain();
      this.maitre.gain.value = 0.55;
      this.maitre.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  /** À appeler sur un geste du joueur (politique d'autoplay des navigateurs). */
  reveiller(): void {
    const c = this.contexte();
    if (c && c.state === 'suspended') void c.resume();
    if (this.musique && !this.nappe) this.demarrerNappe();
  }

  private note(freq: number, debut: number, duree: number, type: OscillatorType = 'sine', volume = 0.2, glisse?: number): void {
    const c = this.ctx;
    if (!c || !this.maitre) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime + debut);
    if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, c.currentTime + debut + duree);
    g.gain.setValueAtTime(0.0001, c.currentTime + debut);
    g.gain.exponentialRampToValueAtTime(volume, c.currentTime + debut + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + debut + duree);
    o.connect(g).connect(this.maitre);
    o.start(c.currentTime + debut);
    o.stop(c.currentTime + debut + duree + 0.05);
  }

  private bruit(debut: number, duree: number, filtre: number, volume = 0.2): void {
    const c = this.ctx;
    if (!c || !this.maitre) return;
    const n = Math.floor(c.sampleRate * duree);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource();
    s.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filtre;
    const g = c.createGain();
    g.gain.value = volume;
    s.connect(f).connect(g).connect(this.maitre);
    s.start(c.currentTime + debut);
  }

  jouer(s: Son): void {
    if (!this.son) return;
    const c = this.contexte();
    if (!c) return;
    switch (s) {
      case 'clic':
        this.bruit(0, 0.04, 2400, 0.12);
        break;
      case 'ramasser':
        this.note(660, 0, 0.12, 'triangle', 0.14);
        this.note(990, 0.07, 0.18, 'triangle', 0.12);
        break;
      case 'deverrouiller':
        this.bruit(0, 0.05, 1800, 0.25);
        this.bruit(0.12, 0.06, 900, 0.3);
        this.note(523, 0.18, 0.4, 'sine', 0.12);
        this.note(784, 0.28, 0.5, 'sine', 0.1);
        break;
      case 'echec':
        this.note(196, 0, 0.18, 'square', 0.05, 150);
        this.bruit(0, 0.06, 500, 0.12);
        break;
      case 'mecanisme':
        for (let i = 0; i < 6; i++) this.bruit(i * 0.07, 0.03, 1500 + i * 120, 0.18);
        break;
      case 'tic':
        for (let i = 0; i < 4; i++) this.bruit(i * 0.5, 0.03, i % 2 ? 2200 : 1600, 0.2);
        break;
      case 'eau':
        for (let i = 0; i < 7; i++) this.note(700 + Math.random() * 500, i * 0.06, 0.08, 'sine', 0.06, 300);
        break;
      case 'lumiere':
        [880, 1109, 1319, 1760].forEach((f, i) => this.note(f, i * 0.06, 0.6, 'sine', 0.07));
        break;
      case 'porte':
        this.note(110, 0, 0.5, 'sawtooth', 0.04, 70);
        this.bruit(0, 0.3, 300, 0.12);
        break;
      case 'triomphe':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, i * 0.14, 1.6, 'triangle', 0.09));
        [262, 392].forEach((f) => this.note(f, 0.6, 2.4, 'sine', 0.1));
        break;
    }
  }

  private demarrerNappe(): void {
    const c = this.contexte();
    if (!c || !this.maitre) return;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.05, c.currentTime + 4);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 700;
    g.connect(this.maitre);
    f.connect(g);
    const oscs = [110, 164.8, 220.5, 277.2].map((fr, i) => {
      const o = c.createOscillator();
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = fr;
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 0.05 + i * 0.03;
      lg.gain.value = fr * 0.004;
      lfo.connect(lg).connect(o.frequency);
      o.connect(f);
      o.start();
      lfo.start();
      return [o, lfo];
    });
    // Tic-tac lointain de l'observatoire.
    const tic = window.setInterval(() => {
      if (this.son && this.musique) this.bruit(0, 0.02, 2000, 0.035);
    }, 1000);
    this.nappe = {
      arreter: () => {
        window.clearInterval(tic);
        g.gain.linearRampToValueAtTime(0, c.currentTime + 1);
        window.setTimeout(() => oscs.flat().forEach((o) => o.stop()), 1200);
      },
    };
  }

  regler(son: boolean, musique: boolean): void {
    this.son = son;
    this.musique = musique;
    if (!musique && this.nappe) {
      this.nappe.arreter();
      this.nappe = null;
    } else if (musique && !this.nappe && this.ctx) this.demarrerNappe();
  }
}
