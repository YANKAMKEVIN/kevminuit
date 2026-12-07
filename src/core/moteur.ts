import { CODE_COFFRET, CODE_TIROIR, normaliserCode } from './enigmes/codes';
import { diagnostiquer } from './enigmes/engrenages';
import { tracer } from './enigmes/miroirs';
import { planetaireAligne } from './enigmes/planetaire';
import { trappeCorrecte } from './enigmes/trappe';
import { indiceCourant } from './indices';
import { DEF_SALLES, DEF_ZONES, sallesAccessibles, zoneVisible } from './monde';
import { CATALOGUE, trouverRecette } from './objets';
import type { Action, Drapeau, EnigmeId, EtatJeu, Evenement, ObjetId, ReponseEnigme, SalleId, ZoneId } from './types';

/**
 * Moteur du jeu : une fonction pure `appliquer(état, action) → { état, événements }`.
 * Aucune dépendance au DOM : l'interface lit les événements pour jouer sons, animations et messages.
 */

export function etatInitial(): EtatJeu {
  return {
    salle: 'cabinet',
    inventaire: [],
    drapeaux: [],
    visitees: ['cabinet'],
    indicesVus: [],
    stats: { tempsJeu: 0, indices: 0, essaisRates: 0, actions: 0 },
    fini: false,
  };
}

export interface Resultat {
  etat: EtatJeu;
  evenements: Evenement[];
}

/** Petit contexte mutable, sur une copie de l'état : simplifie l'écriture des règles. */
class Ctx {
  readonly ev: Evenement[] = [];
  constructor(readonly e: EtatJeu) {}
  a(d: Drapeau): boolean {
    return this.e.drapeaux.includes(d);
  }
  poser(d: Drapeau): void {
    if (!this.a(d)) this.e.drapeaux.push(d);
  }
  possede(o: ObjetId): boolean {
    return this.e.inventaire.includes(o);
  }
  gagner(o: ObjetId): void {
    if (!this.possede(o)) {
      this.e.inventaire.push(o);
      this.ev.push({ type: 'gain', objet: o });
    }
  }
  perdre(o: ObjetId): void {
    const i = this.e.inventaire.indexOf(o);
    if (i >= 0) {
      this.e.inventaire.splice(i, 1);
      this.ev.push({ type: 'perte', objet: o });
    }
  }
  dire(texte: string, ton: 'neutre' | 'succes' | 'echec' = 'neutre'): void {
    this.ev.push({ type: 'message', texte, ton });
  }
  son(s: Extract<Evenement, { type: 'son' }>['son']): void {
    this.ev.push({ type: 'son', son: s });
  }
  enigme(id: EnigmeId): void {
    this.ev.push({ type: 'enigme', enigme: id });
  }
  vue(v: Extract<Evenement, { type: 'vue' }>['vue']): void {
    this.ev.push({ type: 'vue', vue: v });
  }
  aller(s: SalleId): void {
    this.e.salle = s;
    this.ev.push({ type: 'salle', salle: s });
    this.son('porte');
    if (!this.e.visitees.includes(s)) {
      this.e.visitees.push(s);
      this.dire(DEF_SALLES[s].arrivee);
    }
  }
}

function copier(e: EtatJeu): EtatJeu {
  return { ...e, inventaire: [...e.inventaire], drapeaux: [...e.drapeaux], visitees: [...e.visitees], indicesVus: [...e.indicesVus], stats: { ...e.stats } };
}

const REFUS = [
  'Cela ne donne rien.',
  'Ça ne semble pas fonctionner ainsi.',
  'Ce n’est pas la bonne idée… pour l’instant.',
];

function refus(c: Ctx, objet: ObjetId): void {
  c.dire(`${CATALOGUE[objet].nom} : ${REFUS[c.e.stats.actions % REFUS.length]}`, 'echec');
  c.son('echec');
}

type Regle = (c: Ctx, objet: ObjetId | undefined) => void;

/** Règles d'interaction, zone par zone. `objet` est l'objet de l'inventaire utilisé (s'il y en a un). */
const REGLES: Readonly<Record<ZoneId, Regle>> = {
  // ─────────────── Cabinet ───────────────
  lettre: (c, o) => {
    if (o) return refus(c, o);
    c.poser('lettre_lue');
    c.vue('lettre');
  },
  tiroir: (c, o) => {
    if (o) return refus(c, o);
    if (c.a('tiroir_ouvert')) return c.dire('Le tiroir est ouvert. Il ne contient plus que de la poussière et une odeur de cire.');
    c.enigme('tiroir');
  },
  pendule: (c, o) => {
    if (o === 'cle_remontage') {
      c.perdre('cle_remontage');
      c.poser('pendule_ouverte');
      c.son('tic');
      c.dire('Tu remontes la pendule. Tic… tac… Le balancier repart, et la porte vitrée du coffre s’entrouvre : un petit rouage était caché au fond.', 'succes');
      c.gagner('petit_rouage');
      return;
    }
    if (o) return refus(c, o);
    c.poser('pendule_vue');
    if (c.a('pendule_ouverte')) return c.dire('La pendule bat de nouveau la mesure. Tic, tac. Le temps presse.');
    c.vue('pendule');
  },
  bougie: (c, o) => {
    if (o) return refus(c, o);
    c.poser('bougie_prise');
    c.son('ramasser');
    c.gagner('bougie');
    c.dire('Tu prends la bougie posée sur le manteau de la cheminée.');
  },
  cheminee: (c, o) => {
    if (o === 'bougie_allumee') {
      c.poser('suie_revelee');
      c.son('lumiere');
      c.vue('suie');
      return;
    }
    if (o === 'bougie') return c.dire('Une bougie éteinte n’éclairera rien. Il faudrait l’allumer.', 'echec');
    if (o) return refus(c, o);
    if (c.a('suie_revelee')) return c.vue('suie');
    c.dire('Le fond de la cheminée est noir de suie. On devine des traits gravés, mais il fait bien trop sombre pour les lire.');
  },
  tableau: (c, o) => {
    if (o === 'loupe') {
      c.poser('annee_lue');
      c.poser('tableau_vu');
      c.vue('tableau');
      return;
    }
    if (o) return refus(c, o);
    c.poser('tableau_vu');
    c.vue('tableau');
  },
  coffret: (c, o) => {
    if (o) return refus(c, o);
    if (c.a('coffret_ouvert')) return c.dire('Le coffret est vide. Sur le velours, la forme d’une clé reste imprimée.');
    c.enigme('coffret');
  },
  globe: (c, o) => {
    if (o === 'tournevis') {
      if (c.a('globe_ouvert')) return c.dire('Le globe est déjà ouvert.');
      c.poser('globe_ouvert');
      c.son('mecanisme');
      c.dire('Quatre petites vis, et la calotte du pôle Nord se soulève. Dans un nid de coton : une lentille parfaitement polie.', 'succes');
      c.gagner('lentille');
      return;
    }
    if (o) return refus(c, o);
    c.poser('globe_vu');
    if (c.a('globe_ouvert')) return c.dire('Le globe céleste, ouvert au pôle Nord. Il est vide à présent.');
    c.dire('Un globe céleste piqué d’étoiles dorées. La calotte du pôle Nord est fixée par quatre vis minuscules.');
  },
  porte_atelier: (c, o) => {
    if (c.a('porte_atelier_ouverte')) {
      if (o) return refus(c, o);
      return c.aller('atelier');
    }
    if (o === 'cle_atelier') {
      c.perdre('cle_atelier');
      c.poser('porte_atelier_ouverte');
      c.son('deverrouiller');
      c.dire('La clé tourne avec un claquement sec. La porte de l’atelier s’ouvre.', 'succes');
      c.aller('atelier');
      return;
    }
    if (o) return refus(c, o);
    c.dire('Une porte de chêne, fermée à clé. Une plaque de cuivre indique : « Atelier ».');
  },

  // ─────────────── Atelier ───────────────
  porte_cabinet: (c, o) => {
    if (o) return refus(c, o);
    c.aller('cabinet');
  },
  etabli: (c, o) => {
    if (o) return refus(c, o);
    c.poser('tournevis_pris');
    c.son('ramasser');
    c.gagner('tournevis');
    c.dire('Parmi les copeaux de laiton, un tournevis d’horloger. Tu le prends.');
  },
  etagere: (c, o) => {
    if (o) return refus(c, o);
    c.poser('burette_prise');
    c.son('ramasser');
    c.gagner('burette');
    c.dire('Derrière la lampe à huile, une burette d’huile fine. Toujours utile dans un atelier.');
  },
  etau: (c, o) => {
    if (c.a('etau_desserre')) {
      if (o) return refus(c, o);
      return c.dire('L’étau est vide et desserré.');
    }
    if (o === 'burette') {
      c.perdre('burette');
      c.poser('etau_desserre');
      c.son('mecanisme');
      c.dire('Quelques gouttes d’huile, et la vis grippée de l’étau cède enfin. Tu récupères le rouage qui y était serré.', 'succes');
      c.gagner('rouage_moyen');
      return;
    }
    if (o) return refus(c, o);
    c.dire('Un rouage moyen est pris dans l’étau, mais la vis est grippée par la rouille. Impossible de la tourner à mains nues.');
  },
  mecanisme: (c, o) => {
    if (c.a('engrenages_poses')) {
      if (o) return refus(c, o);
      return c.dire('Le train d’engrenages tourne sans un bruit. Le hibou est réveillé.');
    }
    if (o && o !== 'petit_rouage' && o !== 'rouage_moyen') return refus(c, o);
    c.poser('mecanisme_vu');
    if (!c.possede('petit_rouage') || !c.possede('rouage_moyen')) {
      const manque = [!c.possede('petit_rouage') && 'un petit rouage', !c.possede('rouage_moyen') && 'un rouage moyen'].filter(Boolean).join(' et ');
      return c.dire(
        `Un panneau relie un ressort-moteur au hibou par trois axes vides. Seul un grand rouage est posé à côté. Il te manque ${manque}.`,
      );
    }
    c.enigme('engrenages');
  },
  hibou: (c, o) => {
    if (c.a('hibou_ouvert')) {
      if (o) return refus(c, o);
      return c.dire('Le hibou tourne la tête vers toi et cligne de ses yeux d’ambre. « Hou-hou ! »');
    }
    if (o) return refus(c, o);
    c.dire('Un magnifique hibou automate en cuivre, figé. Ses rouages internes semblent reliés au panneau mural.');
  },
  porte_serre: (c, o) => {
    if (c.a('porte_serre_ouverte')) {
      if (o) return refus(c, o);
      return c.aller('serre');
    }
    if (o === 'cle_serre') {
      c.perdre('cle_serre');
      c.poser('porte_serre_ouverte');
      c.son('deverrouiller');
      c.dire('La clé à la feuille de vigne tourne sans effort. Un air tiède et parfumé s’échappe : la serre.', 'succes');
      c.aller('serre');
      return;
    }
    if (o) return refus(c, o);
    c.dire('Une porte vitrée couverte de buée, verrouillée. Une feuille de vigne est gravée autour de la serrure.');
  },

  // ─────────────── Serre ───────────────
  retour_atelier: (c, o) => {
    if (o) return refus(c, o);
    c.aller('atelier');
  },
  arrosoir: (c, o) => {
    if (o) return refus(c, o);
    c.poser('arrosoir_pris');
    c.son('ramasser');
    c.gagner('arrosoir');
    c.dire('Un arrosoir de cuivre, vide, oublié près de la porte. Tu le prends.');
  },
  fontaine: (c, o) => {
    if (o === 'arrosoir') {
      c.perdre('arrosoir');
      c.son('eau');
      c.gagner('arrosoir_plein');
      c.dire('Tu plonges l’arrosoir dans la vasque. Il se remplit d’une eau fraîche.', 'succes');
      return;
    }
    if (o) return refus(c, o);
    c.dire('Une petite fontaine en forme de lion crache un filet d’eau claire dans une vasque.');
  },
  pot: (c, o) => {
    if (c.a('pot_arrose')) {
      if (o) return refus(c, o);
      return c.dire('La terre du grand pot est détrempée. La plante semble déjà reprendre vie.');
    }
    if (o === 'arrosoir_plein') {
      c.perdre('arrosoir_plein');
      c.poser('pot_arrose');
      c.son('eau');
      c.dire('La terre craquelée boit l’eau et s’affaisse… révélant un tube de cuivre enfoui. À l’intérieur : une carte du ciel roulée.', 'succes');
      c.gagner('carte_ciel');
      return;
    }
    if (o === 'arrosoir') return c.dire('L’arrosoir est vide. La fontaine n’est pas loin.', 'echec');
    if (o) return refus(c, o);
    c.dire('Un grand pot de terre cuite. La terre est sèche et dure comme de la pierre. Une étiquette : « Ne m’oublie pas ».');
  },
  miroirs: (c, o) => {
    if (o) return refus(c, o);
    if (c.a('miroirs_alignes')) return c.dire('Le rayon de lune court de miroir en miroir jusqu’à la fleur.');
    c.enigme('miroirs');
  },
  fleur: (c, o) => {
    if (o) return refus(c, o);
    if (!c.a('miroirs_alignes')) return c.dire('Une grande fleur blanche, close. Une étiquette : « Fleur de lune — ne s’ouvre qu’à sa lumière ». Elle est dans l’ombre.');
    if (c.a('etoile_prise')) return c.dire('La fleur de lune, grande ouverte, baigne dans la lumière argentée.');
    c.poser('etoile_prise');
    c.son('ramasser');
    c.gagner('etoile_cuivre');
    c.dire('Au cœur de la fleur ouverte repose une étoile de cuivre. Tu la cueilles délicatement.', 'succes');
  },
  trappe: (c, o) => {
    if (c.a('trappe_ouverte')) {
      if (o) return refus(c, o);
      return c.aller('coupole');
    }
    if (o) return refus(c, o);
    c.enigme('trappe');
  },

  // ─────────────── Coupole ───────────────
  escalier: (c, o) => {
    if (o) return refus(c, o);
    c.aller('serre');
  },
  telescope: (c, o) => {
    if (c.a('telescope_repare')) {
      if (o) return refus(c, o);
      c.poser('telescope_vu');
      return c.vue('telescope');
    }
    if (o === 'lentille') {
      c.perdre('lentille');
      c.poser('telescope_repare');
      c.poser('telescope_vu');
      c.son('mecanisme');
      c.dire('La lentille se visse parfaitement dans l’oculaire.', 'succes');
      c.vue('telescope');
      return;
    }
    if (o) return refus(c, o);
    c.dire('Le grand télescope de Célestine. L’oculaire est vide : il manque une lentille.');
  },
  planetaire: (c, o) => {
    if (!c.a('soleil_pose')) {
      if (o === 'etoile_cuivre') {
        c.perdre('etoile_cuivre');
        c.poser('soleil_pose');
        c.son('mecanisme');
        c.dire('L’étoile de cuivre se loge au centre du planétaire. Un déclic : les anneaux sont libérés.', 'succes');
        c.enigme('planetaire');
        return;
      }
      if (o) return refus(c, o);
      return c.dire('Un planétaire de laiton : quatre planètes sur leurs anneaux. Au centre, l’emplacement du Soleil est vide, en forme d’étoile.');
    }
    if (o) return refus(c, o);
    c.enigme('planetaire');
  },
};

function resoudre(c: Ctx, r: ReponseEnigme): void {
  const reussite = (texte: string) => {
    c.son('deverrouiller');
    c.dire(texte, 'succes');
  };
  const echec = (texte: string) => {
    c.e.stats.essaisRates++;
    c.son('echec');
    c.dire(texte, 'echec');
  };
  switch (r.enigme) {
    case 'tiroir':
      if (c.a('tiroir_ouvert')) return;
      if (normaliserCode(r.code) !== CODE_TIROIR) return echec('Les molettes résistent. Ce n’est pas le bon code.');
      c.poser('tiroir_ouvert');
      reussite('Clic ! Le tiroir glisse. Dedans : une loupe, une boîte d’allumettes et une clé de remontage.');
      c.gagner('loupe');
      c.gagner('allumettes');
      c.gagner('cle_remontage');
      return;
    case 'coffret':
      if (c.a('coffret_ouvert')) return;
      if (normaliserCode(r.code) !== CODE_COFFRET) return echec('Le couvercle reste fermé. Mauvaise combinaison.');
      c.poser('coffret_ouvert');
      reussite('Le coffret s’ouvre sur un lit de velours bleu nuit. Une lourde clé : « Atelier ».');
      c.gagner('cle_atelier');
      return;
    case 'engrenages': {
      if (c.a('engrenages_poses')) return;
      if (!c.possede('petit_rouage') || !c.possede('rouage_moyen')) return echec('Il te manque des rouages.');
      if (!diagnostiquer(r.axes).resolu) return echec('Les rouages ne s’entraînent pas tous. Le hibou reste figé.');
      c.perdre('petit_rouage');
      c.perdre('rouage_moyen');
      c.poser('engrenages_poses');
      c.poser('hibou_ouvert');
      c.son('mecanisme');
      reussite('Le ressort se détend, les rouages s’entraînent l’un l’autre… Le hibou ouvre ses ailes, tourne la tête et laisse tomber une clé de son bec.');
      c.gagner('cle_serre');
      return;
    }
    case 'miroirs':
      if (c.a('miroirs_alignes')) return;
      if (tracer(r.orientations).issue !== 'fleur') return echec('Le rayon de lune se perd avant d’atteindre la fleur.');
      c.poser('miroirs_alignes');
      c.son('lumiere');
      reussite('Le rayon de lune rebondit de miroir en miroir et touche la fleur. Lentement, ses pétales s’ouvrent…');
      return;
    case 'trappe':
      if (c.a('trappe_ouverte')) return;
      if (!trappeCorrecte(r.symboles)) return echec('Les molettes se bloquent. Ce n’est pas le bon ordre.');
      c.poser('trappe_ouverte');
      reussite('Un grondement sourd : la trappe s’abaisse et déplie un escalier en colimaçon.');
      c.aller('coupole');
      return;
    case 'planetaire':
      if (c.a('planetaire_aligne')) return;
      if (!c.a('soleil_pose')) return echec('Le Soleil manque au centre du planétaire.');
      if (!planetaireAligne(r.anneaux)) return echec('Les planètes ne sont pas à la bonne place.');
      c.poser('planetaire_aligne');
      c.son('triomphe');
      reussite('Les quatre planètes s’alignent. Un mécanisme gigantesque s’éveille : la coupole s’ouvre sur le ciel !');
      c.e.fini = true;
      c.ev.push({ type: 'fin' });
      return;
  }
}

export function appliquer(etat: EtatJeu, action: Action): Resultat {
  if (action.type === 'temps') {
    // Une durée négative corrige du temps compté à tort (appli passée derrière entre deux tics).
    if (etat.fini || !action.ms || !Number.isFinite(action.ms)) return { etat, evenements: [] };
    const e = copier(etat);
    e.stats.tempsJeu = Math.max(0, e.stats.tempsJeu + Math.max(-60_000, Math.min(action.ms, 60_000)));
    return { etat: e, evenements: [] };
  }
  const c = new Ctx(copier(etat));
  if (etat.fini) return { etat, evenements: [] };
  c.e.stats.actions++;
  switch (action.type) {
    case 'interagir': {
      if (!zoneVisible(c.e, action.zone)) {
        c.dire('Il n’y a rien ici.');
        break;
      }
      if (action.objet && !c.possede(action.objet)) {
        c.dire('Tu n’as pas cet objet.', 'echec');
        break;
      }
      c.son('clic');
      REGLES[action.zone](c, action.objet);
      break;
    }
    case 'combiner': {
      if (!c.possede(action.a) || !c.possede(action.b) || action.a === action.b) {
        c.dire('Impossible de combiner ces objets.', 'echec');
        break;
      }
      const r = trouverRecette(action.a, action.b);
      if (!r) {
        c.dire(`${CATALOGUE[action.a].nom} et ${CATALOGUE[action.b].nom} ne vont pas ensemble.`, 'echec');
        c.son('echec');
        break;
      }
      c.perdre(r.a);
      c.perdre(r.b);
      c.gagner(r.donne);
      c.son('lumiere');
      c.dire(r.message, 'succes');
      break;
    }
    case 'resoudre':
      resoudre(c, action.reponse);
      break;
    case 'aller': {
      if (action.salle === c.e.salle) break;
      if (!sallesAccessibles(c.e).includes(action.salle)) {
        c.dire('Ce passage est encore fermé.', 'echec');
        break;
      }
      c.aller(action.salle);
      break;
    }
    case 'indice': {
      const ind = indiceCourant(etat);
      c.e.stats.indices++;
      c.e.indicesVus.push(ind.objectif);
      c.dire(ind.texte);
      break;
    }
  }
  return { etat: c.e, evenements: c.ev };
}

/** Utilitaire pour enchaîner une suite d'actions (tests, robot, soluce). */
export function jouer(etat: EtatJeu, actions: readonly Action[]): Resultat {
  let e = etat;
  const evenements: Evenement[] = [];
  for (const a of actions) {
    const r = appliquer(e, a);
    e = r.etat;
    evenements.push(...r.evenements);
  }
  return { etat: e, evenements };
}

export function nomZone(z: ZoneId): string {
  return DEF_ZONES[z].nom;
}
