# Le Tri des déchets — conception

Statut : **validée par le père** (« Oui, ces couleurs », après les trois
maquettes ci-dessous) : le déroulé et les quatre poubelles telles que
proposées. Plan : `docs/superpowers/plans/2026-12-05-tri-dechets.md`.

**[décidé]** = dit par le père ou par la commande ; **[proposé]** = mon choix,
validé avec les maquettes.

Maquettes (tablette 1280 × 800, vraie 3D rendue dans Chrome, photos d'essai) :
`maquettes-tri/1-jeu.jpg` (fleur : l'objet arrive, la main survole les
quatre), `maquettes-tri/2-dedans.jpg` (éclair : glissée sur le composteur),
`maquettes-tri/3-refus.jpg` (flamme : la colonne à verre refuse, le bac
jaune luit au 2ᵉ essai).

---

## 1. L'intention

Un jeu d'**Apprendre** (id `tri`) : des objets de tous les jours, en
**PHOTOS**, à jeter dans la bonne poubelle en 3D [décidé]. Les filles
apprennent les consignes de tri françaises d'aujourd'hui, celles qu'elles
voient à la maison et à l'école.

### Objectifs
1. Quatre poubelles qu'une enfant qui ne lit pas distingue d'un coup d'œil :
   une FORME et une couleur chacune, une pastille dessinée [décidé].
2. Un objet à la fois, en grand ; la voix dit son nom, rien d'autre [décidé].
3. Glisser la photo sur une poubelle, ou toucher la poubelle [proposé].
4. Une erreur ne coûte rien : on réessaie, et l'objet raté revient trois
   objets plus loin (`recall`) [décidé].

### Hors périmètre
- Ce qui va au magasin ou à la déchèterie (piles, ampoules, textile).
- Les objets dont la consigne varie selon la commune (§ 4).
- Toute couleur de poubelle « de votre commune » : le père a gardé celles
  proposées [décidé].

### Ce qui en ferait un échec
- Une consigne fausse, ou vraie seulement dans certaines communes.
- Une photo qu'une enfant de 6 ans ne reconnaît pas (la canette d'essai, vue
  de dessus et sombre : refusée par la session principale).
- Un mot à lire, une vie perdue, un chrono, un bonus de vitesse.
- La main qui montre la bonne poubelle.
- Des photos de déchets dans le Memory « Tout mélangé ».

---

## 2. Les contraintes

- **Apprendre** (`CLAUDE.md`) : aucune sanction (ni vies, ni chrono, ni bonus
  de vitesse) ; rien à lire ; `voice.ts` ne dit que le nom de l'objet
  (contenu pédagogique), jamais une consigne ; la main `choose`, jamais la
  réponse.
- **Les imagiers sont en photos** : chaque objet a sa ligne dans
  `core/imagier.ts` (thème `dechets`) et dans `MORE` de
  `scripts/import-photos.mjs` (catégorie Commons), passe par la planche-contact
  regardée, puis `garder` ; crédits dans `photos/CREDITS.json` et
  `public/assets/CREDITS.md`. Une photo claire de l'objet ENTIER.
- **Tablette** (Adreno 619) : la scène de la ferme d'un autre jeu (le
  Tracteur) plus quatre poubelles en géométrie simple ; la qualité adaptative
  de `createStage` fait le reste.
- **Jamais deux styles** : le décor est la ferme de `farm3d.ts` ; les
  poubelles sont en vraie 3D, dans les couleurs du décor.

---

## 3. Le déroulé [décidé, d'après les maquettes]

1. **Le décor** : la cour de la ferme (la grange, des pommiers, le
   poulailler, une meule, des tonneaux) ; quatre poubelles en rang devant :
   - le **bac jaune**, un bac roulant (emballages et papiers) ;
   - la **colonne à verre**, un igloo vert à trou rond ;
   - le **composteur**, une caisse en planches à couvercle ;
   - le **bac gris**, un bac roulant (ordures ménagères).
   Sur chacune une pastille dessinée, rien d'écrit : bouteille et carton ;
   bouteille et bocal ; trognon et feuille ; sac noué.
2. **Un objet à la fois** : sa photo sur une carte blanche, en grand,
   au-dessus des poubelles. La voix dit son nom avec l'article (« une
   canette ») ; toucher la carte ou son haut-parleur le redit.
3. **Le geste** : glisser la carte sur une poubelle (celle sous le doigt
   s'entrouvre) ; ou toucher une poubelle, et la carte y vole.
4. **Bonne poubelle** : elle s'ouvre et avale la carte avec SON bruit (le
   plastique, le tintement du verre, le bois, le bac qui claque), des
   étoiles, la pastille de la série se remplit.
5. **Mauvaise poubelle** : elle secoue la tête, la carte rebondit à sa place,
   on réessaie. Au 2ᵉ essai raté, la bonne poubelle luit (une aide). L'objet
   compte comme raté pour la mémoire et revient trois objets plus loin.
6. **Les niveaux** (§ 4) : fleur = 8 objets évidents, 2 par poubelle ;
   éclair = 10, avec des moins évidents ; flamme = 12, avec les pièges.
7. **La main** survole les quatre poubelles, sans en désigner une.
8. **La fin** : les poubelles sautent l'une après l'autre en claquant leur
   couvercle, une fleur pousse sur le composteur ; les étoiles comptent les
   objets triés du premier coup (comme l'Horloge : tout juste ou un raté = 3,
   jusqu'à trois ratés = 2, sinon 1).

---

## 4. Les consignes, vérifiées (décembre 2026)

- **Bac jaune** : tous les emballages, plastiques compris, et tous les
  papiers — ministère de la Transition écologique (« 6 idées reçues »,
  2/03/2026, et sa page « Tri des déchets ») ; Toulouse Métropole cite
  pots de yaourt, sachets, barquettes, capsules de café, tubes de dentifrice,
  et précise qu'un mug, une assiette ou une brosse à dents ne sont PAS des
  emballages.
- **Verre** : bouteilles, pots, bocaux ; jamais les verres à boire ni la
  vaisselle (Ville de Paris) → ordures ménagères.
- **Compost** : le tri à la source des biodéchets est généralisé depuis le
  1/01/2024 (ministère) ; épluchures, restes de fruits, coquilles d'œuf, marc
  de café, fleurs fanées, feuilles (ADEME).
- **Ordures ménagères** : ce qui n'est ni un emballage, ni du papier, ni du
  verre d'emballage, ni un biodéchet ; les mouchoirs usagés (ministère).
- **Couleurs** : l'harmonisation nationale des couvercles est un objectif ; le
  jaune des emballages est sûr, les autres varient encore (à Paris, le bac des
  ordures est vert). Le père garde : jaune, igloo vert, bois, gris [décidé].
- **Écartés, la consigne varie** : flacon de parfum, sachet de thé (agrafe),
  boîte à pizza, boîte d'œufs (jaune ou compost), restes de viande, ticket de
  caisse, papier cadeau, bouteille cassée.

### La table (29 objets) [proposé]

Niveau : 1 évident, 2 moins évident, 3 piège.

| Poubelle | Niveau 1 | Niveau 2 | Niveau 3 |
|---|---|---|---|
| jaune (12) | bouteille en plastique, canette, boîte de conserve, brique de lait, carton, journal | pot de yaourt, paquet de chips, barquette, enveloppe | tube de dentifrice, capsule de café |
| verre (4) | bouteille en verre, pot de confiture | bocal, petit pot | — |
| compost (7) | peau de banane, trognon de pomme, épluchures | coquille d'œuf, marc de café, fleurs fanées | feuilles mortes |
| gris (6) | couche, mouchoir | éponge | brosse à dents, verre à boire, assiette cassée |

### La série par niveau [proposé]

Un tirage par poubelle ET par niveau d'objet (`recall('tri').mix`, sans
remise, le raté d'avant en tête) :

| Niveau du jeu | jaune | verre | compost | gris | total |
|---|---|---|---|---|---|
| fleur | 2 du n1 | 2 du n1 | 2 du n1 | 2 du n1 | 8 |
| éclair | 2 du n2, 1 du n1 | 1 du n2, 1 du n1 | 2 du n2, 1 du n1 | 1 du n2, 1 du n1 | 10 |
| flamme | 2 du n3, 1 du n2 | 1 du n2, 1 du n1 | 1 du n3, 2 du n2 | 3 du n3, 1 du n2 | 12 |

Un test vérifie que chaque tas est assez grand, qu'aucune série ne répète un
objet, et que chaque objet existe en photo et est crédité.

---

## 5. Les approches

1. **La scène 3D de la ferme, des poubelles en 3D, la carte-photo en 3D**
   (retenue, maquettes validées) : le niveau des jeux 3D, le décor commun aux
   autres jeux de la ferme, la poubelle qui s'ouvre sous le doigt.
2. Un jeu en DOM, des poubelles en portraits 3D rendus en images (comme les
   pions des jeux DOM) : plus léger, mais sans couvercle qui s'ouvre ni
   poubelle qui secoue la tête ; en dessous du niveau demandé.
3. Un tapis roulant d'objets à trier à la volée : un rythme imposé, donc un
   chrono déguisé — contraire à Apprendre.

---

## 6. Les choix techniques [proposé]

- `core/tri.ts` : la table objet → poubelle et niveau, la composition des
  séries, les étoiles — pur, testé (`tri.test.ts`).
- `core/tri3d.ts` : les quatre poubelles (bacs roulants en `RoundedBox`
  effilé, igloo en `Lathe`, composteur en planches), leurs pastilles en
  canvas, `open(k)`, la carte-photo ; venu de la maquette
  (`.maquette/tri/poubelles3d.ts`).
- `games/tri.ts` : la scène, le geste (glissé suivi par `pointerId` sur
  `window`), la voix, la main, la fin ; un cadrage automatique qui garde les
  quatre poubelles et la carte dans l'écran (format tablette et portrait).
- Les sons : `sfx.ts` (échantillons Kenney) et `tone()` pour le verre.
- L'accroche du bot : `window.__tri` (`__tr` est celle du Tracteur), posée
  seulement sous `__BOT`.
- Le Memory « Tout mélangé » exclut le thème `dechets`.
- Le port de vérification : 4290 (4190 est bloqué par Chromium et Node).
