import type { Drapeau, EtatJeu, SalleId, ZoneId } from './types';

export interface DefSalle {
  nom: string;
  sousTitre: string;
  arrivee: string;
}

export const DEF_SALLES: Readonly<Record<SalleId, DefSalle>> = {
  cabinet: {
    nom: 'Le Cabinet',
    sousTitre: 'Bureau de Célestine Vauclair',
    arrivee:
      'La porte du cabinet s’est refermée derrière vous. La lune éclaire le bureau de Célestine, et quelque part au-dessus, la coupole attend.',
  },
  atelier: {
    nom: "L'Atelier des rouages",
    sousTitre: 'Où naissent les automates',
    arrivee: 'Une odeur d’huile et de laiton. Des dizaines de rouages vous regardent depuis les murs, et un hibou de cuivre dort sur son perchoir.',
  },
  serre: {
    nom: 'La Serre de lune',
    sousTitre: 'Jardin nocturne sous verrière',
    arrivee: 'Il fait doux. Sous la verrière, les plantes de Célestine ne s’ouvrent qu’au clair de lune.',
  },
  coupole: {
    nom: 'La Coupole',
    sousTitre: 'Le grand télescope',
    arrivee: 'Le cœur de l’observatoire. Le grand télescope pointe vers un ciel encore caché par la coupole fermée.',
  },
};

export interface DefZone {
  salle: SalleId;
  nom: string;
  /** La zone n'est plus affichée une fois ce drapeau posé (objet ramassé…). */
  disparaitAvec?: Drapeau;
}

export const DEF_ZONES: Readonly<Record<ZoneId, DefZone>> = {
  lettre: { salle: 'cabinet', nom: 'Lettre' },
  tiroir: { salle: 'cabinet', nom: 'Tiroir du bureau' },
  pendule: { salle: 'cabinet', nom: 'Pendule' },
  bougie: { salle: 'cabinet', nom: 'Bougie', disparaitAvec: 'bougie_prise' },
  cheminee: { salle: 'cabinet', nom: 'Cheminée' },
  tableau: { salle: 'cabinet', nom: 'Tableau' },
  coffret: { salle: 'cabinet', nom: 'Coffret' },
  globe: { salle: 'cabinet', nom: 'Globe céleste' },
  porte_atelier: { salle: 'cabinet', nom: "Porte de l'atelier" },

  porte_cabinet: { salle: 'atelier', nom: 'Retour au cabinet' },
  etabli: { salle: 'atelier', nom: 'Établi', disparaitAvec: 'tournevis_pris' },
  etagere: { salle: 'atelier', nom: 'Étagère', disparaitAvec: 'burette_prise' },
  etau: { salle: 'atelier', nom: 'Étau' },
  mecanisme: { salle: 'atelier', nom: "Panneau d'engrenages" },
  hibou: { salle: 'atelier', nom: 'Hibou automate' },
  porte_serre: { salle: 'atelier', nom: 'Porte de la serre' },

  retour_atelier: { salle: 'serre', nom: "Retour à l'atelier" },
  arrosoir: { salle: 'serre', nom: 'Arrosoir', disparaitAvec: 'arrosoir_pris' },
  fontaine: { salle: 'serre', nom: 'Fontaine' },
  pot: { salle: 'serre', nom: 'Grand pot' },
  miroirs: { salle: 'serre', nom: 'Banc de miroirs' },
  fleur: { salle: 'serre', nom: 'Fleur de lune' },
  trappe: { salle: 'serre', nom: 'Trappe du plafond' },

  escalier: { salle: 'coupole', nom: "Redescendre à la serre" },
  telescope: { salle: 'coupole', nom: 'Grand télescope' },
  planetaire: { salle: 'coupole', nom: 'Planétaire' },
};

export function zonesDeLaSalle(salle: SalleId): ZoneId[] {
  return (Object.keys(DEF_ZONES) as ZoneId[]).filter((z) => DEF_ZONES[z].salle === salle);
}

export function zoneVisible(etat: EtatJeu, zone: ZoneId): boolean {
  const d = DEF_ZONES[zone];
  return d.salle === etat.salle && !(d.disparaitAvec && etat.drapeaux.includes(d.disparaitAvec));
}

/** Passages entre salles : la salle voisine est accessible quand le drapeau est posé. */
export const PASSAGES: readonly { de: SalleId; vers: SalleId; si: Drapeau }[] = [
  { de: 'cabinet', vers: 'atelier', si: 'porte_atelier_ouverte' },
  { de: 'atelier', vers: 'serre', si: 'porte_serre_ouverte' },
  { de: 'serre', vers: 'coupole', si: 'trappe_ouverte' },
];

export function sallesAccessibles(etat: EtatJeu): SalleId[] {
  const res = new Set<SalleId>(['cabinet']);
  let change = true;
  while (change) {
    change = false;
    for (const p of PASSAGES) {
      if (etat.drapeaux.includes(p.si) && res.has(p.de) && !res.has(p.vers)) {
        res.add(p.vers);
        change = true;
      }
    }
  }
  return [...res];
}
