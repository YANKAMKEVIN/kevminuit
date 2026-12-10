import { indiceCourant, progression } from '../core/indices';
import { guideActif, MAIN_GUIDE, OUVERTURE, ZONE_GUIDE } from './guide';
import { DEF_SALLES, DEF_ZONES, sallesAccessibles, zonesDeLaSalle, zoneVisible } from '../core/monde';
import { appliquer } from '../core/moteur';
import { CATALOGUE } from '../core/objets';
import { heureRecit } from '../core/score';
import type { Action, EnigmeId, EtatJeu, Evenement, ObjetId, SalleId, VueId, ZoneId } from '../core/types';
import { HAUTEUR_SCENE, LARGEUR_SCENE, type Rect } from './art/commun';
import { iconeObjet } from './art/objets';
import { ChronoRecit } from './chrono';
import { h, vider } from './dom';
import { creerCadran } from './habillage/cadran';
import { fondAlidade } from './habillage/fond-alidade';
import { rendreConstellation } from './habillage/constellation';
import { dessinerAtelier, ZONES_ATELIER } from './scenes/atelier';
import { dessinerCabinet, ZONES_CABINET } from './scenes/cabinet';
import { dessinerCoupole, ZONES_COUPOLE } from './scenes/coupole';
import { dessinerSerre, ZONES_SERRE } from './scenes/serre';
import { documentVue } from './vues/documents';
import { creerEnigme } from './vues/enigmes';
import type { Audio } from './audio';
import { delaiReflet, doitRelancer, ONDE_DUREE, ordreReflets, REFLET_ARRIVEE, REFLET_DUREE } from './reflets';
import { AMBIANCE, arcVol, decalageSurgir, dureeCartel, dureeSceau, dureeVol, enigmesResolues, grains, nouvelleSalle, PLONGEE, texteSceau, TRAINEE, viseeCamera, vibration, type Point } from './mise-en-scene';

const SCENES: Readonly<Record<SalleId, { dessiner: (e: EtatJeu) => string; zones: Partial<Record<ZoneId, Rect>> }>> = {
  cabinet: { dessiner: dessinerCabinet, zones: ZONES_CABINET },
  atelier: { dessiner: dessinerAtelier, zones: ZONES_ATELIER },
  serre: { dessiner: dessinerSerre, zones: ZONES_SERRE },
  coupole: { dessiner: dessinerCoupole, zones: ZONES_COUPOLE },
};

/** Toutes les zones de la soluce doivent avoir un rectangle dessiné (vérifié par les tests). */
export function rectZone(z: ZoneId): Rect | undefined {
  return SCENES[DEF_ZONES[z].salle].zones[z];
}

export interface HotesJeu {
  audio: Audio;
  reglages: () => { vibrations: boolean; zonesVisibles: boolean; animationsReduites: boolean };
  sauver: (e: EtatJeu) => void;
  fin: (e: EtatJeu) => void;
  menu: () => void;
}

/**
 * Écran de jeu : scène peinte + zones tactiles, narration, inventaire, gros plans et énigmes.
 * Il ne contient aucune règle : chaque geste devient une `Action` envoyée au moteur.
 */
export class EcranJeu {
  readonly el: HTMLElement;
  private etat: EtatJeu;
  private selection: ObjetId | null = null;
  private scene = h('div.scene');
  /** Ambiance vivante : rayon de lune qui respire et poussière dorée qui dérive (purement décoratif). */
  private ambiance = h('div.ambiance', { 'aria-hidden': 'true' });
  /** Compteurs pour les tests de bout en bout. */
  readonly miseEnScene = { sceaux: 0, cartels: 0, vols: 0, plongees: 0, travellings: 0, reflets: 0, objetsReflets: 0, ondes: 0 };
  /** Objets déjà touchés pendant cette session : le reflet de lune ne revient plus sur eux. */
  private touchees = new Set<ZoneId>();
  private dernierGeste = performance.now();
  private dernierReflet = 0;
  /** Un balayage attend qu'une fenêtre se ferme (ou la fin du guide). */
  private refletsDus = false;
  private minuteurReflets = 0;
  /** Point de l'écran que le joueur vient de toucher : la caméra s'y rapproche, les objets en partent. */
  private origine: Point | null = null;
  private calqueZones = h('div.zones');
  private narration = h('div.narration', { role: 'status', 'aria-live': 'polite' });
  private inventaire = h('div.inventaire', { role: 'toolbar', 'aria-label': 'Inventaire' });
  private detail = h('div.detail-objet');
  private cadran = creerCadran();
  private jauge = h('span.jauge-remplie');
  private titreSalle = h('div.titre-salle');
  private onglets = h('nav.onglets', { 'aria-label': 'Salles' });
  private modale: HTMLElement | null = null;
  private salleAffichee: SalleId | null = null;
  private minuteur = 0;
  private chrono = new ChronoRecit(performance.now());
  private finEnCours = false;
  private minuteurNarration = 0;
  private enVeille = false;
  /** Partie neuve : la main montre la lettre jusqu'au premier toucher. */
  private guide = false;

  constructor(etat: EtatJeu, private hotes: HotesJeu) {
    this.etat = etat;
    this.guide = guideActif(etat);
    const loupeZones = h('button.icone-bouton', { 'aria-label': 'Montrer les zones', title: 'Montrer les zones', 'data-test': 'montrer-zones', on: { click: () => this.flashZones() } }, '✦');
    const indice = h('button.icone-bouton.indice', { 'aria-label': 'Indice', title: 'Indice', 'data-test': 'indice', on: { click: () => this.demanderIndice() } }, '?');
    const menu = h('button.icone-bouton', { 'aria-label': 'Menu', 'data-test': 'menu', on: { click: () => hotes.menu() } }, '☰');
    this.el = h(
      'div.ecran.ecran-jeu',
      {},
      h('header.barre', {}, menu, h('div.centre-barre', {}, this.titreSalle), this.cadran.el, loupeZones, indice, h('div.jauge', { 'aria-hidden': 'true' }, this.jauge)),
      this.onglets,
      h('div.cadre-scene', {}, this.scene, this.ambiance, this.calqueZones, this.narration),
      h('footer.pied', {}, this.detail, this.inventaire),
    );
    this.rendre(true);
    // Le joueur a la main : dès qu'il touche la scène, le travelling et le tremblement s'arrêtent net.
    this.cadreScene?.addEventListener('pointerdown', () => this.cadreScene?.classList.remove('arrivee', 'claque'), { capture: true, passive: true });
    this.el.addEventListener('pointerdown', () => (this.dernierGeste = performance.now()), { capture: true, passive: true });
    // Toucher un endroit vide de la scène : une onde de laiton répond, aucun toucher n'est perdu.
    this.calqueZones.addEventListener('pointerdown', (ev) => {
      if (ev.target === this.calqueZones) this.onde(ev.offsetX, ev.offsetY);
    });
    if (this.guide) {
      this.dire([{ texte: OUVERTURE, ton: 'neutre' }], true);
      this.cartel(etat.salle);
      this.claquement();
    }
    this.minuteur = window.setInterval(() => this.tic(), 1000);
    document.addEventListener('visibilitychange', this.surVisibilite);
  }

  private surVisibilite = () => {
    this.corrigerTemps(this.chrono.coupure(performance.now()));
    if (document.hidden) this.hotes.sauver(this.etat);
  };

  /** Retire du temps de jeu ce qui a été compté alors que l'appli était déjà derrière. */
  private corrigerTemps(retrait: number): void {
    if (retrait <= 0) return;
    this.etat = appliquer(this.etat, { type: 'temps', ms: -retrait }).etat;
    this.majBarre();
  }

  detruire(): void {
    window.clearInterval(this.minuteur);
    window.clearTimeout(this.minuteurNarration);
    window.clearTimeout(this.minuteurReflets);
    document.removeEventListener('visibilitychange', this.surVisibilite);
    this.hotes.sauver(this.etat);
  }

  /**
   * Appli passée derrière (bouton accueil, appel) : l'horloge du récit s'arrête et la partie est
   * sauvegardée ; au retour, le temps passé ailleurs ne compte pas. La WebView Android ne
   * signale pas toujours ce passage par `visibilitychange`, et le signal peut arriver après
   * coup : `depuis` (heure murale, Date.now()) dit quand l'appli est réellement passée derrière.
   */
  veille(active: boolean, depuis?: number): void {
    const maintenant = performance.now();
    const ecoule = active && depuis !== undefined && Number.isFinite(depuis) ? Math.max(0, Date.now() - depuis) : 0;
    this.corrigerTemps(this.chrono.coupure(maintenant, maintenant - ecoule));
    this.enVeille = active;
    if (active) this.hotes.sauver(this.etat);
  }

  /** Un panneau (pause, énigme, document, indice) est ouvert par-dessus la scène. */
  get modaleOuverte(): boolean {
    return this.modale !== null;
  }

  /** La partie est gagnée et l'écran de fin va s'afficher. */
  get termine(): boolean {
    return this.finEnCours;
  }

  get etatCourant(): EtatJeu {
    return this.etat;
  }

  private tic(): void {
    if (!this.guide && !this.modale && !this.etat.fini && !document.hidden && !this.enVeille && doitRelancer(performance.now(), this.dernierGeste, this.dernierReflet)) this.reflets();
    const ecart = this.chrono.tic(performance.now(), !document.hidden && !this.enVeille && !this.etat.fini);
    if (ecart <= 0) return;
    this.etat = appliquer(this.etat, { type: 'temps', ms: ecart }).etat;
    this.majBarre();
    if (Math.floor(this.etat.stats.tempsJeu / 1000) % 5 === 0) this.hotes.sauver(this.etat);
  }

  /** Envoie une action au moteur et joue ses conséquences. */
  agir(a: Action): Evenement[] {
    const avant = this.etat;
    const r = appliquer(this.etat, a);
    this.etat = r.etat;
    this.jouerEvenements(r.evenements);
    this.hotes.sauver(this.etat);
    // Grands moments : une énigme scellée, une salle qui s'ouvre pour la première fois.
    if (!this.finEnCours) {
      const resolues = enigmesResolues(this.etat);
      if (resolues > enigmesResolues(avant)) this.sceau(resolues);
      const salle = nouvelleSalle(avant.visitees, this.etat.visitees);
      if (salle) this.cartel(salle);
    }
    return r.evenements;
  }

  private vibrer(kind: Parameters<typeof vibration>[0]): void {
    if (!this.hotes.reglages().vibrations) return;
    try {
      navigator.vibrate?.(vibration(kind));
    } catch {
      /* navigateur sans vibration */
    }
  }

  /** Grand sceau de laiton au centre de la scène : il frappe, irradie, puis s'efface sans bloquer la main. */
  private sceau(resolues: number): void {
    const t = texteSceau(resolues);
    const el = h(
      'div.sceau',
      { 'aria-hidden': 'true', 'data-test': 'sceau' },
      h('div.sceau-rayons'),
      h('div.sceau-disque', {}, h('span.sceau-etoile', {}, '✦'), h('strong', {}, t.titre), h('small', {}, t.sous)),
    );
    this.el.querySelector('.cadre-scene')?.append(el);
    this.miseEnScene.sceaux++;
    this.vibrer('sceau');
    window.setTimeout(() => el.remove(), dureeSceau(this.hotes.reglages().animationsReduites));
  }

  /** Cartel d'arrivée dans une salle : nom, sous-titre et heure du récit, sur un bandeau qui se dissipe. */
  private cartel(salle: SalleId): void {
    const def = DEF_SALLES[salle];
    const el = h(
      'div.cartel',
      { 'aria-hidden': 'true', 'data-test': 'cartel' },
      h('small.cartel-heure', {}, heureRecit(this.etat.stats.tempsJeu).texte),
      h('strong', {}, def.nom),
      h('span.cartel-filet'),
      h('em', {}, def.sousTitre),
    );
    this.el.querySelector('.cadre-scene')?.append(el);
    this.miseEnScene.cartels++;
    this.travelling();
    if (salle !== 'cabinet') this.vibrer('salle');
    window.setTimeout(() => el.remove(), dureeCartel(this.hotes.reglages().animationsReduites));
  }

  /** Mouvement réduit (réglage du joueur ou parcours automatisé) : pas de caméra ni de vol. */
  private get sobre(): boolean {
    return this.hotes.reglages().animationsReduites || document.documentElement.classList.contains('sobre');
  }

  private get cadreScene(): HTMLElement | null {
    return this.el.querySelector('.cadre-scene');
  }

  /** À l'arrivée dans une salle, la caméra recule lentement depuis le cœur de la pièce (plan d'ensemble). */
  private travelling(): void {
    this.miseEnScene.travellings++;
    const cadre = this.cadreScene;
    if (!cadre || this.sobre) return;
    cadre.classList.remove('arrivee');
    void cadre.offsetWidth;
    cadre.classList.add('arrivee');
    window.setTimeout(() => cadre.classList.remove('arrivee'), 1400);
  }

  /** Partie neuve : la porte claque derrière le joueur, la pièce tremble. */
  private claquement(): void {
    const cadre = this.cadreScene;
    if (!cadre || this.sobre) return;
    window.setTimeout(() => {
      cadre.classList.add('claque');
      this.hotes.audio.jouer('porte');
      this.vibrer('echec');
      window.setTimeout(() => cadre.classList.remove('claque'), 600);
    }, 350);
  }

  /** La caméra se rapproche du point touché (scène et poussière ensemble), le temps qu'une fenêtre est ouverte. */
  private plonger(p: Point): void {
    this.miseEnScene.plongees++;
    const cadre = this.cadreScene;
    if (!cadre || this.sobre) return;
    cadre.classList.remove('arrivee');
    for (const el of [this.scene, this.ambiance]) {
      const v = viseeCamera(p, el.getBoundingClientRect());
      el.style.transformOrigin = `${v.x}px ${v.y}px`;
    }
    cadre.style.setProperty('--plongee', String(PLONGEE));
    cadre.classList.add('plonge');
  }

  private remonter(): void {
    this.cadreScene?.classList.remove('plonge');
  }

  /** Reconstruit la poussière et le rayon de lune de la salle affichée. */
  private rendreAmbiance(salle: SalleId): void {
    const a = AMBIANCE[salle];
    this.ambiance.style.setProperty('--teinte', a.teinte);
    this.ambiance.style.setProperty('--rayon', a.rayon);
    this.ambiance.innerHTML =
      '<div class="rayon-lune"></div>' +
      grains(salle)
        .map((g) => `<i style="left:${g.x}%;top:${g.y}%;width:${g.t}px;height:${g.t}px;animation-duration:${g.d}s;animation-delay:${g.delai}s;--dx:${g.dx}px"></i>`)
        .join('');
  }

  private jouerEvenements(evs: Evenement[]): void {
    const messages: { texte: string; ton: string }[] = [];
    let changeSalle = false;
    const gains: ObjetId[] = [];
    let ouvrirEnigme: EnigmeId | null = null;
    let ouvrirVue: VueId | null = null;
    for (const ev of evs) {
      switch (ev.type) {
        case 'message':
          messages.push({ texte: ev.texte, ton: ev.ton ?? 'neutre' });
          break;
        case 'son':
          this.hotes.audio.jouer(ev.son);
          break;
        case 'gain':
          gains.push(ev.objet);
          break;
        case 'salle':
          changeSalle = true;
          break;
        case 'enigme':
          ouvrirEnigme = ev.enigme;
          break;
        case 'vue':
          ouvrirVue = ev.vue;
          break;
        case 'perte':
          if (this.selection === ev.objet) this.selection = null;
          break;
        case 'fin':
          this.finEnCours = true;
          break;
      }
    }
    if (messages.some((m) => m.ton === 'echec')) this.vibrer('echec');
    else if (gains.length) this.vibrer('gain');
    if (messages.some((m) => m.ton === 'succes') || gains.length) this.selection = null;
    const origine = this.origine;
    this.origine = null;
    this.rendre(changeSalle);
    gains.forEach((o, i) => this.animerGain(o, origine, i));
    if (messages.length) this.dire(messages);
    if (this.finEnCours) {
      this.fermerModale();
      this.el.classList.add('final');
      window.setTimeout(() => this.hotes.fin(this.etat), this.hotes.reglages().animationsReduites ? 300 : 3200);
      return;
    }
    if ((ouvrirEnigme || ouvrirVue) && origine && !this.modale) this.plonger(origine);
    if (ouvrirEnigme) this.ouvrirEnigme(ouvrirEnigme, origine);
    else if (ouvrirVue) this.ouvrirVue(ouvrirVue, origine);
  }

  private dire(messages: { texte: string; ton: string }[], tenir = false): void {
    vider(this.narration);
    const dernier = messages.at(-1)!;
    this.narration.className = `narration visible ton-${dernier.ton}${tenir ? ' ouverture' : ''}`;
    for (const m of messages) this.narration.append(h('p', {}, m.texte));
    this.narration.dataset.test = 'narration';
    // Le texte s'efface seul (temps de lecture proportionnel), et laisse passer les touchers vers la scène.
    window.clearTimeout(this.minuteurNarration);
    if (tenir) return;
    const mots = messages.reduce((n, m) => n + m.texte.split(' ').length, 0);
    this.minuteurNarration = window.setTimeout(() => this.narration.classList.remove('visible'), 2500 + mots * 260);
  }

  private rendre(changeSalle = false): void {
    const e = this.etat;
    const def = SCENES[e.salle];
    if (changeSalle || this.salleAffichee !== e.salle) {
      this.scene.classList.remove('fondu');
      void this.scene.offsetWidth;
      this.scene.classList.add('fondu');
      this.salleAffichee = e.salle;
      this.rendreAmbiance(e.salle);
      if (!this.guide) this.programmerReflets(REFLET_ARRIVEE);
    }
    this.scene.innerHTML = def.dessiner(e);
    this.scene.dataset.salle = e.salle;
    (this.scene.parentElement as HTMLElement | null)?.setAttribute('data-salle', e.salle);
    // Zones tactiles.
    vider(this.calqueZones);
    this.calqueZones.classList.toggle('reperes', this.hotes.reglages().zonesVisibles);
    for (const z of zonesDeLaSalle(e.salle)) {
      const r = def.zones[z];
      if (!r || !zoneVisible(e, z)) continue;
      const b = h('button.zone', {
        'data-zone': z,
        'aria-label': DEF_ZONES[z].nom,
        title: DEF_ZONES[z].nom,
        style: `left:${(r.x / LARGEUR_SCENE) * 100}%;top:${(r.y / HAUTEUR_SCENE) * 100}%;width:${(r.l / LARGEUR_SCENE) * 100}%;height:${(r.h / HAUTEUR_SCENE) * 100}%`,
        on: { click: () => this.toucherZone(z) },
      });
      this.calqueZones.append(b);
      if (this.guide && z === ZONE_GUIDE) {
        b.classList.add('guide');
        this.calqueZones.append(h('div.main-guide', { html: MAIN_GUIDE, style: `left:${((r.x + r.l / 2) / LARGEUR_SCENE) * 100}%;top:${((r.y + r.h / 2) / HAUTEUR_SCENE) * 100}%` }));
      }
    }
    this.calqueZones.classList.toggle('guidee', this.guide);
    // En-tête.
    this.titreSalle.innerHTML = `<strong>${DEF_SALLES[e.salle].nom}</strong><small>${DEF_SALLES[e.salle].sousTitre}</small>`;
    rendreConstellation(this.onglets, sallesAccessibles(e), e.salle, (salle) => this.agir({ type: 'aller', salle }));
    this.majBarre();
    this.rendreInventaire();
  }

  private majBarre(): void {
    const t = heureRecit(this.etat.stats.tempsJeu);
    this.cadran.maj(t);
    this.cadran.el.classList.toggle('tard', t.h === 23 && t.m >= 50);
    this.cadran.el.classList.toggle('passe', t.h === 0 || t.h < 23);
    this.jauge.style.width = `${Math.round(progression(this.etat) * 100)}%`;
  }

  private rendreInventaire(): void {
    vider(this.inventaire);
    const inv = this.etat.inventaire;
    if (!inv.length) this.inventaire.append(h('p.vide', {}, 'Tes poches sont vides. Touche ce qui t’entoure.'));
    for (const o of inv) {
      const b = h('button.objet' + (this.selection === o ? '.choisi' : ''), {
        'data-objet': o,
        'aria-pressed': this.selection === o ? 'true' : 'false',
        'aria-label': CATALOGUE[o].nom,
        html: iconeObjet(o),
        on: { click: () => this.toucherObjet(o) },
      });
      this.inventaire.append(b);
    }
    vider(this.detail);
    if (this.selection) {
      const o = this.selection;
      this.detail.append(
        h('span.nom', {}, CATALOGUE[o].nom),
        h('span.aide', {}, 'Touche un endroit pour l’utiliser, ou un autre objet pour les combiner.'),
        h('button.mini', { 'data-test': 'examiner', on: { click: () => this.examiner(o) } }, 'Examiner'),
      );
      this.detail.classList.add('visible');
    } else this.detail.classList.remove('visible');
  }

  private toucherZone(z: ZoneId): void {
    this.hotes.audio.reveiller();
    this.touchees.add(z);
    if (this.guide) {
      this.guide = false;
      this.narration.classList.remove('visible');
      this.rendre();
      this.refletsDus = true;
    }
    const r = this.calqueZones.querySelector(`[data-zone="${z}"]`)?.getBoundingClientRect();
    this.origine = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
    const objet = this.selection ?? undefined;
    this.agir(objet ? { type: 'interagir', zone: z, objet } : { type: 'interagir', zone: z });
  }

  private toucherObjet(o: ObjetId): void {
    this.hotes.audio.reveiller();
    if (this.selection === o) this.selection = null;
    else if (this.selection) {
      const a = this.selection;
      this.selection = null;
      const r = this.inventaire.querySelector(`[data-objet="${o}"]`)?.getBoundingClientRect();
      this.origine = r ? { x: r.left + r.width / 2, y: r.top - 40 } : null;
      this.agir({ type: 'combiner', a, b: o });
      return;
    } else {
      this.selection = o;
      this.hotes.audio.jouer('clic');
    }
    this.rendreInventaire();
  }

  private examiner(o: ObjetId): void {
    const d = CATALOGUE[o];
    if (d.vue) return this.ouvrirVue(d.vue);
    this.ouvrirModale(d.nom, h('div.examen', {}, h('div.grande-icone', { html: iconeObjet(o) }), h('p', {}, d.description)));
  }

  /**
   * L'objet gagné décolle de l'endroit touché, file en arc au-dessus de la scène avec une traînée
   * d'étincelles, et se pose dans sa poche, qui s'allume d'un anneau de laiton.
   */
  private animerGain(o: ObjetId, origine: Point | null, rang = 0): void {
    this.miseEnScene.vols++;
    const slot = this.inventaire.querySelector<HTMLElement>(`[data-objet="${o}"]`);
    const cible = slot?.getBoundingClientRect();
    const duree = dureeVol(this.sobre);
    const poser = () => {
      slot?.classList.remove('attend');
      slot?.classList.add('nouveau');
      slot?.append(h('span.anneau-gain', { 'aria-hidden': 'true' }));
      window.setTimeout(() => slot?.querySelector('.anneau-gain')?.remove(), 900);
    };
    if (!duree || !cible || typeof Element.prototype.animate !== 'function') return poser();
    const cadre = this.cadreScene?.getBoundingClientRect();
    const depart = origine ?? (cadre ? { x: cadre.left + cadre.width / 2, y: cadre.top + cadre.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 });
    const arrivee = { x: cible.left + cible.width / 2, y: cible.top + cible.height / 2 };
    const chemin = arcVol(depart, arrivee);
    const delai = rang * 160;
    slot?.classList.add('attend');
    const vol = h('div.vol-objet', { html: iconeObjet(o), 'aria-hidden': 'true' });
    this.el.append(vol);
    vol.animate(
      chemin.map((p, i) => {
        const l = i / (chemin.length - 1);
        const echelle = l < 0.2 ? 0.6 + l * 4 : 1.4 - (l - 0.2) * 1.05;
        return { transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${echelle.toFixed(3)}) rotate(${Math.round(Math.sin(l * Math.PI) * -14)}deg)`, opacity: l < 0.08 ? 0 : 1 };
      }),
      { duration: duree, delay: delai, easing: 'linear', fill: 'both' },
    ).onfinish = () => {
      vol.remove();
      poser();
    };
    for (let k = 1; k <= TRAINEE; k++) {
      const etincelle = h('i.etincelle-vol', { 'aria-hidden': 'true' });
      this.el.append(etincelle);
      etincelle.animate(
        chemin.map((p, i) => ({ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${(1 - k * 0.17).toFixed(2)})`, opacity: i === 0 ? 0 : 0.95 - k * 0.15 })),
        { duration: duree, delay: delai + k * 55, easing: 'linear', fill: 'both' },
      ).onfinish = () => etincelle.remove();
    }
  }

  private flashZones(): void {
    this.calqueZones.classList.remove('flash');
    void this.calqueZones.offsetWidth;
    this.calqueZones.classList.add('flash');
  }

  private demanderIndice(): void {
    const ind = indiceCourant(this.etat);
    const corps = h(
      'div.indice-boite',
      {},
      h('p', {}, 'Un indice ajoute du temps à ton bilan et peut coûter une étoile. Les indices deviennent de plus en plus précis.'),
      h(
        'button.bouton.principal',
        {
          'data-test': 'confirmer-indice',
          on: {
            click: () => {
              this.fermerModale();
              this.agir({ type: 'indice' });
            },
          },
        },
        fondAlidade(),
        ind.dernier && ind.niveau > 0 ? 'Revoir la solution' : 'Révéler un indice',
      ),
    );
    this.ouvrirModale('Besoin d’aide ?', corps);
  }

  private ouvrirVue(v: VueId, origine: Point | null = null): void {
    const d = documentVue(v, this.etat);
    this.ouvrirModale(d.titre, h('div.document', { html: d.html }), '', origine);
  }

  private ouvrirEnigme(id: EnigmeId, origine: Point | null = null): void {
    const vue = creerEnigme(id, this.etat, {
      clic: () => this.hotes.audio.jouer('clic'),
      soumettre: (rep) => {
        const evs = this.agir({ type: 'resoudre', reponse: rep });
        const ok = evs.some((e) => e.type === 'message' && e.ton === 'succes');
        if (ok && !this.finEnCours) this.fermerModale();
        return ok;
      },
    });
    this.ouvrirModale(vue.titre, h('div.enigme', {}, h('p.consigne', {}, vue.consigne), vue.el), `modale-${id}`, origine);
  }

  ouvrirModale(titre: string, contenu: HTMLElement, classe = '', origine: Point | null = null): void {
    const plonge = this.cadreScene?.classList.contains('plonge') ?? false;
    this.fermerModale();
    const fermer = h('button.fermer', { 'aria-label': 'Fermer', 'data-test': 'fermer', on: { click: () => this.fermerModale() } }, '×');
    const panneau = h('div.panneau', { role: 'dialog', 'aria-modal': 'true', 'aria-label': titre }, h('div.entete-panneau', {}, h('h2', {}, titre), fermer), contenu);
    this.modale = h('div.modale' + (classe ? `.${classe}` : ''), { 'data-test': 'modale', on: { click: (e) => e.target === this.modale && this.fermerModale() } }, panneau);
    this.el.append(this.modale);
    if (origine && !this.sobre) {
      // Le panneau surgit de l'objet touché pendant que la caméra s'en rapproche.
      if (plonge) this.cadreScene?.classList.add('plonge');
      const d = decalageSurgir(origine, this.modale.getBoundingClientRect());
      this.modale.classList.add('plongee');
      panneau.style.setProperty('--dx', `${d.x}px`);
      panneau.style.setProperty('--dy', `${d.y}px`);
    }
    fermer.focus({ preventScroll: true });
  }

  fermerModale(): void {
    this.remonter();
    this.modale?.remove();
    this.modale = null;
    if (this.refletsDus) this.programmerReflets(380);
  }

  private programmerReflets(ms: number): void {
    this.refletsDus = true;
    window.clearTimeout(this.minuteurReflets);
    this.minuteurReflets = window.setTimeout(() => {
      if (!this.modale && !this.guide && !this.etat.fini && !document.hidden && !this.enVeille) this.reflets();
    }, ms);
  }

  /** Un reflet de lune balaie un à un les objets que le joueur n'a pas encore touchés. */
  private reflets(): void {
    this.refletsDus = false;
    this.dernierReflet = performance.now();
    if (this.sobre) return;
    const zones = SCENES[this.etat.salle].zones;
    const presentes = [...this.calqueZones.querySelectorAll<HTMLElement>('.zone')]
      .map((b) => ({ id: b.dataset.zone as ZoneId, b }))
      .filter((z) => zones[z.id]);
    const ordre = ordreReflets(presentes.map((z) => ({ id: z.id, r: zones[z.id]! })), this.touchees);
    if (!ordre.length) return;
    this.miseEnScene.reflets++;
    ordre.forEach((id, i) => {
      const b = presentes.find((z) => z.id === id)!.b;
      const delai = delaiReflet(i, ordre.length);
      const reflet = h('span.reflet', { 'aria-hidden': 'true', style: `animation-delay:${delai}ms` }, h('span.reflet-eclat'));
      b.append(reflet);
      this.miseEnScene.objetsReflets++;
      window.setTimeout(() => reflet.remove(), delai + REFLET_DUREE + 50);
    });
  }

  /** Onde de laiton à l'endroit vide touché. */
  private onde(x: number, y: number): void {
    this.miseEnScene.ondes++;
    const el = h('span.onde', { 'aria-hidden': 'true', style: `left:${x}px;top:${y}px` });
    this.calqueZones.append(el);
    window.setTimeout(() => el.remove(), ONDE_DUREE);
  }
}
