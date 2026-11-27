import { etatInitial, jouer } from '../src/core/moteur';
import { soluce } from '../src/core/soluce';
import { dessinerCabinet } from '../src/ui/scenes/cabinet';
import { dessinerAtelier } from '../src/ui/scenes/atelier';
import { dessinerSerre } from '../src/ui/scenes/serre';
import { dessinerCoupole } from '../src/ui/scenes/coupole';
const debut = etatInitial();
const fin = jouer(debut, soluce()).etat;
export const scenes: Record<string, string> = {
  cabinet: dessinerCabinet(debut),
  atelier: dessinerAtelier(debut),
  serre: dessinerSerre(debut),
  coupole: dessinerCoupole(debut),
  cabinet_f: dessinerCabinet(fin),
  atelier_f: dessinerAtelier(fin),
  serre_f: dessinerSerre(fin),
  coupole_f: dessinerCoupole(fin),
};
