# CLAUDE.md — La Ferme Magique

Webapp PWA de jeux pour **Jade (6 ans)** et **Joyce (8 ans)**, sur tablette
(**Samsung Galaxy Tab A9+** : Snapdragon 695, Adreno 619, 1920×1200 — GPU
milieu de gamme, `pixelRatio` ≤ 1,5, pas de bloom ni de réfraction sans mesure).
Commanditaire : le père. Il veut un **niveau professionnel** — des vrais jeux,
pas un catalogue de mini-jeux. **Il valide le plan avant tout chantier lourd.**

**Répartition des documents — ne rien dupliquer d'un fichier à l'autre :**
`CLAUDE.md` = les règles et conventions (ce fichier) · `PIEGES.md` = les
bugs déjà payés et leur parade (à lire par domaine, pas en entier) ·
`ROADMAP.md` = où on en est, ce qui reste, ce qui a été refusé ou sorti ·
`AUDIT.md` = l'état des lieux du 2/09 · `README.md` = présentation de l'app.
L'histoire de chaque jeu est dans l'en-tête de son fichier et dans `git log`.

---

## Règles non négociables ❌

1. **Aucune mécanique d'addiction.** Ne jamais ajouter, quoi qu'en suggère la
   « bonne pratique » du jeu mobile : monnaie, boutique, coffres, énergie, vies
   qui se rechargent · paliers de déblocage, arbre de progression, saisons,
   événements limités · séries quotidiennes, notifications de rappel, « reviens
   demain » · classements ou comparaison entre les deux sœurs · publicité,
   achats intégrés, analytique tiers, compte en ligne pour les enfants. Les
   étoiles sont un simple retour de fin de partie : rien ne s'accumule (seule
   la meilleure note par jeu reste, sous sa tuile). La carte du facteur
   (« Nouveau message de Joyce », choisie par le père le 2/12) n'est pas un
   rappel : elle ne sort que dans l'app ouverte, quand une sœur vient de
   poster une lettre ; rien app fermée, rien sur l'icône.
2. **Aucune lecture requise.** 6 ans = ne lit pas couramment. Icônes, sons
   distincts, démonstration visuelle. `core/voice.ts` ne lit que le **contenu
   pédagogique** (multiplications, heures, noms de lieux), **jamais les
   consignes**. Une exception, choisie par le père (25/11) : dans le Courrier,
   elle lit, sur un toucher, le texte qu'une des filles a tapé (Jade ne lit pas
   encore le message de sa sœur). Corollaire : dans Apprendre, **aucune
   sanction** (ni vies, ni chrono, ni bonus de vitesse) ; dans Créer, **aucune
   note** sur une création.
3. **Pas de collecte de données enfants.** Photos et voix restent locales
   (sauf les lettres du Courrier, plus bas). Aucun analytique tiers. **Deux
   exceptions, choisies par le père : Devine
   mon dessin (8/10) et Mon dessin prend vie (18/10, la Ferme à construire)**
   envoient le DESSIN (réduit, sans prénom, sans voix ni photo) à Claude,
   l'IA d'Anthropic, qui l'efface sous 30 jours et ne s'en sert pas pour
   s'entraîner — par NOTRE Worker (`worker/devine.ts`, `worker/vivant.ts`),
   avec la clé API du père, un secret du Worker Cloudflare
   (`ANTHROPIC_API_KEY`) : jamais dans l'app, ni sur la tablette, ni dans le
   dépôt. **Troisième exception, choisie par le père (26/11) : les lettres
   du Courrier** — texte, dessins, voix, sans autre donnée — sont gardées sur
   le compte Cloudflare `tld83` du père (D1 et R2 `girlz-games-courrier`),
   accessibles seulement à travers notre Worker (`worker/courrier.ts`),
   derrière le code d'accès de la famille ; il les lit sur `/admin` (la page
   du père, 7/12 : lecture seule) ou dans le tableau de bord (`README.md`). **Élargie par le père (4/12) aux PHOTOS des huit
   créations** (Ferme à construire, Mon cartable, Monuments, Poterie,
   Château de sable, Aquarium, Salon de coiffure, Cascade de Dominos ;
   prises par le jeu en les quittant) : le même R2, sous `creations/` (`worker/creations.ts`), pour
   les coller dans une lettre sur n'importe quel appareil (collée, la photo
   devient un fichier de la lettre) ; les créations elles-mêmes restent sur
   l'appareil. Rien d'autre ne part, nulle part.
4. **Français uniquement** : textes, commentaires de code, messages de commit.
   Et on se tutoie.

**Le hors-ligne n'est PAS une contrainte** (25/07) : la PWA sert à installer
l'app sur l'écran d'accueil, le poids du précache n'est pas un critère, ni le
temps de démarrage (28/07). Ce qui compte, c'est la **qualité une fois en
jeu** — design, physique, jouabilité.

**Règle d'arbitrage** : entre « ajouter un jeu » et « amener un jeu existant au
niveau des jeux 3D », **toujours la seconde option** — sauf quand le père
demande un jeu. **Un jeu par itération**, plein écran, avec enjeu, rampe liée
à la performance, near-miss et outro (les huit manques communs : `AUDIT.md` §4).

---

## Architecture

```
src/core/       le socle partagé (un module = une responsabilité) ↓
src/components/ Home (accueil) · GameHost (coquille d'un jeu) · PlayTimer
                (minuteur parental) · VoiceStudio · Ambient (le pré de l'accueil)
                · Facteur (la carte « Nouveau message de… »)
src/games/      un fichier par jeu + index.ts (le catalogue et les trois univers ;
                chaque jeu chargé à son ouverture, 7/12)
src/admin/      la page du père (/admin, 7/12) : toutes les lettres du Courrier,
                entières, en lecture seule ; `admin.html` à la racine, son
                propre build (`vite.admin.config.ts`, après celui de l'app :
                l'app sort à l'octet près, PIEGES.md), aucun lien depuis l'app
worker/         le Worker Cloudflare qui sert l'app (wrangler.jsonc) : index.ts
                (routes) · access.ts + access-page.ts (le code d'accès, cookie
                signé) · devine.ts (l'appel à Claude, partagé) · vivant.ts ·
                courrier.ts + migrations/ (les lettres du Courrier, D1 et R2 ;
                `toutes` : celles de /admin, jetées comprises) ·
                creations.ts (les photos des créations, R2) · headers.ts ·
                worker.test.ts · courrier.test.ts · creations.test.ts (sur
                une vraie D1 et un vrai R2 locaux : banc.jsonc, PIEGES.md)
public/assets/  modèles Kenney, photos des imagiers, sons, affiches, CREDITS.md
scripts/        smoke.mjs (tous les jeux s'ouvrent) · play.mjs (un bot par jeu)
                · touched.mjs (quels bots lancer) · posters.mjs (les affiches)
                · import-assets.mjs (Kenney) · import-photos.mjs (imagiers)
```

**Le socle (`src/core/`)** — lire le module avant d'y toucher :

| Module | Ce qu'il fait |
|---|---|
| `types.ts` | le contrat `GameDef` / `GameContext` |
| `store.ts` + `save.ts` | la sauvegarde de la famille (zustand + persist) ; sa forme, sa relecture et la conversion des anciennes, testées ; depuis le 7/12, la fille qui joue (`qui`, `joueuse()`), SES notes (`bestBy`, les communes d'avant recopiées pour les deux) et ses 3 derniers jeux (`recents`) |
| `qui.ts` | les deux filles (`WHO`, `whoOf`) et quand l'accueil redemande « Qui joue ? » (`fautDemander` : au premier lancement, ou la page cachée plus de 10 min, `ferme:qui:vu`) — testé |
| `backup.ts` | la clé de sauvegarde et le stockage qui prévient quand c'est plein |
| `session.ts` | la pause globale et les timers de partie |
| `three3d.ts` | **le socle 3D**, à lire avant tout jeu 3D (stage, chargement, qualité adaptative) |
| `scene3d.ts` | sol, décor glTF, particules GPU, secousse, projection monde → écran |
| `arcade.ts` | session d'un jeu d'adresse : score, vies, combo, rampe, HUD, outro |
| `impact.ts` · `juice.ts` · `fx.ts` | le feel des chocs, l'iris, les confettis |
| `audio.ts` · `sfx.ts` · `music.ts` | sons synthétiques, échantillons Kenney + vraies voix des animaux (`cry`), musique générative (`playNote` pour une partition écrite) |
| `voice.ts` · `voicefx.ts` · `mic.ts` | la voix (contenu seulement ; muette sous les bots), la voix rigolote, le micro ouvert à la demande et coupé pour de bon |
| `hand.ts` | la main qui montre le geste de chaque jeu |
| `badges.ts` · `icons.ts` · `posters.ts` | vignettes dessinées, icônes SVG, liste des affiches (écrite par `posters.mjs`) |
| `imagier.ts` | **l'imagier** (29/10) : chaque photo, son mot, son thème, son niveau d'orthographe (Chasse aux lettres) et de dessin (Devine mon dessin) ; le Memory en tire ses thèmes — testé (chaque photo existe et est créditée) |
| `sprites.ts` · `portraits.ts` · `pictures.ts` · `lineart.ts` · `diskcache.ts` | photos des imagiers ; personnages 3D rendus en images ; images du Puzzle ; pages à colorier ; cache sur le disque |
| `critters.ts` · `doll3d.ts` + `character.ts` | les animaux de la ferme en formes rondes (`FARM`, `FARM_MORE`) ; la petite fille d'Habille-toi et son look |
| `farm3d.ts` | la ferme en diorama (Cache-Cache, la Ferme à construire, les Différences, le Tracteur, Soleil) : cachettes, places, pièces, carte ×4, l'épouvantail |
| `mine.ts` | **une création par fille** (Ferme à construire, Mon cartable, Monuments, Poterie, Château de sable, Aquarium, Salon de coiffure, Cascade de Dominos) : ouverte directement chez la fille qui joue (`joueuse()`, plus de cartes ni de « Changer » depuis le 7/12), la photo (la prise double, `box.snap` : d'un seul rendu, la petite et la grande en pleine résolution, qui part en ligne ; une création vide n'en a pas, `box.effacer` à la poubelle), le coffre `ferme:<jeu>:<qui>`, la poubelle à deux touchers (`twoTaps`), `calm` contre le double toucher — testé |
| `creationsfil.ts` · `creationsdb.ts` · `creationsenligne.ts` · `creationsvides.ts` | les photos des créations en ligne (4/12, la règle 3 élargie) : leur forme entre l'app et le Worker, sans import (`CREATIONS` : une par jeu, une par monument) — testé ; l'album de l'appareil (IndexedDB `ferme-creations` : la boîte d'envoi et le cache, la plus récente reste) — testé ; l'album en ligne (`album()` : envoyer la petite puis la grande, renvoyer ce qui attend, la liste réunie en ligne et ici, la poubelle qui l'emporte sur une prise d'avant, les petites photos d'avant envoyées une fois, `ferme:creations:migre`) — testé ; une création vide d'après sa sauvegarde (la migration n'envoie pas sa photo) — testé |
| `touchcam.ts` | les doigts sur une scène 3D : `Fingers` (chaque doigt par son `pointerId`, le doigt qui reste après deux ne fait rien), `Spinner` (tourner avec élan) — testé |
| `labyrinth.ts` | le générateur de labyrinthes, leur chemin et leurs distances (Labyrinthe, Labyrinthe à bille) |
| `soleil.ts` · `differences.ts` · `bille.ts` | la course de 1, 2, 3… Soleil ! ; le tirage d'une manche des Différences ; le plateau et la physique de la bille (pas fixe) — testés |
| `tracteur.ts` · `geoplan.ts` | le pré quadrillé et le programme du Tracteur ; les figures du Géoplan — testés |
| `tri.ts` + `tri3d.ts` | le Tri des déchets : quel objet va dans quelle poubelle (les consignes vérifiées, dans l'en-tête), la série par niveau, les étoiles — testé ; les quatre poubelles en 3D, la carte-photo, la fleur de la fin |
| `pont.ts` + `pont3d.ts` | le Pont du tracteur : le treillis en triangles, la pose (chevilles tenues, voisines, `prune`), les rivières et la rampe, les ponts de référence (le budget, et le plan du bouton Idée), la physique du pont (cannon-es injecté : goupilles + ressorts de flexion, rupture progressive) — testé avec la vraie physique ; la vallée en 3D (7/12), les planches, les guides à toucher, le tracteur |
| `aiguillages.ts` + `aiguillages3d.ts` | les Aiguillages (7/12) : le réseau de chaque niveau (rails en courbes, aiguillages, gares), les trains, la route qu'un aiguillage donne, le « presque », la rampe ; testé ; la table de bois, les gares et leurs animaux, les trains |
| `couleurs.ts` + `couleurs3d.ts` | l'Atelier des Couleurs (7/12) : les cinq pigments, leur mélange, les défis par niveau, la réussite (proche du défi, et pas plus proche de l'orange, du vert ou du violet), les étoiles ; testé ; le labo, les flacons, le bécher, le caméléon |
| `commande.ts` | la commande d'un animal dans la Cuisine, pizza et gâteau (7/12) : le tirage, les trois envies cochées, la bulle, la dégustation aux cœurs ; testé |
| `chess.ts` + `chess3d.ts` | les Échecs (21/11) : les règles (coups permis, échec, mat, roque, prise en passant) et le tirage des exercices — testés ; l'échiquier et les pièces Staunton tournées |
| `pottery.ts` + `pottery3d.ts` · `sand.ts` + `beach3d.ts` · `fishtank.ts` + `aquarium3d.ts` | la Poterie, le Château de sable, l'Aquarium : la logique (testée) et la scène |
| `facts.ts` | la mémoire d'Apprendre : celle des calculs du Potager (aides, révisions espacées, « presque », une mémoire par fille et la récolte répartie entre ses tables depuis le 28/11) et, depuis le 27/10, les séries sans remise de l'Horloge, du Tour du Monde, des Lettres et du Marché (`recall(jeu)`, `ferme:memoire:<jeu>` ; un raté revient trois questions plus loin) — testé |
| `plants.ts` | les dix plantes illustrées du Potager |
| `cosmos.ts` · `rocket3d.ts` | le système solaire de l'Espace (rendu HDR à part) et sa fusée |
| `winter.ts` | le paysage d'hiver de la Tour de Glace, l'heure qui suit la hauteur |
| `pinball.ts` | la physique du Flipper (pas fixe 1/480 s, pilote automatique) — testé |
| `mikado.ts` + `mikadophys.ts` · `mikado3d.ts` | le Mikado : les niveaux, le faisceau, qui touche qui et qui est sur qui, le jugement (propre, frisson, raté) — testé ; les baguettes en cannon-es (contacts « gélules », mise en équilibre, prise par contrainte : `PIEGES.md`) — testé ; les baguettes peintes, la table, la boîte |
| `barn3d.ts` · `train3d.ts` | la grange et sa chorale (le Chœur) ; le petit train (Suites logiques) |
| `jigsaw.ts` | les découpes du Puzzle — testé |
| `hama3d.ts` · `perles.ts` · `bijoux3d.ts` | perles à repasser (plaque, fusion, fer) ; leurs dessins, manches et créations — testé ; les perles des Bijoux |
| `money3d.ts` | les pièces et billets du Marché |
| `cake3d.ts` | le gâteau de la Cuisine (étages, nappage, bouchée — testé) |
| `satchel3d.ts` | le cartable de Mon cartable (paillettes réversibles) |
| `monuments3d.ts` | les huit monuments en pièces à poser |
| `plush.ts` + `plush3d.ts` · `vivant.ts` | un dessin gonflé en peluche — testé ; ce que Claude dit de l'animal dessiné |
| `salon.ts` + `salon3d.ts` · `hair.ts` + `hair3d.ts` · `braid3d.ts` · `bust3d.ts` · `salonobj3d.ts` | le Salon de coiffure : ses recettes et ce qu'on garde — testé ; la scène et les gestes ; la physique des mèches — testée — et leur rendu en fils ; la tresse — testée ; le buste (VRM) ; la brosse et les nœuds |
| `dominos.ts` · `dominoschute.ts` · `dominos3d.ts` | la Cascade de Dominos : la cascade debout (tracé, bouts de ligne, motifs, gomme, clochettes, annuler), la cascade de départ et la sauvegarde — testée ; la chute scriptée, sans physique (chaque domino tourne sur son arête avant et s'appuie sur le suivant par la géométrie ; toutes les têtes poussées ensemble ; un trou d'un domino franchi ; l'angle ne dépend que du temps : la même chute à toute cadence) — testée ; la table, les dominos en instances, les clochettes d'or, les fanions, les bêtes |
| `drawguess.ts` | le devineur de Devine mon dessin (fiche imposée, revérifiée) — testé |
| `atelierdb.ts` | l'IndexedDB de l'Atelier (dessins, coloriages) |
| `pinceaux.ts` | les dix pinceaux de l'Atelier (sortis de `coloring.ts` le 26/11, au pixel près), partagés avec le Courrier — testé |
| `saisie.ts` · `clavier.ts` | le texte et son curseur en caractères VUS (un émoji composé s'efface d'un coup) — testé ; notre clavier AZERTY et sa grille d'émojis (jamais celui d'Android) — testé |
| `vocal.ts` | la voix GARDÉE du Courrier (MediaRecorder, 30 s ; coupée par la pause, elle est gardée ; le micro toujours rendu) — au contraire de `mic.ts`, qui ne garde rien — testé |
| `courrier.ts` + `courrierdb.ts` · `boites3d.ts` | le Courrier : une lettre et ses états (brouillon, cachetée, postée, ouverte, gardée), ses objets (textes, autocollants, voix, et depuis le 4/12 les créations collées, 4 au plus : une copie de la photo), la file de la boîte, le raccourci, les doigts sur un objet — testé ; le contrat du coffre et le coffre IndexedDB `ferme-courrier` (une fiche par lettre, une écriture refusée n'annonce rien ; celui des bots) — testé ; les deux boîtes aux lettres dans la ferme, et leur nuage barré sans réseau |
| `courrierfil.ts` · `courrierenligne.ts` | le Courrier en ligne (26/11) : la forme d'une lettre entre l'app et le Worker, lue des deux côtés (aucun import) — testé ; le coffre sur Cloudflare : le brouillon gardé aussi sur l'appareil, les fichiers d'abord puis la lettre, les fichiers à la demande (`completer`), une `version` qui avance, le nuage (`horsLigne`), la tablette versée en ligne une fois (`ferme:courrier:migre`) ; pas d'autre relecture régulière que celle du facteur — testé |
| `facteur.ts` | le facteur (2/12, le père : jouer en même temps sur deux appareils) : toutes les 15 s, l'app ouverte demande les lettres postées pas encore ouvertes (`/api/courrier/arrivees`, sans contenu) ; une nouvelle → la carte de `components/Facteur.tsx` par-dessus n'importe quel jeu, et le drapeau du Courrier se lève. Rien au premier passage (repère), rien sur l'appareil qui a posté (`posteeIci`), rien app cachée, en pause ou sous le minuteur (la pause de l'écran de fin n'en est pas une, `enPause`). La carte touchée ouvre le Courrier chez la destinataire (`demander`) — testé |
| `fps.ts` | la sonde `?fps` pour la tablette |

**Les imagiers sont en PHOTOS, et rien qu'en photos** (12/09) : 324 sujets
depuis le 29/10 (Joyce : « toujours les mêmes mots »), plus les 29 déchets
du Tri (thème `dechets`, ni dans le Memory ni dans Devine mon dessin),
dans `public/assets/photos/*.jpg` (animaux : iNaturalist ; l'espace : NASA ;
le reste : Wikimedia Commons), carrés de 512 px, crédités dans
`photos/CREDITS.json` et `public/assets/CREDITS.md` (licences CC BY-NC
acceptées : app privée, sans usage commercial). La liste fait foi dans
`core/imagier.ts` ; `photoImg(nom, px)` dans `sprites.ts`. Ajouter un mot :
sa ligne dans `imagier.ts` ET dans `MORE` du script (`i:` taxon latin, `c:`
catégorie Commons, `n:` recherche NASA), `node scripts/import-photos.mjs
candidats <id>`, **regarder** la planche-contact, écrire `photos.picks.json`,
puis `… garder`.

**Règle du père : jamais deux styles.** Ce qui est PION ou DÉCOR est fait des
personnages 3D de la ferme (`critters.ts`), rendus en images par
`portraits.ts` pour les jeux en DOM (`critterPortraits`, `portraitImg`). La
petite fille d'Habille-toi suit la même règle (`dollPortraits` sur l'accueil,
l'écran de fin, les tampons de l'Atelier). Plus aucune planche 2D : Kenney
reste la source des modèles 3D (kits food, holiday, space, nature) et des
bruitages (`import-assets.mjs`, fichiers triés commités). Pas d'emoji dans
les jeux — sauf ceux que les filles écrivent et collent dans le Courrier
(choix du père, 25/11).

**Une illustration se commande, elle ne se dessine pas** (23/09) : refus nets
des modèles Kenney vus de près et des dessins SVG faits main. Ce qui marche :
une **planche générée d'un coup avec Canva** dans UN style (les plantes, puis
les fruits du Ninja avec la planche des plantes en image de référence),
découpée en WebP (texte de commande dans `CREDITS.md`). Canva ne télécharge
pas depuis la session : le père dépose le PNG dans son Google Drive, un
sous-agent le récupère par le connecteur Drive.

**La fluidité sur la tablette passe avant le réalisme** : un personnage lourd
(la princesse VRM, partie le 6/10) se mesure avec `?fps` AVANT d'être adopté.
Avant toute nouvelle direction visuelle : **des maquettes au format de la
tablette, montrées AVANT de coder**. Un jeu en vraie 3D ne redescend pas en
2D, sauf quand le père le demande.

---

## Le contrat d'un jeu

Volontairement minimal, c'est la force du projet :

```ts
export const monJeu: GameDef = {
  id: 'monJeu', name: 'Mon Jeu', icon: '🎯', sq: 'sq-sky',
  cat: 'action',   // reflexion | memoire | action | creatif
  music: 'fair',   // optionnel : thème de core/music.ts
  subtitle: '…',
  hand: root => …, // le geste à montrer maintenant, ou null
  mount(ctx) { /* … */ return () => { /* cleanup IDEMPOTENT */ } }
}
```
Puis **sa fiche dans `src/games/index.ts`** : `lazy({ id, name, icon, sq, cat,
subtitle, … }, () => import('./monJeu').then(m => m.monJeu))`, la fiche
recopiée à l'identique du `GameDef` sans `mount` ni `hand` (`GameMeta` ;
`src/games/index.test.ts` vérifie chaque champ), ajoutée à GAMES et à un
univers de WORLDS. L'accueil et les écrans d'ouverture ne lisent que la
fiche ; le code du jeu se charge à son ouverture (7/12), préchargé pendant
le zoom de l'affiche. Un jeu **archivé** (le Flipper, Soleil) garde tout son
code : il n'a plus de fiche là, et son scénario est dans `ARCHIVED` de
`scripts/play.mjs`.

**`ctx`** (fourni par `GameHost`) : `root`, `tier`, `byTier(e,m,x)`, `duo`,
`ops`, `variant`, `finish()`, `toast()`, `say()`, et les **timers de partie**
`after(ms,fn)` / `every(ms,fn)` / `cancel(id)` / `alive()` (annulés au
démontage, suspendus en pause — jamais `setTimeout` pour piloter un jeu).
Personne n'est nommé : les messages de fin tutoient (« vous » à deux) et ne
citent jamais de prénom. `finish({ outroMs })` : le jeu reste monté ce
temps-là (ralenti, chute, caméra) avant le score. La **pause** est globale
(`session.ts` : onglet caché, minuteur parental, bouton pause) ; `createStage`
fige sa boucle dessus tout seul.

**L'ouverture d'un jeu** (`GameHost`, sans un mot à lire) :
- **personne ne redemande qui joue** (7/12) : la fille choisie sur l'accueil
  est `ctx.who` ; le niveau, la variante, les opérations et les tables sont
  retenus POUR ELLE (`ferme:niveau:<id>:<qui>`…, repli sur la clé commune
  d'avant, `readPref` / `writePref`) ;
- **la difficulté** : fleur (`easy`), éclair (`med`), flamme (`exp`), petit nom
  dessous (Facile · Moyen · Difficile), le dernier retenu et bordé. Depuis le 30/09, tout est décalé d'un cran : la fleur joue l'ancien
  normal, la flamme est plus dure que tout ce qui existait — jamais de retour
  aux valeurs de l'ancienne fleur ;
- `noTier` : pas de niveau, le jeu démarre (ou une flèche après « seule / à
  deux ») ;
- `ops: true` (le Potager) : d'abord les étiquettes + − × ÷, plusieurs à la
  fois, le + par défaut, retenues (`ferme:ops:<id>`), `ctx.ops` ;
- `tables: true` (le Potager, 28/11) : sous les étiquettes dix pastilles 1
  à 10 (`ctx.tables`) ;
- `duo: true` (Ninja) : « seule / à deux », `ctx.duo` = deux sœurs EN
  ÉQUIPE sur la même tablette, un seul score, jamais qui a fait quoi ;
- `variants` (la Cuisine : pizza ou gâteau ; le Memory : son thème) : de
  grandes images à la place de la flèche, `ctx.variant`, la dernière retenue
  (`ferme:variante:<id>`) ; le bouton de la barre et « Changer » à la fin
  rouvrent le choix. Un jeu à variantes ET à niveaux (le Memory, 29/10) :
  le thème, puis le niveau (sa vignette au-dessus ramène aux thèmes) ;
  « Niveau » va droit aux niveaux.

**La coquille en jeu** : `body.playing` met tout en **plein écran**, la barre
ronde (maison, niveau, son, pause, rejouer) flotte par-dessus sans texte, le
titre est un carton de 1,5 s. Un voile d'arène reste à `z-index` 7 au plus
(la barre est à 10 depuis le 7/12 : la maison reste touchable au-dessus du
choix du niveau, à 8, du chargement et de la pause, à 9 ; pause et rejouer
n'y sont qu'une fois le niveau choisi ; l'écran de fin, à 10 lui aussi mais
après elle, la couvre). L'écran de fin : Rejouer, **Niveau** et Menu ; une
cérémonie par note (3 étoiles = fête, 1 = « Encore ! » sans confetti, Créer
sans étoiles) ; la petite fille d'Habille-toi saute de joie ou fait coucou.
Une exception dans un jeu (timer, geste, promesse) ouvre l'écran **« Oups »**
(Réessayer, Menu) : le jeu est démonté, la musique et la voix se taisent, la
cause part dans la console préfixée du nom du jeu (`[potager] erreur : …`),
jamais à l'écran. Le « ResizeObserver loop… » de Chromium n'en est pas une.

**Chaque bouton de mode ou d'outil porte son petit nom dessous** (30/09) :
`<span class="tool-item">bouton<i class="tool-cap">Nom</i></span>` — la
pastille s'allume seule quand le bouton a `.sel` ou `.on`. Le symbole reste
le repère (une enfant de 6 ans ne lit pas).

**L'accueil « Chez elle »** (7/12, choisi par le père sur maquettes ;
`components/Home.tsx`, `styles/accueil.css`, conception dans
`docs/superpowers/specs/2026-12-07-accueil-chez-elle-design.md`) :
« Qui joue ? » (deux grands portraits, `.qui-card`) au démarrage et après
plus de 10 min cachée ; puis CHEZ ELLE : son portrait (`.hm-me`, ramène à
« Qui joue ? »), sa boîte aux lettres (`.hm-boite` : le Courrier, hors
univers, `HORS_UNIVERS` ; drapeau levé et pastille quand une lettre l'attend),
ses 3 derniers jeux en grandes affiches avec SES étoiles, trois portes
(`.hm-porte`). Un univers : un carrousel de grandes **AFFICHES** en défilement
natif `scroll-snap` souple (`proximity` depuis le 7/12, gardé par le père le
9/12 : il suit le doigt et peut s'arrêter entre deux affiches ; l'affiche la
plus proche du centre est celle « du centre ») ; une voisine touchée, ou les
flèches ‹ ›, la font venir au centre, celle du centre lance le jeu ; la
rangée des vignettes (`.wr-badge`), l'index. Pendant le défilement, rien ne
passe par React (les centres sont mesurés une fois, les classes posées à la
main). Après un jeu, on revient chez elle. Les affiches :
le jeu en train de se jouer (`public/assets/affiches/<id>.webp`, 4:3, prises
par `scripts/posters.mjs` avec une mise en scène par jeu, `STAGE`). Un nouveau jeu
arrive avec **sa vignette** (`BADGE[id]` de `badges.ts`, `viewBox 0 0 48 48`,
formes pleines : carton titre, chargement), **son affiche**
(`ONLY=<id> node scripts/posters.mjs`, puis REGARDER l'image) et **sa main**
(`hand`) : une fonction qui rend le geste à montrer selon la phase, ou `null`
quand le jeu n'attend rien. Ses cibles : un élément (`visible(root, sel)`), un
point d'écran (`toScreen` en 3D) ou une fraction de l'arène ; gestes `tap`,
`drag`, `slice`, `trace`, `taps`, `hold` (garder le doigt posé), `tilt`
(pencher la tablette), `pinch` (deux doigts qui tournent et agrandissent) et
`choose` (« l'un de ceux-là », sans
appuyer : **jamais la réponse dans Apprendre**). Elle vient à la première
partie, puis après 7 s sans toucher (15 s dans Créer) ; un toucher la chasse ;
`handNow()` la fait venir tout de suite quand le jeu attend un geste NOUVEAU.

**La sauvegarde** (`save.ts`) garde la fille qui joue (`qui`), SES meilleures
notes (`bestBy`), ses 3 derniers jeux (`recents`), ainsi que les réglages
partagés de la famille (look de la petite fille, collier et pendentif des
Bijoux, vitrine des créations, voix enregistrées, minuteur). Les créations
« par fille » (la Ferme à construire, Mon cartable, les Monuments, la Poterie,
le Château de sable, l'Aquarium, le Salon de coiffure, la Cascade de Dominos —
ouvertes directement chez la fille choisie sur l'accueil depuis le 7/12) passent
par `core/mine.ts`, sous les clés `ferme:<jeu>:<qui>` —
**ne jamais changer ces clés**, ni `owner` (la clé de l'Atelier). Les
images coûteuses à rendre (le pré de l'accueil, les portraits, les pièces,
les pages à colorier) sont gardées sur le disque (`diskcache.ts`).

---

## Faire un jeu

**Un jeu d'adresse part de `core/arcade.ts`** (score, vies, combo, rampe par
performance, timers simulés `game.after`, HUD en icônes, `game.flash()`,
`game.end()` avec `outroMs` ; le combo pilote `setMusicIntensity()` : à 3, 6
et 10 d'affilée la musique gagne une couche) et de `core/sfx.ts` pour les
gestes (`sfx('slice')`, `preloadSfx`). **Un animal qui « parle » prend sa vraie
voix** (`cry('vache')`, dix cris enregistrés choisis par le père), jamais un
`tone()`. Modèles : `icetower.ts` (3D, physique cannon-es) et `ninja.ts` (2D,
un canvas).

**Un jeu 3D part de `core/three3d.ts`** : `createStage()` (antialias,
`pixelRatio` plafonné, ACES, ombres douces, lumières, brouillard), `fixedStep()`
pour la physique, `loadThree()` / `loadPhysics()` + `loader(arena, gameId)`
pour le chargement à la demande, `stage.dispose()` pour le nettoyage GPU
(`stage.keep(tex)` pour les textures hors scène), `stage.timeScale` pour les
ralentis. Puis `core/scene3d.ts`. **La qualité s'adapte seule** dans la boucle
de `createStage` (plus de 30 ms par image → un cran toutes les 1,5 s : densité,
matériaux de luxe, ombres ; moins de 17 ms → elle remonte, jamais jusqu'à un
niveau trop lent) ; ni les 2 premières secondes, ni `?hq`, ni les bots ne sont
mesurés. Un travail PRÉVU qui ralentit se signale par `stage.settle()`. Un jeu
à rendu propre (l'Espace) se branche sur `stage.render` et `stage.onResize`.
Physique rigide : `loadPhysics()`, `fixedStep` autour de `world.step`, corps
figé avec `mass = 0` ; physique sur mesure et testée quand c'est plus sûr (le
Flipper).

**Un jeu Apprendre en 3D sans arcade** : `geo.ts` (globe NASA, données Natural
Earth/IGN dans `public/assets/geo/`, voix = noms de lieux uniquement).

---

## Pièges déjà payés 🪤 → `PIEGES.md`

Une soixantaine de bugs vécus, leur cause et leur parade. **Avant de toucher à
un domaine, lire sa ligne** — 3D et GPU, physique, toucher (deux doigts, glissé
sur `window`, plein écran, tiroir qui avale le doigt, voile au-dessus de la
barre), voix et sons, bots, scripts, PWA, imagiers. Et en ajouter une ligne
quand on en paie un nouveau.

---

## Méthode de travail

1. `npm run build` (inclut `tsc -b`, **strict**) · `npm run lint` · `npm test`.
2. **Toujours vérifier dans un vrai navigateur** avec Playwright :
   `nohup npx vite preview --port 4188 --strictPort &`, puis un script
   `.tmp/verify-<sujet>.mjs`, ses captures à côté. Chromium :
   `/opt/pw-browsers/chromium`.
   Pour la 3D : `args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']`.
3. **Regarder les captures d'écran.** Ne jamais conclure « ça marche » sur des
   logs : les trois pires bugs de la 3D étaient invisibles dans la console.
4. **Avant chaque envoi sur `main`, dans la session** : le smoke ouvre TOUS les
   jeux (`npm run test:smoke`, chaque variante comprise), puis **seuls les
   bots des jeux touchés** jouent (`node scripts/touched.mjs origin/main` dit
   lesquels : un fichier d'un jeu, un module qui ne sert qu'à lui — sa table
   `OWN` — ou un scénario modifié de `play.mjs` ; un module commun → aucun
   bot). L'un ou l'autre en échec = pas d'envoi. `npm run test:play` : un bot
   par jeu jusqu'à son écran de fin (`BOTS=poste,potager` pour quelques-uns,
   `PORT=…` à côté d'un autre serveur). Un nouveau jeu arrive avec son bot, son
   accroche `window.__xx` (posée seulement si `window.__BOT`) et sa ligne dans
   `OWN`. Le smoke, les bots et les affiches tournent **muets** : Chromium
   lancé avec `--mute-audio`, et pas de voix lue (`voice.ts` se tait sous
   `__BOT`, le smoke neutralise la synthèse).
5. **Les fichiers jetables vont dans `.tmp/`** (scripts de vérification,
   captures, sorties d'essai) : le dossier n'est jamais commité (`.gitignore`)
   et ESLint l'ignore. Les supprimer par leur nom une fois finis, sans
   demander ; jamais tout le dossier, une autre session peut s'en servir.
6. Sur la vraie tablette, `?fps` dans l'adresse allume la sonde (reste
   allumée, `?fps=0` l'éteint) : mesurer AVANT de toucher aux ombres, au
   `pixelRatio` ou aux particules.
7. **L'économie** (2/10) : un seul agent à la fois quand il ouvre un
   navigateur (la 3D logicielle sature 4 cœurs) ; 3 ou 4 captures bien
   choisies ; un seul passage du bot du jeu touché pendant le travail ; le
   smoke complet et les bots des jeux touchés UNE fois, avant l'envoi ; une
   mise en ligne par lot ; lire `PIEGES.md` par domaine et les gros fichiers
   par morceaux.

## Git & déploiement

- **Hébergé sur Cloudflare** depuis le 9/10 : le Worker `girlz-games` du compte
  `tld83`, https://girlz-games.tld83.workers.dev — **toute l'app derrière un
  code d'accès**. Procédures du compte (token, secrets, erreurs connues) :
  skill `.claude/skills/cloudflare-deploy`.
- Repo `keryprophez/girlz-games`, **privé** : ses minutes de CI comptent dans
  le quota commun du compte (2 000 par mois) — d'où la CI légère.
- **`main` est la branche par défaut ET la seule qui publie** (`deploy.yml`
  sur un push de `main`, sauf docs seules). Développer sur une branche de
  travail. Livraison :
  ```bash
  git fetch origin && git merge origin/main
  npm run build && npm run test:smoke   # tous les jeux s'ouvrent
  node scripts/touched.mjs origin/main  # dit les bots des jeux touchés…
  BOTS=<ceux-là> npm run test:play      # …qui jouent jusqu'à leur fin
  git push -u origin <branche-de-travail>
  git checkout main && git merge --ff-only <branche> && git push origin main
  git checkout <branche>
  ```
- CI : `npm ci` → `npm run lint` → `npm test` → `npm run build` (tsc de l'app
  ET du Worker) → les migrations D1 du Courrier (`worker/migrations/`, une
  qui échoue arrête tout) → `wrangler deploy`. Un seul secret GitHub :
  `CLOUDFLARE_API_TOKEN` (le jeton `girlz-game` : Workers Scripts, Account
  Settings, Memberships, et depuis le Courrier en ligne D1 · Edit et Workers
  R2 Storage · Edit). Run annulé ou échec réseau : `workflow_dispatch`.
- **La base du Courrier** : D1 et R2 `girlz-games-courrier`, liaisons `DB` et
  `COURRIER` de `wrangler.jsonc` (l'id de la base n'est pas un secret).
- **Les secrets du Worker** se posent dans le tableau de bord Cloudflare
  (Workers & Pages → `girlz-games` → Settings → Variables and secrets, type
  Secret), jamais dans le dépôt : `ACCESS_CODE` (le code de la famille),
  `ACCESS_SIGNING_SECRET` (32 caractères aléatoires au moins ; absent = app
  fermée), `ANTHROPIC_API_KEY` (absente = le cadenas de Devine mon dessin).
  Variable facultative : `ACCESS_MAX_AGE_DAYS` (400 par défaut).
- En local : `npm run build && npm run worker:dev` sert le vrai Worker (port
  8787, secrets dans `.dev.vars`, ignoré par git ; `--var DEV_SKIP_ACCESS:1`
  saute le portail). Sa base du Courrier se crée une fois :
  `npx wrangler d1 migrations apply girlz-games-courrier --local` (même
  `--persist-to` que `wrangler dev` s'il en a un). Le smoke et les bots
  tournent sous `vite preview`, sans portail ni Worker : le Courrier y est
  hors ligne (nuage), ses bots gardent le coffre de l'appareil ; l'album
  des créations aussi (`window.__album`, posé dès le chargement ;
  `__ALBUM_EN_LIGNE` le remet en ligne).
