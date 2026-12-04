import { etatInitial } from '../core/moteur';
import { bilan } from '../core/score';
import {
  charger,
  effacer,
  enregistrer,
  sauvegardeNeuve,
  StockageMemoire,
  type Origine,
  type Reglages,
  type Sauvegarde,
  type Stockage,
} from '../core/sauvegarde';
import type { EtatJeu } from '../core/types';
import { defsCommuns } from './art/commun';
import { Audio } from './audio';
import { h, vider } from './dom';
import { ecranFin } from './ecrans/fin';
import { panneauReglages } from './ecrans/reglages';
import { ecranTitre } from './ecrans/titre';
import { menuAstrolabe } from './habillage/menu-astrolabe';
import { EcranJeu } from './jeu';

function stockageNavigateur(): Stockage {
  try {
    const t = '__kevminuit_test';
    localStorage.setItem(t, '1');
    localStorage.removeItem(t);
    return localStorage;
  } catch {
    return new StockageMemoire();
  }
}

export type Ecran = 'titre' | 'jeu' | 'fin';

/** Chef d'orchestre : sauvegarde, réglages, audio et enchaînement des écrans. */
export class App {
  readonly audio = new Audio();
  readonly stockage = stockageNavigateur();
  sauvegarde: Sauvegarde;
  origine: Origine;
  readonly modeRobot = new URLSearchParams(location.search).has('robot');
  jeu: EcranJeu | null = null;
  /** Écran affiché (bouton retour de l'appli Android, parcours automatisés). */
  ecran: Ecran = 'titre';
  private avertissement: string | null = null;

  constructor(private racine: HTMLElement) {
    const c = charger(this.stockage);
    this.sauvegarde = c.sauvegarde;
    this.origine = c.origine;
    if (c.reparee) this.avertissement = c.origine === 'secours' ? 'Ta sauvegarde était abîmée : la copie de secours a été restaurée.' : 'Ta sauvegarde était illisible : une nouvelle partie commence.';
    if (c.origine === 'future') this.avertissement = 'Cette sauvegarde vient d’une version plus récente du jeu : elle ne sera pas modifiée.';
    // Dégradés partagés par toutes les icônes (inventaire, écrans) même hors des scènes.
    document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defsCommuns()}</defs></svg>`);
    this.appliquerReglages();
    if (this.modeRobot) document.documentElement.classList.add('robot');
  }

  get reglages(): Reglages {
    return this.sauvegarde.reglages;
  }

  sauver(): void {
    enregistrer(this.stockage, this.sauvegarde, this.origine);
  }

  majReglages(r: Partial<Reglages>): void {
    this.sauvegarde.reglages = { ...this.sauvegarde.reglages, ...r };
    this.appliquerReglages();
    this.sauver();
  }

  private appliquerReglages(): void {
    this.audio.regler(this.reglages.son, this.reglages.musique);
    document.documentElement.classList.toggle('sobre', this.reglages.animationsReduites || this.modeRobot);
  }

  private afficher(el: HTMLElement, ecran: Ecran): void {
    this.ecran = ecran;
    this.jeu?.detruire();
    this.jeu = null;
    vider(this.racine);
    this.racine.append(el);
    if (this.avertissement) {
      toast(this.avertissement);
      this.avertissement = null;
    }
  }

  titre(): void {
    this.afficher(
      ecranTitre({
        partieEnCours: this.sauvegarde.partie && !this.sauvegarde.partie.fini ? this.sauvegarde.partie : null,
        records: this.sauvegarde.records,
        continuer: () => this.lancer(this.sauvegarde.partie!),
        nouvelle: () => this.nouvellePartie(),
        reglages: () => this.ouvrirReglages(),
        audio: this.audio,
      }),
      'titre',
    );
  }

  /** Deux écrans au plus avant de jouer : le titre, puis le cabinet (le récit s'y raconte). */
  nouvellePartie(): void {
    this.sauvegarde.partie = etatInitial();
    this.sauvegarde.introVue = true;
    this.sauver();
    this.lancer(this.sauvegarde.partie);
  }

  lancer(partie: EtatJeu): void {
    this.afficher(h('div'), 'jeu');
    this.jeu = new EcranJeu(partie, {
      audio: this.audio,
      reglages: () => this.reglages,
      sauver: (e) => {
        this.sauvegarde.partie = e;
        this.sauver();
      },
      fin: (e) => this.terminer(e),
      menu: () => this.menu(),
    });
    vider(this.racine);
    this.racine.append(this.jeu.el);
  }

  private terminer(e: EtatJeu): void {
    const b = bilan(e);
    const r = this.sauvegarde.records;
    r.parties++;
    r.meilleurTemps = r.meilleurTemps === null ? e.stats.tempsJeu : Math.min(r.meilleurTemps, e.stats.tempsJeu);
    r.meilleuresEtoiles = Math.max(r.meilleuresEtoiles, b.etoiles);
    if (!r.rangs.includes(b.rang)) r.rangs.push(b.rang);
    r.cometeVue ||= b.comete;
    this.sauvegarde.partie = e;
    this.sauver();
    this.afficher(ecranFin(b, { rejouer: () => this.nouvellePartie(), titre: () => this.titre() }), 'fin');
  }

  menu(): void {
    if (!this.jeu) return;
    const jeu = this.jeu;
    const corps = h(
      'div.menu-jeu',
      {},
      menuAstrolabe({
        nom: 'Pause',
        principale: { libelle: 'Reprendre', detail: 'la visée', test: 'reprendre', action: () => jeu.fermerModale() },
        secondaires: [
          { libelle: 'Réglages', action: () => this.ouvrirReglages() },
          { libelle: 'Retour au titre', test: 'retour-titre', action: () => this.titre() },
        ],
      }),
      h('p.petit', {}, 'La partie est sauvegardée automatiquement.'),
    );
    jeu.ouvrirModale('Pause', corps);
  }

  ouvrirReglages(): void {
    const panneau = panneauReglages(this.reglages, {
      changer: (r) => {
        this.majReglages(r);
        if (this.jeu) this.jeu.agir({ type: 'temps', ms: 0 });
      },
      effacer: () => {
        effacer(this.stockage);
        this.sauvegarde = sauvegardeNeuve();
        this.origine = 'neuve';
        this.titre();
        toast('Sauvegarde effacée.');
      },
    });
    if (this.jeu) this.jeu.ouvrirModale('Réglages', panneau);
    else {
      const fond = h('div.modale', {}, h('div.panneau', { role: 'dialog' }, h('div.entete-panneau', {}, h('h2', {}, 'Réglages'), h('button.fermer', { 'aria-label': 'Fermer', on: { click: () => fond.remove() } }, '×')), panneau));
      fond.addEventListener('click', (e) => e.target === fond && fond.remove());
      document.body.append(fond);
    }
  }
}

export function toast(texte: string): void {
  const t = h('div.toast', { role: 'status' }, texte);
  document.body.append(t);
  window.setTimeout(() => t.classList.add('part'), 3200);
  window.setTimeout(() => t.remove(), 3800);
}
