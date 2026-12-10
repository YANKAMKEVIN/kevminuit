# KEVMINUIT — Minuit à l'Observatoire

Escape game point-and-click pour mobile et ordinateur. Mont-Ardent, 13 avril 1910, 23 h : enfermé dans l'observatoire de l'astronome-horlogère Célestine Vauclair, vous devez ouvrir la coupole avant minuit pour voir passer la comète.

- **4 salles peintes** : le Cabinet, l'Atelier des rouages, la Serre de lune, la Coupole.
- **15 énigmes** : cadrans à molettes, objets à combiner, train d'engrenages, banc de miroirs à rayon de lune, cadrans de constellations, planétaire à anneaux liés.
- **Horloge du récit** : une minute réelle = une minute dans l'observatoire. Avant minuit, la meilleure fin.
- **Indices progressifs** (jusqu'à la solution), bilan en étoiles et rangs.
- **On joue tout de suite** : l'alidade « Viser » ouvre le cabinet sans introduction à passer. Le récit tient en une ligne dans la scène, une main montre la lettre et le reste s'assombrit jusqu'au premier toucher.
- **Cibles de 44 px au moins**, même pour la bougie ou la lettre ; commande principale de l'accueil sous le pouce (75 % de la hauteur) ; 48 px pour les commandes de l'interface.
- **Bilan en file** : étoiles, rang, phrase qui nomme la réussite, et la prochaine marche en dernier.
- Sauvegarde automatique, hors ligne (PWA), sons et ambiance synthétisés.

## Identité : astrolabe et carte du ciel

Le menu est un objet du monde du jeu : l'astrolabe de Célestine, posé sur une planche d'atlas céleste.

- **Matière** : laiton gravé (limbe gradué en heures, dos gravé) sur une carte du ciel à plat, sans halo.
- **Lettrage** : Bodoni Moda, embarquée (`src/polices/`, licence OFL jointe).
- **Forme de bouton** : l'alidade, règle de visée pointée aux deux bouts avec ses pinnules ; les commandes secondaires sont gravées au dos du disque, les icônes sont des plaquettes à pans coupés.
- **Verbe** : « Viser » (« Reprendre la visée », « Viser encore »).
- **Mouvement** : l'araignée (la carte du ciel ajourée) tourne lentement sur le tympan ; dans le HUD, l'alidade du cadran monte de l'horizon (23 h) au zénith (minuit).

En partie, les salles se choisissent sur une **constellation à relier** : une étoile par salle, un trait de laiton entre celles qui sont ouvertes. L'avancement se lit sur l'échelle graduée de la barre, le récit arrive sur un bandeau gravé, les poches sont des cases à pans coupés. Code dans `src/ui/habillage/` (dessins SVG purs, composants, feuilles de style), testé par `tests/unit/habillage.test.ts` et par le parcours robot.

![Identité : avant / après](docs/captures/identite-avant-apres.webp)

## Mise en scène (1.4.0)

L'observatoire respire, façon The Room : poussière dorée qui dérive dans un rayon de lune propre à chaque salle, cartel « 23 H 00 · Le Cabinet » à l'arrivée dans une salle, et grand sceau de laiton « Énigme résolue · n sur 6 » à chaque énigme (le sixième annonce « Dernière énigme ! »). Les overlays ne bloquent jamais le toucher, se raccourcissent en mouvement réduit, et les vibrations passent par le réglage. Logique pure et testée dans `src/ui/mise-en-scene.ts`.

![Avant / après](docs/captures/mise-en-scene-avant-apres.webp)

## Caméra et objets (1.5.0)

Comme dans The Room, la caméra vit avec le joueur (`src/ui/mise-en-scene.ts`, appliqué dans `jeu.ts`) :

- à l'arrivée dans une salle, elle recule lentement depuis le cœur de la pièce ; en partie neuve, la porte claque et le cabinet tremble ;
- toucher un document ou une énigme rapproche la caméra de l'objet, et la fenêtre surgit de l'endroit touché ;
- un objet ramassé décolle de la scène, file en arc avec une traînée d'étincelles et se pose dans sa poche, qui s'allume d'un anneau de laiton ;
- rien de tout cela en mouvement réduit ni en parcours automatisé.

![Avant / après](docs/captures/camera-avant-apres.webp)

## Reflets de minuit (1.6.0)

La scène invite à toucher, sans jamais jouer à la place du joueur (`src/ui/reflets.ts`, appliqué dans `jeu.ts`) :

- en arrivant dans une salle, et juste après la lettre d'ouverture, une étincelle de lune s'allume tour à tour sur les objets pas encore touchés, dans l'ordre de lecture ;
- après 30 s sans geste, le balayage revient, sur les seuls objets encore inexplorés ;
- toucher un endroit vide fait naître une onde de laiton : aucun toucher n'est perdu ;
- l'étincelle est petite et n'anime que transformation et opacité (rien à repeindre), pour rester fluide sur l'émulateur Android sans carte graphique ; rien en mouvement réduit, sauf l'onde qui s'efface simplement.

![Avant / après](docs/captures/reflets-avant-apres.webp)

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
src/ui/habillage/    identité « astrolabe et carte du ciel » : astrolabe, carte, constellation des salles, cadran, CSS
tests/unit/          Vitest : moteur, énigmes, sauvegarde, indices, exploration exhaustive
tests/e2e/           robot Playwright qui joue toute la partie au doigt (format téléphone) et mesure la grille
                     « top 10 mobile » : premier geste, bouton principal, cibles de 44 px, contrastes, bilan en file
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
- Bouton retour : il ferme d'abord le panneau ouvert, ouvre la pause en partie, ramène au titre depuis la fin, et quitte l'appli depuis le titre.
- L'horloge du récit s'arrête quand l'appli passe derrière, et la partie est sauvegardée.
- Tout est embarqué (polices comprises) : l'appli marche hors ligne.

La CI (`.github/workflows/android.yml`) construit l'APK, le fait jouer sur un émulateur Android (`tests/e2e/android.mjs`) puis le publie dans les Releases à chaque fusion. Signature : secrets `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, créés par `bash mobile/creer-cle.sh`.

```
npm run mobile:sync    # build + contrôle hors ligne + copie dans android/
npm run mobile:icones  # régénère les icônes depuis mobile/source-icone.png
npm run mobile:test    # parcours sur un Android branché (adb)
```

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `tests/e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevminuit` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.
