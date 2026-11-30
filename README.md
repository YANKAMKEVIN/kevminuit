# KEVMINUIT — Minuit à l'Observatoire

Escape game point-and-click pour mobile et ordinateur. Mont-Ardent, 13 avril 1910, 23 h : enfermé dans l'observatoire de l'astronome-horlogère Célestine Vauclair, vous devez ouvrir la coupole avant minuit pour voir passer la comète.

- **4 salles peintes** : le Cabinet, l'Atelier des rouages, la Serre de lune, la Coupole.
- **15 énigmes** : cadrans à molettes, objets à combiner, train d'engrenages, banc de miroirs à rayon de lune, cadrans de constellations, planétaire à anneaux liés.
- **Horloge du récit** : une minute réelle = une minute dans l'observatoire. Avant minuit, la meilleure fin.
- **Indices progressifs** (jusqu'à la solution), bilan en étoiles et rangs.
- Sauvegarde automatique, hors ligne (PWA), sons et ambiance synthétisés.

## Architecture

```
src/core/            moteur pur, sans DOM (testable)
  types.ts           unions littérales : salles, objets, drapeaux, énigmes, actions, événements
  moteur.ts          appliquer(état, action) → { état, événements }
  monde.ts objets.ts données des salles, zones, objets et combinaisons
  enigmes/           logique de chaque énigme (codes, engrenages, miroirs, trappe, planétaire)
  indices.ts         objectifs et indices progressifs
  sauvegarde.ts      sauvegarde versionnée : somme de contrôle, copie de secours, migrations
  score.ts soluce.ts horloge, bilan, solution complète de référence
src/ui/              interface : scènes SVG, gros plans, énigmes interactives, audio, écrans
tests/unit/          Vitest : moteur, énigmes, sauvegarde, indices, exploration exhaustive
tests/e2e/           robot Playwright qui joue toute la partie au doigt (format téléphone)
```

Le test `aucun cul-de-sac` explore **tous les états atteignables** du jeu et prouve que la fin reste toujours accessible, quel que soit l'ordre des actions.

## Commandes

```
npm ci
npm run dev           # développement
npm test              # types + unitaires + build + parcours robot
npm run build:single  # un seul fichier HTML autonome
```

La CI (GitHub Actions) bloque toute régression et publie `dist/` sur GitHub Pages à chaque push sur `main`.

## Appli Android

L'APK se télécharge depuis le téléphone : <https://github.com/yankamkevin/kevminuit/releases/latest/download/kevminuit.apk> (l'ouvrir, puis autoriser l'installation).

- Plein écran, écran toujours allumé, icône et écran de démarrage tirés de l'affiche du titre.
- Bouton retour : il ferme d'abord le panneau ouvert, ouvre la pause en partie, ramène au titre depuis l'introduction et la fin, et quitte l'appli depuis le titre.
- L'horloge du récit s'arrête quand l'appli passe derrière, et la partie est sauvegardée.
- Tout est embarqué (polices comprises) : l'appli marche hors ligne.

La CI (`.github/workflows/android.yml`) construit l'APK, le fait jouer sur un émulateur Android (`tests/e2e/android.mjs`) puis le publie dans les Releases à chaque fusion. Signature : secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, créés par `bash mobile/creer-cle.sh`.

```
npm run mobile:sync    # build + contrôle hors ligne + copie dans android/
npm run mobile:icones  # régénère les icônes depuis mobile/source-icone.png
npm run mobile:test    # parcours sur un Android branché (adb)
```
