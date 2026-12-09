# L'accueil « Chez elle » et le choix Jade / Joyce — conception

Choisi par le père le 7/12, sur les maquettes au format de la tablette.
Captures : `.maquette/accueil/qui.png` (« Qui joue ? »), `chezelle.png`
(l'accueil retenu), `monde.png` (un univers). `ferme.png` montre l'autre
accueil, la ferme comme menu, qui n'a pas été retenu.
La maquette elle-même : `.maquette/accueil/main.ts` + `style.css`.

## Pourquoi

Les mots du père : « l'UX de la navigation dans les menus, c'est devenu
encombré et nul, juste un tas de tuiles. Et le sélecteur Joyce / Jade
devrait être en majeur sur la HP, pas dans chaque jeu. »

Ce qu'on a constaté sur l'accueil actuel (`src/components/Home.tsx`) :
- chaque onglet aligne 14 à 16 tuiles de la même taille, sans ordre, et la
  dernière rangée sort de l'écran (1280×800) ;
- le titre « La Ferme Magique » et sa phrase ne servent à rien : Jade ne lit
  pas, et l'app est installée ;
- 10 jeux demandent qui joue à chaque ouverture : les 8 créations (cartes de
  `core/mine.ts`), le Potager (`who: true` dans `GameHost`) et le Courrier
  (`ferme:courrier:qui`) ;
- le niveau de chaque jeu est commun aux deux sœurs : quand Joyce joue après
  Jade, elle doit remettre la flamme.

**Réussi** quand une fille ouvre l'app, touche son portrait, voit SES jeux,
et entre dans n'importe quel jeu sans qu'on lui redemande qui elle est.
**Raté**, même si ça marche : un écran de plus à chaque partie, une
comparaison entre les sœurs, un mot à lire pour s'en sortir, ou quelque
chose qui bouge tout seul à l'écran.

## Les règles qui tiennent (CLAUDE.md)

- Aucune lecture requise : icônes, portraits, couleurs. Les prénoms et les
  noms de jeux sont des étiquettes, jamais le seul repère.
- Aucune comparaison entre les sœurs (règle 1) : chacune ne voit que SES
  étoiles. Rien ne s'accumule : « ses derniers jeux » est un raccourci,
  sans compteur, sans récompense.
- Aucun mouvement automatique de l'écran (mémoire « caméra qui suit ») : le
  carrousel suit le doigt ; il ne fait que se caler après le lâcher.
- Ne jamais changer les clés `ferme:<jeu>:<qui>` ni `owner`.
- Fluidité de la tablette (Tab A9+) d'abord.

## Ce qui est décidé

### 1. « Qui joue ? » (capture `qui.png`)
- Au démarrage de l'app : un écran avec deux grands portraits, Jade (vert
  `#5EC97B`) et Joyce (lilas `#B197FC`), les couleurs de `WHO` dans
  `core/mine.ts`. Rien d'autre à toucher, à part les petits boutons des
  parents en haut à droite.
- L'app redemande quand elle revient après plus de 10 minutes cachée.
  Sinon, c'est la dernière choisie.
- Son portrait reste en haut à gauche de l'accueil ; le toucher ramène à
  « Qui joue ? ».
- Le choix est gardé dans la sauvegarde de la famille (`core/save.ts`), sous
  un nouveau champ.

### 2. Plus aucun jeu ne demande qui joue
- Les 8 créations ouvrent directement celle de la fille choisie : plus de
  cartes Jade / Joyce à l'ouverture. Les coffres `ferme:<jeu>:<qui>` et les
  photos en ligne ne changent pas.
- Le Potager prend la fille choisie (`ctx.who`) sans montrer ses deux
  silhouettes ; il garde ses opérations et ses tables pour elle.
- Le Courrier écrit au nom de la fille choisie (plus de `ferme:courrier:qui`
  à choisir) ; la destinataire est sa sœur.

### 3. Retenu pour elle
- Le niveau (`ferme:niveau:<id>`), la variante (`ferme:variante:<id>`), les
  opérations et les tables se retiennent pour la fille choisie, avec la clé
  commune d'avant en repli. C'est déjà ce que fait le Potager
  (`readPref` / `writePref` de `GameHost`) : on étend à tous les jeux.
- La meilleure note devient celle de chacune (`best` par fille dans
  `save.ts`). L'accueil et l'écran de fin ne montrent que les siennes. À la
  conversion, les notes actuelles sont recopiées pour les deux. La
  conversion est testée, comme les autres de `save.ts`.

### 4. L'accueil « Chez elle » (capture `chezelle.png`)
- En haut à gauche : son portrait (cercle bordé de sa couleur) et son
  prénom. À côté : sa boîte aux lettres.
- En haut à droite : les boutons des parents, petits, comme aujourd'hui
  (son, voix de la famille, minuteur).
- Le titre et sa phrase disparaissent.
- Au milieu : ses 3 derniers jeux en grandes affiches. Le dernier est plus
  grand et bordé de sa couleur. Chacun porte un bouton ▶ et ses étoiles à
  elle. Un toucher lance le jeu, avec l'animation d'ouverture actuelle
  (l'affiche grandit). Les derniers jeux se retiennent par fille. Pour une
  fille qui n'a encore rien joué, on montre un jeu de chaque univers.
- En bas : trois grandes portes Jouer / Apprendre / Créer. Chacune a sa
  vignette (`WORLD_BADGE`), son nom, son dégradé actuel (`.hm-tab.w-…`) et
  un éventail de trois affiches de ses jeux qui dépasse en haut.
- Le pré de l'accueil (`Ambient`) reste en fond, en bas.
- L'ouverture se souvient de l'univers : on revient sur l'accueil, pas
  dans le dernier univers ouvert.

### 5. La boîte aux lettres
- Le Courrier sort de Créer. C'est sa boîte aux lettres, sur l'accueil.
- Quand une lettre l'attend (postée pour elle, pas encore ouverte), le
  drapeau se lève et une pastille rouge donne leur nombre.
- Le Courrier reste un `GameDef` : il est ouvert par la boîte. Le garde-fou
  de `games/index.ts` (« chaque jeu dans exactement un univers ») doit
  accepter ce jeu hors univers.
- Le dessin de la boîte : comme une vignette, `viewBox 0 0 48 48`, formes
  pleines, dans le style des badges. Celui de la maquette est un brouillon.

### 6. Un univers (capture `monde.png`)
- En haut : le bouton maison (retour à l'accueil), la pastille de l'univers
  (vignette et nom, dans son dégradé) et son petit portrait.
- Au centre : un carrousel de grandes affiches. Celle du centre fait environ
  600 px de large, avec son nom et ses étoiles dessous ; ses voisines sont
  plus petites et un peu passées.
  - Le doigt fait glisser le carrousel, qui suit le doigt et se cale sur
    l'affiche la plus proche quand on lâche.
    Changé le 7/12 au soir par Antigravity et gardé par le père le 9/12 : le
    calage est souple (il peut s'arrêter entre deux affiches), les affiches
    ne se chevauchent plus, toutes gardent leur nom, des flèches ‹ › les font
    défiler une à une.
  - Toucher une voisine l'amène au centre.
  - Toucher celle du centre lance le jeu.
- En bas : la rangée des vignettes (`BADGE`) de tous les jeux de l'univers.
  La vignette du jeu au centre est allumée, et en toucher une centre son
  jeu. C'est l'index qui permet de trouver un jeu sans tout faire défiler.
- Pas de grille, pas de défilement vertical.

## Laissé au constructeur (à montrer en capture)

- **Le portrait :**
  - de préférence, la petite fille d'Habille-toi (`dollPortraits`), cadrée
    et bordée à la couleur de chacune (règle « jamais deux styles ») ;
  - si le rendu à deux couleurs coûte trop, le `girl()` de `mine.ts`, comme
    aujourd'hui.
- **Les animations :** passer de l'accueil à un univers et revenir (iris de
  `fx.ts` ou fondu), et le carrousel. Une animation n'a lieu que si on l'a
  déclenchée.
- **La carte du facteur** (« Nouveau message de… », `components/Facteur.tsx`) :
  une fois touchée, elle ouvre le Courrier chez la destinataire. Si ce n'est
  pas la fille choisie, la choisir d'abord.
- **L'Atelier (`owner`) :** lire comment `coloring.ts` s'en sert. Ne pas
  changer la clé. Si le choix Jade / Joyce doit y entrer, le dire avant.
- **« Changer » dans les créations** : il n'a plus lieu d'être pour passer
  d'une fille à l'autre. On change de fille depuis le portrait de l'accueil.
- **Les tests :**
  - la conversion de la sauvegarde ;
  - les préférences par fille et les derniers jeux ;
  - le smoke et les bots de `scripts/play.mjs` qui touchaient les cartes
    Jade / Joyce (créations, Potager, Courrier), à adapter ;
  - une accroche `window.__xx` si un bot doit choisir la fille.
- **La doc :**
  - dans `CLAUDE.md` : « L'accueil », « L'ouverture d'un jeu » (`who`) et la
    ligne de `mine.ts` ;
  - `ROADMAP.md`, en état et sans dates (règle 5 du père) ;
  - une ligne dans `PIEGES.md` pour chaque piège rencontré.
