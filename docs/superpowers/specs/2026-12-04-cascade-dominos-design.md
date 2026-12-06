# La Cascade de Dominos — conception

Statut : **validée par le père** sur les maquettes (`.maquette/dominos/`,
trois écrans : construire, la cascade, la fin) — « telle que sur les
maquettes », **avec le Courrier** (§ 2). Plan :
`docs/superpowers/plans/2026-12-04-cascade-dominos.md`.

**[décidé]** = dit ou validé par le père ; **[proposé]** = mon choix, à
corriger en lisant ce document ; **[mesuré]** = un chiffre relevé sur la
physique de la maquette (`chute.mjs`, `reglages.mjs`, `virages.mjs`).

---

## 1. L'intention

Un jeu de **Créer** : sur une grande table ronde en bois posée dans le pré,
la fille **trace du doigt une ligne de dominos**, y met des clochettes et un
animal de la ferme, puis **pousse le premier** et **regarde la vague** courir,
tourner, faire sonner les clochettes et bousculer l'animal, qui saute et crie.
Puis elle **relève tout** comme un film rembobiné, change un virage, et
recommence. C'est le plaisir de la construction patiente et de la chute
spectaculaire — le père veut des vrais jeux : la chute est de la **vraie
physique**, un trou dans la ligne l'arrête pour de bon.

L'idée vient du lot d'un autre agent (Gemini, `UPDATE NEON 03.12.md`) ; elle
est refaite ici, sans son coup de pouce (§ 4).

### Objectifs
1. Tracer une ligne de dominos en une seconde, d'un seul geste.
2. Une chute qui marche toujours quand la ligne est bien posée, et jamais
   truquée : ce qu'on voit tomber, c'est la physique.
3. Une cascade qui se suit à l'écran (la caméra accompagne la vague), qui
   s'entend (le bois, les clochettes, l'animal) et finit en fête.
4. Une création par fille, retrouvée à la réouverture, dont la photo part en
   ligne et se colle dans une lettre [décidé : « avec le Courrier »].

### Hors périmètre
- Les dominos en hauteur : rampes, escaliers, ponts, dominos empilés.
- Plusieurs tables, un plan qui défile, un zoom.
- Des défis, des niveaux, un score, une note : c'est **Créer** (règle 2).
- Envoyer la cascade elle-même : seule sa **photo** part (comme les sept
  autres créations), la cascade reste sur l'appareil.
- Le coup de pouce de Gemini (une poussée ajoutée à chaque domino) : la
  mesure montre qu'il ne sert à rien (§ 4).

### Ce qui en ferait un échec
- Une ligne bien posée (l'écart du tracé, un virage permis) qui s'arrête.
- Une vague qui saccade sur la tablette.
- Une cascade perdue à la réouverture, ou une photo de dominos couchés.
- Un mot à lire, un compteur, un emoji, une note.
- Une clé `ferme:dominos:<qui>` ou `ferme:dominos:photo:<qui>` changée après
  la mise en ligne (`CLAUDE.md` : jamais).

---

## 2. Les contraintes

- **Règle 3, la troisième exception s'élargit encore** [décidé : « avec le
  Courrier »] : la photo de la Cascade de Dominos rejoint les sept créations
  dont la photo part dans R2 (`creations/<qui>/dominos/<petite|grande>.webp`)
  et se colle dans une lettre. Rien d'autre ne part : la cascade reste sur
  l'appareil. `CLAUDE.md` (règle 3, la table du socle), `README.md` et
  `ROADMAP.md` le disent.
- **Règle 1** : rien ne s'accumule, aucune récompense ; les confettis de la
  fin sont la fête de la chute, pas une note.
- **Règle 2** : aucun mot à lire. Chaque outil a son symbole et son petit nom
  dessous (`tool-item` / `tool-cap`).
- **La tablette** (Galaxy Tab A9+, Adreno 619) : la vague doit rester fluide
  avec la table pleine ; mesure sur le PC ralenti, puis `?fps` sur la
  tablette par le père.
- **Les clés de la création** : `mine('dominos')` → `ferme:dominos:<qui>`,
  `ferme:dominos:photo:<qui>`, `ferme:dominos:qui`. Nouvelles ici ; une fois
  en ligne, on n'y touche plus.
- Les timers du jeu passent par `ctx.after` / `ctx.every` (la pause globale
  les fige) ; la physique par `fixedStep`.

---

## 3. L'écran (les maquettes)

```
 ┌───────────────────────────────────────────────────────────┐
 │ (barre ronde de la coquille)              [Jade]  Changer │
 │ [Tracer]                                  [poubelle]      │
 │ [Clochette]          ╭─────────────╮      Effacer         │
 │ [Animal]           ╭─  table ronde ─╮                     │
 │ [Motifs]           │  ▮▮▮▮▮╮  vache │                     │
 │ [Gomme]            ╰─  ▮▮▮▮╯ ───────╯                     │
 │ [Annuler]                                      ( Pousser )│
 │        [arc-en-ciel][●][●][●][●][●][●][●]                 │
 └───────────────────────────────────────────────────────────┘
```

À gauche la colonne des outils, en bas la palette, à droite « Changer »
(la carte de la fille) et « Effacer » (deux touchers), en bas à droite le
grand bouton vert **Pousser** [décidé, maquettes]. Le ciel `#BFE6F7`, l'herbe
`0x9BD26E`, la table de rayon 6,2 m bordée d'un boudin crème, les sept
couleurs de la maquette `#FF6B81 #FFA94D #FFD43B #5EC97B #4FB8E7 #B197FC
#F58FB8` et l'or des clochettes [décidé, maquettes].

---

## 4. Les manières de faire

| | Comment | Pour | Contre |
|---|---|---|---|
| **A. Vraie physique** (retenue) | cannon-es, un corps par domino, sans aide ; les dominos debout dorment et la vague les réveille | ce qu'on voit tomber est vrai : un trou arrête la vague, un virage trop serré aussi — on apprend en essayant | le coût de la physique sur la tablette (§ 7) |
| B. Chute écrite | chaque domino bascule sur une minuterie, l'ordre calculé d'après les distances | jamais d'échec, presque gratuit | une chute qui ne ment jamais n'apprend rien ; une ligne trouée tomberait quand même ; un animal « bousculé » sans contact |
| C. La physique de Gemini | cannon-es et une poussée ajoutée à chaque domino qui penche | tombe même mal posé | la mesure montre que la poussée ne sert à rien quand le frottement entre dominos est nul (§ 5), et elle se voit |

**A**, telle que la maquette de la cascade l'a montrée en vrai [décidé :
« telle que sur les maquettes »].

---

## 5. La physique [mesuré]

- Un domino : 0,92 m de haut, 0,44 de large, 0,15 d'épaisseur (demi-tailles
  du corps `(0,075 ; 0,46 ; 0,22)`), posé tous les **0,45 m** le long du tracé.
- **Frottement domino contre domino : 0.** À 0,05 déjà, deux dominos
  s'arc-boutent et la vague s'arrête (le premier essai de la maquette : zéro
  domino tombé). Domino contre table : 0,6. Rebond : 0.
- Gravité 22 (la chute plus vive qu'à 9,8, à l'échelle de la table), 12
  itérations du solveur.
- La poussée du premier : une vitesse de rotation de 4,5 autour de son axe
  long (`(sin a × 4,5 ; 0 ; −cos a × 4,5)` pour un domino tourné de `−a`
  autour de la verticale).
- **Les virages** passent jusqu'à un rayon de **0,6 m** aux écarts 0,35,
  0,42 et 0,5. Un virage plus serré peut casser la vague : c'est permis,
  c'est la physique.
- **Le coût** : 140 corps tous en mouvement = 7,21 ms par pas sur le PC.
  D'où le sommeil (§ 7).

---

## 6. Le jeu

### Construire
- **Tracer** (l'outil de départ) : le doigt glissé sur la table pose un
  domino tous les 0,45 m, tourné dans le sens du tracé ; la couleur suit la
  palette. Un toucher bref pose un seul domino [décidé, maquettes].
  [proposé] Un tracé qui commence à moins de 0,7 m du bout d'une ligne la
  **continue** (le premier domino posé est orienté depuis ce bout), et un
  toucher près d'un bout ajoute un domino à la ligne ; ailleurs, un domino
  seul fait face à la caméra. Aucun domino à moins de 0,32 m (centre à
  centre) d'un autre, ni à plus de 5,7 m du centre : la ligne saute
  l'obstacle et le bord. Un tracé croisant une ligne s'interrompt donc
  juste avant elle.
- **Deux doigts tournent la table** (`Spinner` de `core/touchcam.ts`, comme
  les Monuments) ; le doigt qui reste après deux ne fait rien (`Fingers`)
  [décidé, maquettes].
- **Clochette** [proposé] : un toucher sur un domino le change en domino
  d'or à clochette (un grelot sur le dessus), un autre toucher le rend à sa
  couleur. En tombant, chaque clochette joue la note suivante d'une gamme
  pentatonique qui monte puis redescend (`playNote('bell', …)` de
  `core/music.ts`) : n'importe quel ordre sonne juste, et la cascade fait une
  mélodie.
- **Animal** [proposé] : un tiroir des dix animaux de la ferme (leurs
  portraits, `critterPortraits`), le dernier choisi retenu ; un toucher sur
  la table pose l'animal choisi, face à la caméra. Six animaux au plus. Pour
  la physique, un corps fixe (un cylindre) : les dominos butent dessus.
  Touché par un domino qui tombe, il **saute** (un bond écrit, pas
  physique) et pousse **son vrai cri** (`cry()`), une seule fois par
  cascade.
- **Motifs** [proposé] : un tiroir de trois motifs (spirale, cœur, vague),
  dessinés en icônes ; un toucher sur la table pose le motif centré là,
  tourné face à la caméra, réduit s'il dépasse de la table ; les dominos qui
  tomberaient sur d'autres sont sautés. Chaque motif **tombe en entier**
  quand on pousse son premier domino : c'est un test (§ 9). Le cœur se sépare
  en deux en haut (un domino en pousse deux) et ses deux moitiés se
  rejoignent à la pointe.
- **Gomme** : le doigt frotté retire les dominos et les animaux sous lui
  (0,45 m autour) [décidé, maquettes].
- **Annuler** : défait le dernier geste (un tracé, un toucher, un motif, un
  frottement de gomme, une clochette, un animal) ; 30 gestes gardés
  [proposé]. « Effacer » (deux touchers) ne s'annule pas, comme dans les
  autres créations.
- **La palette** : l'arc-en-ciel (les sept couleurs à la suite, une par
  domino — la maquette) puis les sept couleurs [décidé, maquettes].
- **Le premier domino** : le premier posé de la création (s'il est effacé,
  le plus ancien qui reste) porte un petit fanion vert [proposé] : c'est
  celui que Pousser fait tomber.
- Plafond : **200 dominos** visés [proposé], tenu ou baissé par la mesure du
  plan (§ 7). Au plafond, le tracé ne pose plus rien et la palette se grise
  un instant — sans chiffre.

### Pousser
Le bouton **Pousser**, ou un toucher sur le premier domino, le fait basculer
dans le sens de sa ligne [décidé, maquettes]. Les outils s'éteignent pendant
la cascade [proposé].

- **La caméra suit la vague** [décidé, maquettes] : sa cible glisse vers le
  milieu des dominos en train de tomber (inclinés entre 10° et 80°), un peu
  plus près et plus bas que la vue de construction ; à la fin elle remonte
  sur toute la table.
- **Le son** : un « tac » de bois par domino qui touche (`impact` de
  `core/impact.ts`, la matière `bois`, la force d'après la vitesse), au plus
  un par 30 ms pour ne pas saturer [proposé] ; les clochettes ; les cris.
- **La fin** : quand plus rien ne bouge depuis 0,8 s (ou au bout de 90 s),
  la caméra remonte. Si tous les dominos sont tombés : confettis
  [proposé] ; sinon rien de triste, le bouton Relever s'allume.

### Relever
Le bouton **Relever** (à la place de Pousser, dès que la vague est partie)
remet les dominos debout **comme un film à l'envers** [décidé, maquettes] :
[proposé] chaque domino repart de sa pose couchée vers sa place debout, dans
l'ordre inverse de sa chute, en 2,5 s en tout (0,35 s chacun, en cascade) ;
puis la physique est jetée et la construction reprend. Toucher Relever
pendant la vague l'arrête et rembobine.

### La création de chacune
- Les cartes Jade / Joyce à l'ouverture, « Changer », la poubelle à deux
  touchers, la photo prise en quittant (`box.snap`, la petite et la grande) :
  tout passe par `core/mine.ts`, comme les sept autres [décidé].
- La sauvegarde est la cascade **debout**, jamais l'état de la chute ; elle
  s'écrit après chaque geste de construction. Forme [proposé] :
  `{ v: 1, d: [[x, z, a, c, g], …], a: [[animal, x, z, r], …] }` — position
  au centimètre, angle au millième, `c` l'indice de couleur (0 à 6), `g` = 1
  pour une clochette ; une forme inconnue ou abîmée se relit vide sans
  planter.
- La photo de la sortie montre les dominos **debout** : quitter pendant ou
  après la chute les remet debout d'un coup avant la prise.
- Vide au départ [décidé] ; une création sans domino ni animal est vide :
  pas de photo en ligne (`creationVide('dominos', …)`).
- Pas de musique de fond [proposé] : ce sont les clochettes qui chantent.

### La main
[proposé] Table vide : le geste `trace` sur la table. Cinq dominos posés et
jamais poussés : `tap` sur Pousser. Pendant la chute : rien. Vague finie :
`tap` sur Relever.

---

## 7. La fluidité

- **Les dominos dessinés d'un coup** : un `InstancedMesh` pour les dominos
  (une boîte aux arêtes arrondies), un pour les grelots [proposé].
- **Le sommeil** (`world.allowSleep`) : un domino debout dort jusqu'à ce
  qu'on le touche, un domino couché se rendort. Seuls ceux du front de vague
  coûtent ; à mesurer avec la table pleine.
- **La mesure, dans le plan** : la cascade la plus longue (le plafond) sur
  le PC avec le processeur ralenti ×4 ; le pas de physique moyen et le pire
  pendant la vague, le temps d'une image. Plafond tenu si le pire pas reste
  sous 4 ms ; sinon le plafond baisse. Puis `?fps` sur la tablette (la liste
  du père).
- La qualité adaptative de `createStage` reste active ; la prise de la photo
  passe par `stage.settle()` comme les autres.

---

## 8. Ce qu'on touche

- **Nouveau** : `src/core/dominos.ts` (la logique, sans three ni cannon :
  le tracé, les motifs, l'écart, la sauvegarde, l'ordre de chute, le
  rembobinage), `src/core/dominos3d.ts` (la table, les instances, le monde
  physique), `src/games/dominos.ts` (le jeu), leurs tests.
- **Le catalogue** : une ligne dans `GAMES` et dans l'univers Créer
  (`src/games/index.ts`), à la suite des créations.
- **La vignette** `BADGE.dominos` (`badges.ts`), **l'affiche**
  `public/assets/affiches/dominos.webp` (une mise en scène dans `STAGE` de
  `scripts/posters.mjs`, puis la regarder), **la main**.
- **Le bot** : `window.__dm` (posé sous `__BOT`), un scénario dans
  `scripts/play.mjs` (construire, pousser, attendre la fin, relever,
  quitter avec la photo), une ligne dans `OWN` de `scripts/touched.mjs`.
- **La huitième création** : `'dominos'` dans `CREATIONS`
  (`core/creationsfil.ts`, que le Worker lit aussi), dans `JEUX_CREATION`
  (`games/courrier-feuille.ts`, l'affiche de la bande vide), et son critère
  dans `creationVide` (`core/creationsvides.ts`).
- **La doc** : `CLAUDE.md` (règle 3 : huit créations ; la table du socle ;
  `mine.ts` « une création par fille »), `README.md`, `ROADMAP.md`,
  `public/assets/CREDITS.md` si un son ou un modèle s'ajoute.

---

## 9. Les tests

- `core/dominos.test.ts` : le tracé pose un domino tous les 0,45 m dans le
  sens du doigt ; rien à moins de 0,32 m d'un autre ni hors de la table ;
  un tracé près d'un bout continue la ligne ; le plafond ; la gomme ;
  l'annulation ; la sauvegarde relue à l'identique et une sauvegarde abîmée
  relue vide ; l'ordre inverse du rembobinage.
- **La physique, en vrai, dans Node** (cannon-es tourne sans navigateur) :
  une ligne droite, un virage de rayon 0,6 et **chacun des trois motifs**
  tombent jusqu'au dernier domino ; une ligne avec un trou de 1 m s'arrête
  au trou. Chronométrés, avec une limite.
- `creationsvides.test.ts` : la cascade vide, et pleine dès un domino ou un
  animal. Les tests du fil et du Worker énumèrent `CREATIONS` : ils
  couvrent la huitième sans changement.
- Le smoke ouvre le jeu ; son bot le joue jusqu'au bout ; trois ou quatre
  captures regardées (construire, la vague, la fin, Relever).

---

## 10. Laissé au constructeur

Les formes exactes des trois motifs (tant qu'ils tombent en entier et
tiennent sur la table), le bond de l'animal, la rondeur des arêtes, le
fanion, l'amorti de la caméra, les icônes des outils (reprises de la
maquette), l'ordre exact des notes de la gamme.
