/**
 * L'horloge du récit ne compte que le temps passé l'appli au premier plan.
 *
 * Sur un appareil lent, le signal « l'appli passe derrière » (pause de l'activité Android,
 * `visibilitychange`) peut n'atteindre la page qu'après coup : un tic du minuteur a alors déjà
 * compté le temps passé derrière (tics qui continuent, ou tic en retard qui couvre toute
 * l'absence au retour). Le signal natif porte l'heure exacte du passage en arrière-plan : on
 * retire ce qui a été compté au-delà de cette heure, quel que soit l'ordre d'arrivée des signaux.
 *
 * Pur : les instants viennent de l'appelant (performance.now() dans le jeu).
 */

/** Au-delà, on ne corrige plus : la mise en arrière-plan ne peut pas être signalée si tard. */
const MEMOIRE_MS = 60_000;

export class ChronoRecit {
  /** Instant jusqu'où le temps a été compté ou écarté. */
  private dernier: number;
  /** Tranches déjà comptées, gardées le temps de pouvoir les corriger. */
  private comptees: { de: number; a: number }[] = [];

  constructor(maintenant: number) {
    this.dernier = maintenant;
  }

  /** Tic du minuteur : renvoie le temps à ajouter (rien si l'appli n'est pas au premier plan). */
  tic(maintenant: number, auPremierPlan: boolean): number {
    const de = this.dernier;
    this.dernier = Math.max(de, maintenant);
    this.comptees = this.comptees.filter((t) => t.a > maintenant - MEMOIRE_MS);
    if (!auPremierPlan || this.dernier <= de) return 0;
    this.comptees.push({ de, a: this.dernier });
    return this.dernier - de;
  }

  /**
   * Passage derrière ou retour au premier plan, reçu à `maintenant` ; `depuis` est l'instant
   * réel du passage, s'il est connu (sinon : maintenant). Le temps à venir repart de zéro ;
   * renvoie le temps déjà compté après `depuis`, à retirer.
   */
  coupure(maintenant: number, depuis = maintenant): number {
    this.dernier = Math.max(this.dernier, maintenant);
    let retrait = 0;
    const gardees: { de: number; a: number }[] = [];
    for (const t of this.comptees) {
      if (t.a > depuis) retrait += t.a - Math.max(t.de, depuis);
      if (t.de < depuis) gardees.push({ de: t.de, a: Math.min(t.a, depuis) });
    }
    this.comptees = gardees;
    return retrait;
  }
}
