# Le Tri des déchets — plan d'exécution

> **Pour un agent :** sous-compétence superpowers:executing-plans (exécution dans la session). Les étapes se cochent (`- [ ]`).

**But :** le jeu d'Apprendre `tri` : une photo d'objet à jeter dans la bonne des quatre poubelles 3D, jusqu'à l'écran de fin.

**Architecture :** la logique pure et testée dans `core/tri.ts` (la table, les séries, les étoiles) ; les poubelles et la carte en 3D dans `core/tri3d.ts` (venues de la maquette `.maquette/tri/poubelles3d.ts`) ; le jeu dans `games/tri.ts` sur la ferme de `farm3d.ts`, comme le Tracteur et le Géoplan.

**Outils :** TypeScript strict, three.js par `loadThree()`, Vitest, Playwright (Chrome, `--use-angle=d3d11`).

**Conception :** `docs/superpowers/specs/2026-12-05-tri-dechets-design.md`.

## Contraintes communes

- Apprendre : ni vies, ni chrono, ni bonus de vitesse ; rien à lire ; la voix ne dit que « article + mot » de l'objet ; la main `choose` sur les quatre poubelles, jamais la bonne seule.
- Le raté : `memo.note(it, false)` puis `comeBack(queue, round)` ; la réussite du premier coup : `memo.note(it, true)`.
- Les classes CSS préfixées `tri-` ; le glissé écouté sur `window`, suivi par `pointerId` ; les timers par `ctx.after` / `ctx.every`, jamais `setTimeout`.
- L'accroche du bot : `window.__tri`, posée seulement si `window.__BOT`.
- Le verrou du navigateur (`mkdir C:/Users/thiba/TLD/.navigateur.lock`) pris et rendu dans la MÊME commande que ce qui s'en sert ; port 4290 ; chaque commande longue bornée par `timeout`.
- Chaque fichier commité porte son `@version` (`date "+%Y-%m-%d %H:%M"`) ; commits courts en français.

## Points à surveiller

1. Un second doigt pendant un glissé : ignoré, la carte suit le premier doigt seulement.
2. Une poubelle touchée pendant que la carte vole (ou pendant la fin) : ignorée, pas de double réponse.
3. La pause (onglet caché, minuteur) pendant un vol : tout reprend où il en était (timers de partie).
4. La tablette en portrait ou une fenêtre redimensionnée : les quatre poubelles et la carte restent entières dans l'écran.
5. Un objet raté à moins de trois objets de la fin : pas de retour (`comeBack` répond `false`), la série finit quand même.

---

### Tâche 1 : les photos et l'imagier

**Fichiers :**
- Modifier : `scripts/import-photos.mjs` (les lignes de `MORE`, déjà écrites ; le verre à boire a sa photo, `drinkingglass`, mot « verre à boire » : le `verre` de l'imagier est un bécher)
- Créer : `public/assets/photos/<id>.jpg` (par `garder`), `public/assets/photos/CREDITS.json` (par `garder`)
- Modifier : `public/assets/CREDITS.md`, `src/core/imagier.ts`, `src/games/memory.ts`
- Test : `src/core/imagier.test.ts`

**Interfaces :**
- Produit : le thème `'dechets'` de `Theme` ; 29 nouvelles photos dans `PIC` (`toothbrush` et `envelope`, déjà dans `MORE`, comprises).

- [ ] Attendre la fin de la collecte (`CAND=.photos-candidats-tri`), relancer pour les ids manquants (`candidats <ids>` garde l'index).
- [ ] REGARDER chaque rangée (une planche assemblée en image) : pour chaque objet, une photo claire de l'objet ENTIER, reconnaissable à 6 ans ; `un <id>` pour une rangée sans bonne photo.
- [ ] Écrire `photos.picks.json`, lancer `garder` sous le verrou (`CHROMIUM` = l'exécutable de Chrome), regarder les carrés de 512 px.
- [ ] Ajouter le thème `dechets` dans `imagier.ts` : une ligne `[id, article, mot, 0, 0]` par objet (ni orthographe, ni dessin).
- [ ] `memory.ts` : « Tout mélangé » tire dans `IMAGIER` sauf le thème `dechets`.
- [ ] `imagier.test.ts` : `it('les déchets ne sont ni à écrire ni à dessiner')` : `ofThemes(['dechets']).every(p => p.niveau === 0 && p.dessin === 0)`.
- [ ] `public/assets/CREDITS.md` : une section « Le Tri des déchets » (même forme que les autres imagiers).
- [ ] `npx vitest run src/core/imagier.test.ts` → PASS (chaque photo installée et créditée, chaque mot unique).
- [ ] Commit : « Tri : les photos des déchets dans l'imagier ».

### Tâche 2 : la logique (`core/tri.ts`)

**Fichiers :** Créer `src/core/tri.ts`, `src/core/tri.test.ts`.

**Interfaces :**
- Consomme : `PIC` (imagier), `Keyed`, `Item`, `Recall` (facts), `Tier` (types).
- Produit :
  - `type Flux = 'jaune' | 'verre' | 'compost' | 'gris'` ; `const FLUX: readonly Flux[]` dans cet ordre (de gauche à droite) ;
  - `interface Dechet extends Keyed { key: string /* id de l'imagier */; flux: Flux; niveau: 1 | 2 | 3 }` ; `const DECHETS: readonly Dechet[]` (la table de la conception § 4) ;
  - `const PLAN: Record<Tier, readonly { flux: Flux; niveau: 1 | 2 | 3; n: number }[]>` (la table « la série par niveau ») ;
  - `function serie(memo: Pick<Recall, 'mix'>, tier: Tier): Item<Dechet>[]` ;
  - `function etoiles(premiers: number, total: number): 1 | 2 | 3`.

- [ ] Écrire `tri.test.ts` :
  - `chaque déchet a sa photo` : `PIC[d.key]` défini pour tout `DECHETS` ; clés uniques ; comptes par flux 12 / 4 / 7 / 6 ;
  - `les consignes` : `yogurtpot`, `chipsbag`, `coffeepod`, `toothpaste`, `newspaper` → jaune ; `jamjar`, `babyjar` → verre ; `eggshell`, `coffeegrounds` → compost ; `drinkingglass`, `brokenplate`, `toothbrush`, `diaper` → gris ;
  - `le plan` : totaux 8 / 10 / 12 ; à la fleur 2 par flux et niveau 1 seulement ; chaque part a un tas d'au moins `n` objets ;
  - `la série` : avec `recall('tri', étagère en mémoire)`, pour chaque niveau, longueur 8 / 10 / 12, aucun objet deux fois, chaque objet du bon flux et du bon niveau ;
  - `les étoiles` : `etoiles(8, 8) = 3`, `etoiles(7, 8) = 3`, `etoiles(5, 8) = 2`, `etoiles(4, 8) = 1`.
- [ ] `npx vitest run src/core/tri.test.ts` → FAIL (module absent).
- [ ] Écrire `tri.ts` : `serie` = `memo.mix(PLAN[tier].map(p => ({ pool: DECHETS.filter(d => d.flux === p.flux && d.niveau === p.niveau), n: p.n })))` ; `etoiles` comme l'Horloge (≥ total − 1 → 3, ≥ total − 3 → 2, sinon 1).
- [ ] `npx vitest run src/core/tri.test.ts` → PASS.
- [ ] Commit : « Tri : la table des déchets, les séries et les étoiles, testées ».

### Tâche 3 : les poubelles en 3D (`core/tri3d.ts`)

**Fichiers :** Créer `src/core/tri3d.ts` (depuis `.maquette/tri/poubelles3d.ts`).

**Interfaces :**
- Produit : `interface Poubelle { flux: Flux; g: Group; open(k: number): void; mouth: [number, number, number] }` ; `poubelles(T, wood, keep): Poubelle[]` (ordre de `FLUX`) ; `carte(T, img: HTMLImageElement | HTMLCanvasElement, keep): Mesh` (la photo carrée sur une carte blanche).

- [ ] Reprendre la maquette telle quelle (formes, couleurs, pastilles), `Flux` importé de `tri.ts`, la carte nourrie d'une image déjà chargée (`photoImg`).
- [ ] `npm run build` → sans erreur.
- [ ] Commit avec la tâche 4 (rien ne l'utilise encore).

### Tâche 4 : le jeu (`games/tri.ts`)

**Fichiers :** Créer `src/games/tri.ts` ; modifier `src/games/index.ts` (GAMES et l'univers apprendre, après `geoplan`).

**Interfaces :**
- Consomme : `serie`, `etoiles`, `FLUX`, `DECHETS` (tâche 2) ; `poubelles`, `carte` (tâche 3) ; `PIC`, `photoImg` ; `recall`, `comeBack`.
- Produit : `export const tri: GameDef` (`id: 'tri'`, `cat: 'reflexion'`, `name: 'Le Tri des déchets'`) ; `window.__tri = { flux(): Flux, poser(f: Flux): void, rang(): number, total(): number }` sous `__BOT`.

- [ ] La scène : la ferme et le décor de la maquette, les quatre poubelles en rang, un cadrage qui garde les quatre poubelles et la carte entières (comme `frame()` du Géoplan, sur `stage.onResize`).
- [ ] La carte : elle arrive en grand au-dessus des poubelles, la voix dit « article mot » ; un toucher sur la carte ou son haut-parleur (`.tri-say`) le redit.
- [ ] Le geste : glisser la carte (la poubelle sous le doigt s'entrouvre) ; relâchée sur une poubelle, ou une poubelle touchée → la carte y vole. Rien n'est accepté pendant un vol.
- [ ] Bonne poubelle : le couvercle s'ouvre, la carte tombe dedans, le son de la poubelle, des étoiles (`fx`), la pastille de la série remplie, `memo.note(it, true)` si du premier coup.
- [ ] Mauvaise poubelle : elle secoue la tête, la carte revient ; au 1ᵉʳ raté de l'objet `memo.note(it, false)` et `comeBack(queue, rang)` ; au 2ᵉ, la bonne poubelle luit jusqu'à la réponse.
- [ ] La main : `choose` sur les quatre poubelles (`toScreen` de chacune) pendant l'attente, `null` sinon.
- [ ] La fin : les poubelles sautent l'une après l'autre en claquant leur couvercle, une fleur pousse sur le composteur, puis `finish({ stars: etoiles(premiers, total), outroMs })`.
- [ ] Le nettoyage idempotent (`stage.dispose`, écouteurs de `window`, `__tri`).
- [ ] Vérifier dans Chrome sous le verrou (port 4290) : un script `.verify-tri.mjs` joue une série à la fleur par `__tri`, une erreur volontaire, la fin ; REGARDER 3 ou 4 captures (en jeu, refus avec la poubelle qui luit, fin, portrait).
- [ ] Commit : « Tri : le jeu, ses poubelles en 3D et sa fin ».

### Tâche 5 : la vignette, l'affiche, le bot

**Fichiers :** Modifier `src/core/badges.ts` (`BADGE.tri`), `scripts/posters.mjs` (`STAGE.tri`), `scripts/play.mjs` (scénario `tri-…`), `scripts/touched.mjs` (`'tri': ['src/games/tri.ts', 'src/core/tri.ts', 'src/core/tri3d.ts']`) ; créer `public/assets/affiches/tri.webp`.

- [ ] `BADGE.tri` : une poubelle jaune et une flèche de tri, formes pleines, `viewBox 0 0 48 48`.
- [ ] Le scénario du bot : `openGame('Le Tri des déchets', '__tri', 'easy')`, poser une fois dans une mauvaise poubelle, puis toujours dans `flux()` jusqu'à `finDe(…)`.
- [ ] `STAGE.tri` puis `ONLY=tri PORT=4290 node scripts/posters.mjs` sous le verrou ; REGARDER l'affiche.
- [ ] `BOTS=tri PORT=4290 npm run test:play` sous le verrou → `✓ tri-…`.
- [ ] Commit : « Tri : sa vignette, son affiche et son bot ».

### Tâche 6 : la livraison sur la branche

- [ ] `npm run build`, `npm run lint`, `npm test` → verts.
- [ ] Sous le verrou : `PORT=4290 npm run test:smoke` (tous les jeux) et `BOTS=tri` → verts.
- [ ] `ROADMAP.md` et `README.md` : le jeu à sa place (état, pas de date) ; `CLAUDE.md` : la ligne de `tri.ts` · `tri3d.ts` dans le tableau du socle.
- [ ] Supprimer les `.verify-*.mjs` ; `@version` sur chaque fichier touché ; commit.
- [ ] Finir le tour sur la question au père : l'envoi sur `main`, avec les chemins absolus des captures.
