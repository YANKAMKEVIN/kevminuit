/** Cadenas à molettes : le tiroir du bureau et le coffret de la bibliothèque. */
export const CODE_TIROIR = '1040'; // l'heure où la pendule s'est arrêtée : 10 h 40
export const CODE_COFFRET = '1835'; // l'année de la Grande Comète, année de naissance de Célestine
export const CHIFFRES_CADENAS = 4;

export function normaliserCode(code: string): string {
  return code.replace(/\D/g, '').slice(0, CHIFFRES_CADENAS);
}

/** Fait tourner une molette d'un cran (0 → 9 → 0), sens = +1 ou -1. */
export function tournerMolette(code: string, index: number, sens: 1 | -1): string {
  const c = normaliserCode(code).padEnd(CHIFFRES_CADENAS, '0').split('');
  const actuel = Number(c[index] ?? '0');
  c[index] = String((actuel + sens + 10) % 10);
  return c.join('');
}
