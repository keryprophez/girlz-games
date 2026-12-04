# Les créations en ligne et dans le Courrier — conception

Statut : **validée par le père**, la règle 3 élargie aux photos des créations (§ 2) comprise. **Codée** (plan `docs/superpowers/plans/2026-12-04-courrier-creations.md`, les deux lots) ; en ligne à l'envoi sur `main`, sur l'accord du père.
Prolonge `2026-11-25-courrier-design.md` (le jeu) et
`2026-11-26-courrier-en-ligne-design.md` (le coffre en ligne).

**[décidé]** = dit par le père ; **[proposé]** = mon choix, validé avec ce document.

---

## 1. L'intention

Une fille colle dans sa lettre **une image lisible d'une de ses créations** —
sa ferme, sa coiffure, son château… — et sa sœur la voit en ouvrant la lettre
[décidé]. Les photos de ses créations sont **gardées en ligne, indépendantes
de l'appareil** : sur le PC, Joyce colle la photo de la ferme qu'elle a faite
sur la tablette [décidé]. **Seulement les photos** : la création elle-même
(pour la continuer) reste sur l'appareil où elle a été faite [décidé].

L'idée vient du lot d'un autre agent (Gemini, `UPDATE NEON 03.12.md`) ; elle
est refaite ici (§ 3).

### Objectifs
1. Chaque photo d'une création part en ligne dès qu'elle est prise.
2. Dans « Coller », SES créations à elle, venues de la base, sur n'importe
   quel appareil, à poser sur la feuille comme un polaroïd.
3. Chez sa sœur : le polaroïd sur la feuille, et un toucher l'ouvre en grand,
   nette [décidé : « lisible »].
4. Le père les retrouve dans R2, à côté des dessins et des voix.

### Hors périmètre
- **Les créations elles-mêmes** (`ferme:<jeu>:<qui>`) : elles restent sur
  l'appareil [décidé]. Les cartes Jade / Joyce de chaque jeu de création
  gardent la photo de l'appareil (celle de la création qu'on y retrouve).
- **Les dessins de l'Atelier** : un seul dossier pour toute la famille
  (`owner`, `core/save.ts`), on ne sait pas qui a fait quel dessin [décidé].
- **Toute légende écrite** sur la photo : une enfant de 6 ans ne lit pas
  [décidé].
- Refaire la photo depuis le Courrier (§ 3) ; les navigateurs qui n'encodent
  pas le WebP (la tablette est un Chrome Android).

### Ce qui en ferait un échec
- Une photo floue ou minuscule chez la sœur.
- La création de sa sœur proposée à la place de la sienne.
- Une photo prise sur un appareil qui n'apparaît jamais sur l'autre.
- Une vieille photo (un appareil resté hors ligne) qui remplace la récente.
- Un jeu de création qui accroche en le quittant.
- Une lettre perdue parce qu'une photo n'a pas pu partir.
- Une clé `ferme:<jeu>:<qui>` ou `ferme:<jeu>:photo:<qui>` changée
  (`CLAUDE.md` : jamais).

---

## 2. Les contraintes

- **Règle 3, la troisième exception s'élargit** [décidé] : en plus des lettres
  du Courrier, **les photos des créations** (Ferme à construire, Mon cartable,
  Monuments, Poterie, Château de sable, Aquarium, Salon de coiffure) — prises
  par le jeu, jamais par l'appareil photo — sont gardées sur le compte
  Cloudflare `tld83` du père dès qu'elles sont prises, accessibles seulement à
  travers notre Worker, derrière le code d'accès. Rien d'autre des créations ne
  part. À écrire dans `CLAUDE.md` (règle 3, la ligne de `mine.ts`, celle du
  Courrier en ligne), `README.md` (le tableau de bord) et l'en-tête des
  fichiers du Worker. Le design du Courrier en ligne disait « les créations des
  autres jeux restent sur la tablette » : vrai pour les créations, plus pour
  leurs photos.
- **Le code d'accès** protège toutes les nouvelles routes ; seule l'app écrit
  (le contrôle d'`Origin` du Courrier).
- **Gratuit** : R2 10 Go, requêtes du Worker (100 000 par jour). Deux sœurs,
  sept jeux, huit monuments : au plus une trentaine de photos gardées.
- **Lisible** : l'écran fait 1280 × 800 px CSS (× 1,5). En grand, la photo
  occupe presque toute la hauteur, soit environ 1 000 pixels réels : il lui
  faut la pleine résolution du canvas (1 920 × 1 200 sur la tablette).
- **La qualité adaptative** (`core/three3d.ts`) peut avoir baissé le
  `pixelRatio` jusqu'à 0,75 quand le jeu rame : le canvas n'a plus alors que
  960 px de large. Les bots ne le voient pas (elle est coupée sous `__BOT`).
- **Fluidité** : les dix prises de photo ont lieu en quittant la création ou
  au début de sa fin de partie (`endGame`, `startOutro`), jamais en jouant.
  La lecture du canvas WebGL est synchrone, l'encodage et l'envoi peuvent
  finir après.
- **La petite photo ne bouge pas** : 400 px (360 en 4:3 pour les Monuments),
  dataURL WebP dans localStorage, sous `ferme:<jeu>:photo:<qui>[:<sous-clé>]`
  (`core/mine.ts`). La grande ne va PAS dans localStorage (environ 5 Mo pour
  toute l'app ; `core/backup.ts` prévient quand c'est plein).
- **Le Worker** : le type ET la signature de chaque fichier vérifiés, comme le
  PNG du dessin (415).
- **Une app pas encore à jour** (la mise à jour s'applique à l'accueil,
  `src/main.tsx`) refuse une lettre qui contient une création (`lireLettre`
  rejette un objet inconnu) : elle la verra après sa mise à jour [proposé :
  acceptable].
- **Tests sans réseau** : le Worker se teste sur une vraie D1 et un vrai R2
  locaux (`worker/banc.jsonc`) ; les bots jouent sous `vite preview`, sans
  Worker (le Courrier et les photos en ligne y sont hors ligne).
- **Rien à lire** : chaque bouton porte son petit nom (`tool-cap`).

---

## 3. Les approches

**La photo** :

| Approche | Pour | Contre |
|---|---|---|
| A. La petite photo de la carte (400 px) | rien à toucher dans les 7 jeux | floue dès qu'on l'agrandit ; pas de vue en grand |
| **B. Une grande photo en plus, prise au même moment — choisie par le père** | nette en grand chez la sœur | une ligne dans chacun des 7 jeux |
| C. Refaire la photo depuis le Courrier | toujours à jour | charger la 3D de chaque jeu dans le Courrier : trop lourd, écarté |

**Où elle vit** :

| Approche | Pour | Contre |
|---|---|---|
| Sur l'appareil seulement | rien de nouveau en ligne | sur le PC, pas les créations de la tablette : **refusé par le père** |
| **Les photos en ligne — choisi par le père** | les mêmes partout | la règle 3 s'élargit ; des routes au Worker |
| Les créations entières en ligne | continuer sa ferme sur le PC | sauvegardes des 7 jeux, conflits : **écarté par le père** |

**Comment, en ligne** [proposé] :

| Approche | Pour | Contre |
|---|---|---|
| **R2 seul, le même seau que le Courrier** | aucune table, aucune migration, aucune liaison ni jeton nouveaux ; la date de prise dans les métadonnées du fichier | le seau s'appelle `girlz-games-courrier` |
| Une table D1 + R2, comme les lettres | le père lit une liste dans la console | une migration pour une trentaine de lignes sans texte |
| Un nouveau seau R2 | un nom propre | le père crée le seau, une liaison, le jeton à revoir |

Le lot de Gemini (`src/core/creations.ts` dans l'archive) prenait A, sur
l'appareil seulement, avec une légende écrite, des noms de Monuments faux
(`pont`, `paques` au lieu de `goldengate`, `moai`) et l'Atelier compris :
seule l'idée est reprise.

---

## 4. La photo, sur l'appareil

- **Prise d'un seul rendu, la petite et la grande** [proposé] : `core/mine.ts`
  gagne une prise double (par exemple `box.snap(stage, who, sub?)`) qui rend la
  scène une fois, la copie dans deux canvas 2D, pose la petite par `setPhoto`
  (comme aujourd'hui), encode la grande en WebP (qualité 0,85), la range puis
  l'envoie (§ 5). Les 7 jeux remplacent leurs paires `snapScene` + `setPhoto`
  par cet appel (dix endroits : aquarium ×2, cartable, château ×2, coiffure,
  ferme à construire, monuments, poterie ×2). L'Aquarium garde son
  `stage.render = undefined` avant la prise.
- **Pleine résolution** [proposé] : pour la prise, la scène est rendue au
  `pixelRatio` le plus haut de l'appareil (1,5 au plus, comme `createStage`),
  même si la qualité adaptative l'a baissé, puis il est remis. Pas de
  réduction : 1 920 × 1 200 sur la tablette, les Monuments recadrés en 4:3
  (1 600 × 1 200).
- **Poids** : mesuré au premier jalon, sur les 7 jeux avec une création
  chargée ; les limites du Worker se fixent sur cette mesure.
- **Une création vide n'est pas proposée** [proposé] : aujourd'hui les sept
  jeux photographient aussi une scène vide (un aquarium ouvert puis quitté,
  un monument sans pièce, la scène vidée par la poubelle). Au moment de la
  photo, chaque jeu dit si sa création est vide ; vide, aucune grande photo
  n'est prise, et l'ancienne est effacée, ici et en ligne. La poubelle à deux
  touchers efface aussi la grande, dans les sept jeux (aujourd'hui seuls les
  Monuments effacent leur photo, `dropPhoto`). La petite photo des cartes
  garde son comportement d'aujourd'hui.
- **Où, sur l'appareil** [proposé] : une petite base IndexedDB à part,
  `ferme-creations`, une fiche par création : la petite et la grande en
  `Blob`, le moment de la prise, et si elle est déjà en ligne. Elle sert de
  boîte d'envoi (ce qui n'est pas encore parti) et de cache. Les clés
  existantes ne changent pas.

---

## 5. Les photos en ligne

- **Dans R2, le seau du Courrier** [proposé] : `creations/<qui>/<creation>/petite.webp`
  et `…/grande.webp`. `<creation>` : `construire`, `cartable`, `poterie`,
  `chateau`, `aquarium`, `coiffure`, ou `monuments-<id>` (`eiffel`,
  `pyramide`, `goldengate`, `pise`, `chateau`, `taj`, `bigben`, `moai`). La
  liste des créations permises est dans un fichier sans import, lu par l'app
  ET le Worker (comme `courrierfil.ts`), testé contre les jeux.
- **Le moment de la prise** voyage avec chaque fichier (métadonnée R2). **La
  plus récente gagne** : le Worker refuse une photo plus ancienne que celle
  qu'il garde (409) — un appareil resté hors ligne ne remplace pas la photo
  récente faite ailleurs [proposé].
- **Les routes** (derrière le code d'accès ; seule l'app écrit) :
  - `GET /api/creations/<qui>` : la liste de ses créations en ligne (laquelle,
    le moment de la prise, petite et grande présentes ou non), sans fichier ;
  - `PUT /api/creations/<qui>/<creation>/<petite|grande>` : un fichier, en
    `image/webp` ET avec la signature d'un vrai WebP (`RIFF` … `WEBP`), sinon
    415 ; trop lourd, 413 ; `qui` ou création inconnus, 404 ; plus ancien que
    l'actuel, 409 ;
  - `POST /api/creations/<qui>/<creation>/jeter` : la poubelle, avec son
    moment ; n'efface pas une photo prise après lui ;
  - `GET /api/creations/<qui>/<creation>/<petite|grande>` : le fichier, en
    flux.
- **L'envoi** [proposé] : juste après la prise, la petite puis la grande
  partent ; ratée (réseau, délai), la fiche reste « à envoyer ». La boîte
  d'envoi se vide à l'ouverture du Courrier et à la prise suivante. Chaque
  appel a son délai, comme dans `courrierenligne.ts`.
- **Les créations d'avant** [proposé] : la première fois, chaque appareil
  envoie les petites photos qu'il garde déjà (une marque dans localStorage,
  comme `ferme:courrier:migre`) ; sans grande, elles sont proposées en petit
  jusqu'à la prochaine visite de la création.
- **Le père** : les photos dans R2, sous `creations/` ; `README.md` le dit.

---

## 6. Dans le Courrier — écrire

- **Un cinquième onglet dans « Coller »**, après Photos : « Créations »
  (`tool-cap`), avec pour icône la photo de sa dernière création, ou un
  polaroïd vide quand elle n'en a pas [proposé ; maquettes 1 et 2].
- **La bande** : ses créations à elle (`l.de`, la fille qui écrit) : celles
  de la base, plus celles de l'appareil pas encore parties ; la plus récente
  des deux quand une création est des deux côtés. Dans l'ordre des jeux de
  Créer ; les Monuments, une tuile par monument [proposé]. Les tuiles
  montrent la PETITE photo, gardée en mémoire le temps de la partie ; coller
  va chercher la grande (la petite si elle n'en a pas) [proposé].
- **Hors ligne** (le nuage du Courrier) : seulement les créations de
  l'appareil.
- **Aucune création** : la bande montre les affiches des 7 jeux de création
  (les images de leurs tuiles sur l'accueil), pâlies et en gris ; les toucher
  ne colle rien (le petit son « non », comme un autocollant de trop) — elle
  reconnaît les jeux où en faire une [proposé ; maquette 2].
- **Coller** : les mêmes gestes que les autocollants (toucher = au milieu ;
  tirer = sous le doigt), une petite rotation au hasard. Puis déplacer,
  tourner, agrandir, jeter, Annuler : comme tout objet. **Coller fait une
  copie** : la photo devient un fichier de la lettre ; une lettre écrite garde
  l'image du jour même si la création change ensuite.
- **Le polaroïd** : cadre blanc, marge du bas plus large, ombre douce ; environ
  420 px de feuille de large à la taille 1 [proposé ; maquette 1].
- **Au plus 4 créations par lettre** [proposé], comme les 5 voix : au-delà, les
  tuiles pâlissent et disent « non ».
- Une lettre qui n'a qu'une création n'est pas vierge (`vierge` ne garde que
  les textes vides : rien à changer).

---

## 7. Dans le Courrier — lire

- Le polaroïd sur la feuille ; **un toucher l'ouvre en grand** : la photo aussi
  grande que l'écran le permet, dans son cadre, sur un voile ; un toucher
  n'importe où la referme [proposé ; maquettes 3 et 4]. Aucun texte.
- **La feuille mise à plat** (`aplatir` : l'enveloppe, les Souvenirs) dessine
  le polaroïd, cadre et image.
- **Une photo qui n'est pas venue** (réseau) : un cadre de polaroïd vide, comme
  une voix illisible se barre [proposé].

---

## 8. Une création dans une lettre : le fil et le Worker

- **`core/courrierfil.ts`** : un objet `{ k: 'creation', cle, x, y, s, r }` ;
  un fichier de lettre `creation-<8 car.>.webp` ; `nomFichier` le reconnaît ;
  `fichiersDe` le compte ; `MAX_CREATIONS = 4` (le même dans
  `core/courrier.ts`, un test le vérifie, comme `MAX_VOIX`).
- **`core/courrier.ts`** : `interface Creation extends Pose { k: 'creation';
  image: Blob; cle?: string }` dans `Objet`.
- **`worker/courrier.ts`** : un fichier `creation-*` n'est accepté qu'en
  `image/webp` avec la signature d'un vrai WebP (415), au poids mesuré (413),
  et suit les règles des autres fichiers de lettre (seulement pour un
  brouillon ; la lettre refusée si le fichier manque, 422).
- **`core/courrierenligne.ts`** : `pousser` envoie l'image comme une voix
  (une création qui a sa clé n'est jamais renvoyée) ; `versLettre` pose une
  image vide et `aCharger` ; `completer` va la chercher.
- **Pas de migration D1** : les objets d'une lettre sont du JSON. Le texte que
  le père lit (`texteDe`) ne change pas.

---

## 9. Deux lots, deux mises en ligne [proposé]

1. **Les photos en ligne** : la prise double, la création vide, la base
   `ferme-creations`, les routes `/api/creations`, l'envoi, les créations
   d'avant. Rien ne change à l'écran ; le père voit les photos arriver dans R2.
2. **Le Courrier** : l'onglet, le polaroïd, la vue en grand, la création dans
   une lettre (fil, Worker, coffre en ligne), `aplatir`.

---

## 10. Vérifier

- **Maquettes au format de la tablette (1280 × 800 × 1,5) montrées AVANT de
  coder** (`CLAUDE.md`), posées sur le vrai Courrier, les affiches des jeux
  tenant lieu de photos de créations, dans
  `docs/superpowers/specs/maquettes-creations/` : 1. l'onglet, sa bande et le
  polaroïd sur la feuille ; 2. aucune création encore ; 3. le polaroïd dans la
  lettre lue ; 4. la photo en grand.
- **Tests** : la liste des créations permises (chaque jeu de création y est) ;
  les routes `/api/creations` sur le banc local (vrai WebP accepté, faux 415,
  trop lourd 413, inconnu 404, plus ancien 409, jeter, liste) ; la boîte
  d'envoi (envoyée une fois, reprise après une panne, la plus récente gagne) ;
  `mine` (la grande rangée, remplacée, effacée avec la création, la création
  vide) ; `courrierfil` (une création dans une lettre, la limite de 4,
  `fichiersDe`) ; le Worker du Courrier (fichier `creation-*`) ;
  `courrierenligne` (envoyée une fois, `completer`).
- **Les bots** : celui du Courrier colle une création chez Jade et l'ouvre en
  grand chez Joyce (il pose d'abord une création sur l'appareil : sans Worker,
  hors ligne) ; ceux des 7 jeux de création (leurs fichiers changent) ; le
  smoke complet, avant chaque envoi.
- **Sur le vrai Worker** (`npm run worker:dev`) : une photo prise arrive dans
  R2 local ; sur un deuxième navigateur, elle apparaît dans l'onglet.
- **Mesures** : le temps de la prise (rendu en pleine résolution, copie,
  encodage) sur PC et sur la tablette, y compris quand la qualité adaptative
  a baissé ; quitter une création ne doit rien faire sentir. Le poids des
  photos.
- Captures regardées à 1280 × 800 : l'onglet, le polaroïd, la vue en grand,
  l'enveloppe.

---

## 11. Laissé au bâtisseur

- Les noms des modules (prise double, base `ferme-creations`, envoi).
- Ce que « vide » veut dire dans chacun des sept jeux.
- Les dimensions exactes du polaroïd et du voile ; la limite d'agrandissement
  d'une création qui n'a que la petite photo.
- La façon dont le bot pose sa création de départ.
- L'ordre des jeux dans la bande, s'il diffère de celui de Créer.
