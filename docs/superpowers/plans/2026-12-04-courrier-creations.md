# Les créations en ligne et dans le Courrier — plan d'implémentation

> **Pour les agents :** sous-compétence REQUISE : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, tâche par tâche. Les étapes se cochent (`- [ ]`).

**But :** chaque photo d'une création part en ligne dès qu'elle est prise, et une fille la colle en polaroïd dans une lettre du Courrier, sur n'importe quel appareil ; sa sœur l'ouvre en grand.

**Architecture :** la prise de photo des sept jeux de création passe par `mine.ts` (une prise double : la petite des cartes, inchangée, et une grande en pleine résolution). La grande va dans une base IndexedDB de l'appareil (`ferme-creations`, boîte d'envoi et cache), puis dans le R2 du Courrier sous `creations/<qui>/<creation>/` par de nouvelles routes du Worker. Le Courrier lit cette liste pour son onglet « Créations » ; coller copie la photo en fichier de la lettre, comme une voix.

**Pile :** TypeScript strict, three.js (canvas WebGL), IndexedDB, Cloudflare Worker + R2 (`getPlatformProxy` pour les tests), vitest (environnement `node`), Playwright (bots).

**Spec :** `docs/superpowers/specs/2026-12-04-courrier-creations-design.md` (et ses maquettes, `docs/superpowers/specs/maquettes-creations/`).

## Contraintes globales

- Français partout : textes, commentaires, messages de commit ; on tutoie.
- À chaque commit, sur chaque fichier modifié qui porte `@version`, et en tête de tout fichier nouveau (`/* @version … */`) : `date "+%Y-%m-%d %H:%M"`.
- Commits d'une ligne, sans `Co-Authored-By`. **Ne jamais committer `.claude/launch.json`** : ajouter les fichiers par leur nom.
- Ne jamais changer les clés `ferme:<jeu>:<qui>`, `ferme:<jeu>:photo:<qui>[:<sous-clé>]`, `ferme:<jeu>:qui`, ni `owner`.
- Rien à lire pour les filles : aucune légende sur une photo ; chaque bouton porte son petit nom (`tool-item` + `tool-cap`).
- Seules les photos des créations partent, prises par le jeu ; la création elle-même reste sur l'appareil.
- Un fichier de photo n'est accepté qu'en `image/webp` ET avec la signature d'un vrai WebP (`RIFF` aux octets 0–3, `WEBP` aux octets 8–11).
- La plus récente gagne : le Worker refuse une photo plus ancienne que celle qu'il garde (409).
- Au plus 4 créations par lettre (`MAX_CREATIONS = 4`).
- Les bots jouent sans Worker : sous `__BOT`, l'album est celui de l'appareil, hors ligne (comme le coffre du Courrier ; `__ALBUM_EN_LIGNE` le remet en ligne).
- Le smoke ouvre tous les jeux, puis les bots des jeux touchés jouent, avant chaque envoi sur `main` ; un envoi sur `main` déploie : **seulement avec l'accord du père**.
- `npm run build` · `npm run lint` · `npm test` au vert avant chaque commit de code. Les scripts `.verify-*.mjs` sont supprimés avant de committer.

## Points de vigilance

Cinq cas que la spec implique et qu'un test doit tenir (chacun est ajouté à la tâche qui le possède) :

1. **Stockage refusé** (navigation privée, base IndexedDB fermée) : quitter une création ne casse rien, la petite photo des cartes est gardée comme aujourd'hui → Tâche 5, `apresPrise` avec un album qui échoue.
2. **Code d'accès expiré pendant un envoi** (401 ou redirection) : c'est une panne, la fiche reste « à envoyer » et repart à la prochaine occasion → Tâche 4.
3. **Une création quittée pendant l'encodage** (la scène démontée avant la fin de `toBlob`) : la grande arrive quand même → Tâche 5 (la copie 2D est faite avant le démontage ; test sur `apresPrise` appelé après coup).
4. **Deux prises coup sur coup** (l'Aquarium : `endGame`, puis `leave`) : la plus récente reste, ici et en ligne ; l'ancienne n'est pas renvoyée après → Tâches 3 et 4.
5. **Un monument que la liste ne connaît pas** (un monument ajouté plus tard) : rien n'est gardé ni envoyé, rien ne casse → Tâches 1 et 5.

---

## Lot 1 — Les photos en ligne

### Tâche 1 : la forme d'une photo de création (`creationsfil.ts`)

**Fichiers :**
- Créer : `src/core/creationsfil.ts` (AUCUN IMPORT : le Worker le lit aussi)
- Test : `src/core/creationsfil.test.ts`

**Interfaces :**
- Produit :
  - `type QuiCreation = 'jade' | 'joyce'` ; `type Taille = 'petite' | 'grande'`
  - `const CREATIONS: readonly string[]` dans l'ordre de la bande : `construire`, `cartable`, `monuments-eiffel`, `monuments-pyramide`, `monuments-goldengate`, `monuments-pise`, `monuments-chateau`, `monuments-taj`, `monuments-bigben`, `monuments-moai`, `poterie`, `chateau`, `aquarium`, `coiffure`
  - `idCreation(jeu: string, sub?: string): string | null` — `('monuments', 'eiffel')` → `'monuments-eiffel'` ; `('aquarium')` → `'aquarium'` ; inconnu → `null`
  - `cleCreation(qui: QuiCreation, id: string, taille: Taille): string` → `creations/<qui>/<id>/<taille>.webp`
  - `estWebp(corps: ArrayBuffer): boolean`
  - `MAX_PETITE_OCTETS = 256 * 1024`, `MAX_GRANDE_OCTETS = 4 * 1024 * 1024` (provisoires : la Tâche 7 les fixe sur la mesure)
  - `interface CreationFil { id: string; prise: number; petite: boolean; grande: boolean }`
  - `lireCreations(x: unknown): CreationFil[] | null` — copie propre ; une entrée illisible est sautée ; `null` si `x` n'est pas `{ creations: [...] }`

- [ ] **Étape 1 : écrire les tests qui échouent** — `describe('le fil des créations')` :
  - `idCreation` : `('construire')` → `'construire'` ; `('monuments','moai')` → `'monuments-moai'` ; `('monuments','atlantide')` → `null` ; `('monuments')` → `null` ; `('atelier')` → `null`.
  - « chaque jeu de création y est » : pour chacun des 7 fichiers (`../games/{farmbuild,cartable,monuments,poterie,chateau,aquarium,coiffure}.ts?raw`), le nom passé à `mine('…')` est dans `CREATIONS` (ou en préfixe `monuments-`) ; chaque `id: '…'` de `./monuments3d.ts?raw` donne un `monuments-<id>` de `CREATIONS`.
  - `estWebp` : `RIFF····WEBP` (12 octets) → vrai ; un PNG → faux ; 8 octets → faux.
  - `lireCreations({ creations: [{ id: 'aquarium', prise: 5, petite: true, grande: false }, { id: 'atelier', prise: 1, petite: true, grande: true }] })` → la seule entrée `aquarium` ; `lireCreations([])` → `null`.
- [ ] **Étape 2 :** `npx vitest run src/core/creationsfil.test.ts` → ÉCHEC (module absent).
- [ ] **Étape 3 :** écrire `creationsfil.ts` (en-tête : ce qu'il est, pourquoi sans import, la règle 3 élargie).
- [ ] **Étape 4 :** `npx vitest run src/core/creationsfil.test.ts` → OK.
- [ ] **Étape 5 :** commit « Créations en ligne : la forme d'une photo de création, lue par l'app et le Worker ».

### Tâche 2 : les routes `/api/creations` du Worker

**Fichiers :**
- Créer : `worker/creations.ts` · Test : `worker/creations.test.ts` (même banc que `worker/courrier.test.ts` : `getPlatformProxy`, `worker/banc.jsonc`, cookie d'accès, `Origin`)
- Modifier : `worker/index.ts` (la route, à côté de `/api/courrier/`)

**Interfaces :**
- Consomme : Tâche 1 (`CREATIONS`, `cleCreation`, `estWebp`, `MAX_*`, `CreationFil`) ; `CourrierEnv` de `worker/courrier.ts` (seule la liaison `COURRIER`, le R2, sert).
- Produit : `creations(request: Request, url: URL, env: CourrierEnv): Promise<Response>` et ce contrat HTTP :
  - `GET /api/creations/<qui>` → `200 { creations: CreationFil[] }` (lue par `R2.list({ prefix: 'creations/<qui>/' })`, la prise dans `customMetadata.prise`)
  - `PUT /api/creations/<qui>/<id>/<petite|grande>`, en-tête `x-prise` (entier > 0) → `200 { ok: true }` ; 400 (`x-prise` illisible) ; 404 (`qui`, `id` ou taille inconnus) ; 411/413 (longueur, comme `lireCorps`) ; 415 (type ou signature) ; 409 (`x-prise` plus petite que celle gardée pour ce fichier ; égale = réécrite)
  - `POST /api/creations/<qui>/<id>/jeter`, en-tête `x-prise` → efface la petite et la grande dont la prise est ≤ ; `200 { ok: true }`
  - `GET /api/creations/<qui>/<id>/<petite|grande>` → le fichier en flux (`o.body`), `content-type: image/webp` ; 404 s'il manque
  - 403 si `Origin` est étrangère sur PUT ou POST ; 405 sinon (en-tête `allow`) ; 503 sans `COURRIER`

- [ ] **Étape 1 : écrire les tests qui échouent** (`describe('les photos des créations')`) : liste vide `{ creations: [] }` ; PUT d'un vrai WebP petite puis grande, puis la liste `[{ id: 'aquarium', prise: 10, petite: true, grande: true }]` ; relu à l'octet près avec `content-type: image/webp` ; un PNG annoncé `image/webp` → 415 ; `image/png` → 415 ; trop lourd (`content-length` > `MAX_GRANDE_OCTETS`) → 413 ; `qui = 'papa'` → 404 ; `id = 'atelier'` → 404 ; `x-prise: 9` après 10 → 409 et le fichier inchangé ; `x-prise: 10` → 200 ; jeter avec `x-prise: 10` → la liste vide ; jeter avec `x-prise: 5` après une prise 10 → la photo reste ; PUT d'une autre origine → 403 ; sans cookie → la page de code (comme le Courrier).
- [ ] **Étape 2 :** `npx vitest run worker/creations.test.ts` → ÉCHEC.
- [ ] **Étape 3 :** écrire `worker/creations.ts` (en-tête : la règle 3 élargie, les clés R2, « la plus récente gagne ») et la ligne de `worker/index.ts`.
- [ ] **Étape 4 :** `npx vitest run worker/` → OK (les 40 du Courrier et les nouveaux).
- [ ] **Étape 5 :** `npm run build` (tsc du Worker compris) → OK ; commit « Créations en ligne : les routes du Worker, la plus récente gagne ».

### Tâche 3 : l'album de l'appareil (`creationsdb.ts`)

**Fichiers :**
- Créer : `src/core/creationsdb.ts` · Test : `src/core/creationsdb.test.ts`

**Interfaces :**
- Consomme : `Who` de `mine.ts`.
- Produit :
  - `interface Fiche { qui: Who; id: string; prise: number; petite: Blob; grande: Blob | null; enLigne: boolean }`
  - `interface Album { fiches(qui: Who): Promise<Fiche[]>; garder(f: Fiche): Promise<boolean>; jeter(qui: Who, id: string, prise: number): Promise<boolean> }` — `garder` refuse (faux) une fiche plus ancienne que celle gardée pour le même `qui`/`id` ; `jeter` n'efface qu'une fiche de prise ≤
  - `albumIDB(): Album` — base `ferme-creations`, magasin `fiches`, clé `<qui>/<id>` ; base refusée : lectures vides, écritures fausses (comme `coffreIDB`)
  - `albumMemoire(o?: { echec?: () => boolean }): Album`

- [ ] **Étape 1 : écrire les tests qui échouent** (sur `albumMemoire`) : gardée puis relue, égale et indépendante (`structuredClone`) ; seulement celles de `qui` ; une fiche de prise 5 après une de prise 10 → `garder` faux, la 10 reste (**vigilance 4**) ; `jeter(…, 10)` efface une fiche 10, pas une fiche 12 ; `echec` → `garder` et `jeter` faux.
- [ ] **Étape 2 :** `npx vitest run src/core/creationsdb.test.ts` → ÉCHEC.
- [ ] **Étape 3 :** écrire `creationsdb.ts` (sur le modèle de `courrierdb.ts`).
- [ ] **Étape 4 :** les tests → OK.
- [ ] **Étape 5 :** commit « Créations en ligne : l'album de l'appareil (IndexedDB) ».

### Tâche 4 : l'album en ligne (`creationsenligne.ts`)

**Fichiers :**
- Créer : `src/core/creationsenligne.ts` · Test : `src/core/creationsenligne.test.ts` (un faux serveur en mémoire qui suit le contrat de la Tâche 2, comme dans `courrierenligne.test.ts`)
- Modifier : `src/App.tsx` (démarrer l'album à côté du facteur, rien sous `__BOT` sans `__ALBUM_EN_LIGNE`)

**Interfaces :**
- Consomme : Tâches 1 et 3.
- Produit :
  - `const MARQUE_ALBUM = 'ferme:creations:migre'`
  - `interface PhotoCreation { id: string; prise: number; petite: Blob | null; grande: boolean }` (une tuile de la bande)
  - `interface AlbumEnLigne {`
    - `prendre(f: Omit<Fiche, 'enLigne'>): Promise<void>` — garde ici, puis envoie la petite, puis la grande ; ratée : la fiche reste `enLigne: false` ; ensuite, vide la boîte (la prise suivante renvoie ce qui attendait)
    - `effacer(qui: Who, id: string, prise: number): Promise<void>` — ici et en ligne (`jeter`)
    - `viderBoite(): Promise<void>` — renvoie les fiches `enLigne: false` ; une réponse 409 compte comme faite (une plus récente est déjà en ligne)
    - `migrer(st: Pick<Storage, 'getItem' | 'setItem'>): Promise<void>` — une fois (`MARQUE_ALBUM`) : chaque petite photo `ferme:<jeu>:photo:<qui>[:<sous-clé>]` des 7 jeux (dataURL WebP) devient une fiche de prise 1, sans grande ; la marque n'est posée que si tout est parti
    - `liste(qui: Who): Promise<PhotoCreation[]>` — vide d'abord la boîte (l'ouverture du Courrier) ; puis en ligne et ici réunies, la plus récente quand une création est des deux côtés, dans l'ordre de `CREATIONS` ; hors ligne : celles d'ici ; les petites gardées en mémoire le temps de la partie
    - `image(qui: Who, id: string): Promise<Blob | null>` — la grande, sinon la petite ; d'ici d'abord ; `null` si rien ne vient
    - `horsLigne(): boolean` `}`
  - `albumEnLigne(local: Album, o?: { fetch?: (chemin: string, init?: RequestInit) => Promise<Response>; delai?: number }): AlbumEnLigne` — chaque appel a son délai (10 s, × 3 pour un fichier), comme `courrierenligne.ts`
  - `album(): AlbumEnLigne` — le singleton : `albumEnLigne(albumIDB())`, ou sous `__BOT` sans `__ALBUM_EN_LIGNE` un album hors ligne sur `albumIDB()` seul ; sous `__BOT`, posé aussi sur `window.__album` pour les bots
  - `demarrerAlbum(): () => void` — à l'ouverture de l'app : `viderBoite()` puis `migrer(localStorage)`, une fois

- [ ] **Étape 1 : écrire les tests qui échouent** : prise envoyée (petite puis grande, `x-prise`) et la fiche passe `enLigne: true` ; réseau tombé → `enLigne: false`, puis `viderBoite()` l'envoie ; **401 → reste à envoyer** (**vigilance 2**) ; 409 au renvoi → la fiche passe `enLigne: true` sans nouvel appel ensuite ; deux `prendre` coup sur coup (prises 10 puis 11) → en ligne la 11, la 10 n'est jamais renvoyée après (**vigilance 4**) ; `liste` réunit une création seulement ici, une seulement en ligne, et garde la plus récente d'une création des deux côtés ; hors ligne → celles d'ici et `horsLigne()` vrai ; `image` rend la grande, ou la petite s'il n'y a qu'elle, ou `null` sur un 404 ; `migrer` : deux petites (une ferme, un monument `eiffel`) deviennent des fiches de prise 1 et la marque est posée ; une panne → la marque n'est pas posée ; une clé `ferme:monuments:photo:jade:atlantide` est ignorée (**vigilance 5**) ; un deuxième `migrer` ne fait rien.
- [ ] **Étape 2 :** `npx vitest run src/core/creationsenligne.test.ts` → ÉCHEC.
- [ ] **Étape 3 :** écrire `creationsenligne.ts` ; brancher `demarrerAlbum()` dans `App.tsx` (même garde que `demarrerFacteur`).
- [ ] **Étape 4 :** les tests → OK ; `npm run build` → OK.
- [ ] **Étape 5 :** commit « Créations en ligne : l'album envoie, renvoie et réunit les photos ».

### Tâche 5 : la prise double (`mine.ts`)

**Fichiers :**
- Modifier : `src/core/mine.ts` · Test : `src/core/mine.test.ts`

**Interfaces :**
- Consomme : Tâches 1 et 4 (`idCreation`, `album()`).
- Produit :
  - sur `Box` : `snap(stage: Stage, w: Who, o: { vide: boolean; sub?: string; crop43?: boolean; petite?: number }): void` — `petite` : 400 par défaut (360 pour les Monuments, avec `crop43`)
  - sur `Box` : `effacer(w: Who, sub?: string): void` — la poubelle : efface la grande, ici et en ligne (avec `Date.now()` pour prise)
  - `apresPrise(a: AlbumEnLigne, f: { qui: Who; id: string | null; prise: number; vide: boolean; petite: Blob; grande: Blob | null }): Promise<void>` — la partie testable : `id` nul → rien ; `vide` → `a.effacer` ; sinon `a.prendre` ; ne lève jamais
  - `export let dernierePrise = { ms: 0, petite: 0, grande: 0 }` (durée de la prise synchrone, octets des deux photos : pour la mesure de la Tâche 7), posé aussi sur `window.__prise` quand l'adresse contient `mesure`
  - `snapScene` reste exporté et inchangé.
- `snap`, dans l'ordre : retenir `pr = renderer.getPixelRatio()` ; si `pr < Math.min(1.5, devicePixelRatio || 1)`, le monter ; rendre (`renderer.render(scene, camera)`) ; copier le canvas WebGL dans deux canvas 2D (la petite à `petite` px, recadrée 4:3 si `crop43` ; la grande sans réduction, recadrée 4:3 si `crop43`) ; remettre `pr` s'il a changé ; poser la petite par `setPhoto` (dataURL WebP 0,8, comme aujourd'hui, **même si `vide`**) ; puis, hors du temps du rendu, `toBlob('image/webp', 0.85)` des deux et `apresPrise`. Tout dans un `try` : une prise ratée ne casse jamais la sortie du jeu.

- [ ] **Étape 1 : écrire les tests qui échouent** (`describe('la prise double')`, un faux `AlbumEnLigne` qui note ses appels) : `vide: false` → `prendre` avec la fiche (qui, id, prise, les deux `Blob`) ; `vide: true` → `effacer` ; `id: null` → aucun appel (**vigilance 5**) ; un album qui rejette → `apresPrise` se résout sans lever (**vigilance 1**) ; `apresPrise` appelé après la fin du jeu (aucun état de jeu requis) → la fiche arrive (**vigilance 3**).
- [ ] **Étape 2 :** `npx vitest run src/core/mine.test.ts` → ÉCHEC.
- [ ] **Étape 3 :** écrire `snap`, `effacer`, `apresPrise`, `dernierePrise` ; mettre à jour l'en-tête de `mine.ts` (la grande photo, en ligne).
- [ ] **Étape 4 :** les tests → OK.
- [ ] **Étape 5 :** commit « Créations en ligne : la prise double, la grande en pleine résolution ».

### Tâche 6 : les sept jeux de création

**Fichiers :**
- Modifier : `src/games/{aquarium,cartable,chateau,coiffure,farmbuild,monuments,poterie}.ts` · Bots : `scripts/play.mjs` (scénarios `ferme-a-construire`, `cartable`, `monuments`, `poterie`, `chateau`, `aquarium`, `coiffure`)

**Interfaces :**
- Consomme : Tâche 5 (`box.snap`, `box.effacer`), `window.__album` (Tâche 4).

- [ ] **Étape 1 :** dans chaque jeu, remplacer chaque paire `snapScene(…)` + `box.setPhoto(…)` (dix endroits : aquarium ×2, cartable, château ×2, coiffure, ferme à construire, monuments, poterie ×2) par `box.snap(stage, who, { vide, … })`. L'Aquarium garde `s.stage.render = undefined` avant. Les Monuments passent `{ sub: s.id, crop43: true, petite: 360 }`. `vide` : la création telle qu'au départ (rien posé, rien changé) — à exprimer par l'état de chaque jeu.
- [ ] **Étape 2 :** dans chaque poubelle (`twoTaps` de `#fbReset`, `#ctReset`, `#mnReset`, `#ptReset`, `#chReset`, `#aqReset` ; et là où la Coiffure efface la sienne), appeler `box.effacer(who[, sub])`.
- [ ] **Étape 3 :** dans les 7 scénarios, à la fin : `await page.evaluate(q => window.__album.liste(q), qui)` contient l'`id` de la création avec `grande: true` (le bot a fait quelque chose : elle n'est pas vide) ; dans `ferme-a-construire`, après la poubelle et la sortie, l'`id` n'y est plus.
- [ ] **Étape 4 :** `npm run build && npm run lint && npm test` → OK ; `BOTS=ferme-a-construire,cartable,monuments,poterie,chateau,aquarium,coiffure npm run test:play` → « Tous les bots ont gagné leur partie ».
- [ ] **Étape 5 :** commit « Créations en ligne : les sept jeux prennent la grande photo, une création vide n'en a pas ».

### Tâche 7 : mesurer, puis fixer les limites

**Fichiers :**
- Créer puis supprimer : `.verify-prise.mjs` (racine)
- Modifier : `src/core/creationsfil.ts` (`MAX_PETITE_OCTETS`, `MAX_GRANDE_OCTETS`)

- [ ] **Étape 1 :** `.verify-prise.mjs` : `vite preview --port 4188`, Chrome à 1280 × 800 × 1,5, **sans** SwiftShader ni `__BOT` (vraie qualité adaptative), une création faite comme le fait le bot du jeu (son scénario de `play.mjs`) dans la Ferme à construire, l'Aquarium et les Monuments ; à la sortie, lire `window.__prise` (adresse `/?mesure`) et les octets des deux photos ; logs par jeu et limite de 3 min.
- [ ] **Étape 2 :** fixer chaque limite à 4 fois la plus lourde mesurée, arrondie au Mio supérieur ; noter les mesures dans l'en-tête de `creationsfil.ts`.
- [ ] **Étape 3 :** si la prise synchrone dépasse 50 ms sur PC, le dire au père avant d'aller plus loin.
- [ ] **Étape 4 :** supprimer `.verify-prise.mjs` ; `npm test` → OK ; commit « Créations en ligne : les limites fixées sur la mesure ».

### Tâche 8 : la doc et la livraison du lot 1

**Fichiers :**
- Modifier : `CLAUDE.md` (règle 3 : la troisième exception élargie aux photos des créations ; le tableau du socle : `mine.ts`, `creationsfil.ts`, `creationsdb.ts`, `creationsenligne.ts`), `README.md` (le tableau de bord : `creations/` dans R2), `ROADMAP.md` (l'idée sort de « à décider » : en cours), `scripts/touched.mjs` (les trois modules : communs, aucune ligne `OWN`), `PIEGES.md` (une ligne par piège payé, s'il y en a)

- [ ] **Étape 1 :** écrire la doc (ROADMAP sans date ni commit).
- [ ] **Étape 2 :** sur le vrai Worker (`npm run build && npm run worker:dev`) : une création quittée dans un navigateur → ses deux fichiers dans le R2 local ; dans un second navigateur, `album().liste(qui)` la rend.
- [ ] **Étape 3 :** `git fetch origin && git merge origin/main` ; `npm run build && npm run test:smoke` → « Tous les … jeux se montent sans erreur » ; `node scripts/touched.mjs origin/main` puis ses bots → OK.
- [ ] **Étape 4 :** commit de la doc ; demander au père l'envoi sur `main` (il déploie) ; sur son accord, la livraison de `CLAUDE.md`. Sur la tablette, il regarde qu'on ne sent rien en quittant une création, et ses photos arriver dans R2 (`creations/`).

---

## Lot 2 — Le Courrier

### Tâche 9 : une création dans une lettre (fil, Worker, modèle)

**Fichiers :**
- Modifier : `src/core/courrierfil.ts` (importe `estWebp`, `MAX_GRANDE_OCTETS` de `creationsfil.ts`, pur lui aussi : l'en-tête le dit), `src/core/courrier.ts`, `worker/courrier.ts`
- Tests : `src/core/courrierfil.test.ts`, `src/core/courrier.test.ts`, `worker/courrier.test.ts`

**Interfaces :**
- Produit :
  - `ObjetFil` gagne `(PoseFil & { k: 'creation'; cle: string })` ; fichier de lettre `creation-<1 à 16 [a-z0-9]>.webp` ; `nomFichier` → `'creation'` ; `fichiersDe` compte les créations ; `MAX_CREATIONS = 4` dans les deux modules
  - `core/courrier.ts` : `interface Creation extends Pose { k: 'creation'; image: Blob; cle?: string }` ; `Objet = Texte | Gomme | Vocal | Creation`
  - Worker : un fichier `creation-*` accepté en `image/webp` avec `estWebp`, jusqu'à `MAX_GRANDE_OCTETS`, mêmes règles que la voix (brouillon seulement, 422 si absent)

- [ ] **Étape 1 : écrire les tests qui échouent** : une lettre avec une création relue ; clé d'une autre lettre → refusée ; nom `creation-X.png` → refusé ; 5 créations → refusée ; `fichiersDe` la compte ; `MAX_CREATIONS` égal des deux côtés ; Worker : vrai WebP accepté et relu, faux 415, PNG 415, lettre qui le désigne absent → 422.
- [ ] **Étape 2 :** les tests → ÉCHEC.
- [ ] **Étape 3 :** écrire le code ; `aplatir`, `habiller` et `lire` compilent grâce à un cas `creation` minimal (l'image dans un cadre ; la Tâche 11 l'habille).
- [ ] **Étape 4 :** `npm run build && npm test` → OK.
- [ ] **Étape 5 :** commit « Courrier : une création dans une lettre, vérifiée par le Worker ».

### Tâche 10 : le coffre en ligne porte la création

**Fichiers :**
- Modifier : `src/core/courrierenligne.ts` · Test : `src/core/courrierenligne.test.ts`

- [ ] **Étape 1 : écrire les tests qui échouent** : `pousser` envoie l'image (`creation-<hasard>.webp`, `image/webp`) avant la lettre ; renvoyée, une création qui a sa clé ne repart pas ; `versLettre` pose une image vide et `aCharger` ; `completer` va la chercher ; une image qui ne vient pas : lettre reçue montrée sans elle, brouillon → `null` (comme le dessin).
- [ ] **Étape 2 :** ÉCHEC. **Étape 3 :** le code, calqué sur la voix. **Étape 4 :** OK.
- [ ] **Étape 5 :** commit « Courrier : le coffre en ligne envoie et reçoit les créations ».

### Tâche 11 : écrire — l'onglet « Créations » et le polaroïd

**Fichiers :**
- Modifier : `src/games/courrier-feuille.ts`, `src/styles/global.css`

**Interfaces :**
- Consomme : `album().liste(l.de)`, `album().image(l.de, id)`, `album().horsLigne()` (Tâche 4) ; `Creation` (Tâche 9).

- [ ] **Étape 1 :** l'onglet `creation` après `photo` (`tool-cap` « Créations ») ; son icône : la petite de la dernière création, sinon un polaroïd vide (maquettes 1 et 2).
- [ ] **Étape 2 :** la bande : une tuile polaroïd par `PhotoCreation` (la petite) ; aucune : les affiches des 7 jeux (`/assets/affiches/<id>.webp`) pâlies et en gris, qui disent « non » (son `error`, classe `non`, comme un autocollant de trop).
- [ ] **Étape 3 :** coller (toucher → au milieu ; tirer → sous le doigt) : `album().image()` puis `ajouter({ k: 'creation', image, x, y, s: 1, r })` ; au-delà de `MAX_CREATIONS` ou image absente → « non ».
- [ ] **Étape 4 :** `habiller` : le polaroïd (cadre blanc, marge du bas plus large, ombre douce, environ 420 px de feuille de large à la taille 1 ; l'image en `URL.createObjectURL`, libérée au démontage).
- [ ] **Étape 5 :** `npm run build && npm run lint` → OK ; captures à 1280 × 800 × 1,5 regardées (l'onglet, la bande, un polaroïd collé, la bande vide) et comparées aux maquettes 1 et 2.
- [ ] **Étape 6 :** commit « Courrier : l'onglet Créations et le polaroïd sur la feuille ».

### Tâche 12 : lire — la vue en grand et la feuille mise à plat

**Fichiers :**
- Modifier : `src/games/courrier-feuille.ts` (`lire`, `aplatir`), `src/styles/global.css`

- [ ] **Étape 1 :** dans `lire`, toucher un polaroïd ouvre la vue en grand (un voile au `z-index` 7 au plus, la photo aussi grande que l'écran le permet dans son cadre) ; un toucher n'importe où la referme ; aucun texte.
- [ ] **Étape 2 :** une image absente (vide) : un cadre de polaroïd vide, sans vue en grand.
- [ ] **Étape 3 :** `aplatir` dessine le polaroïd (cadre et image, `createImageBitmap`).
- [ ] **Étape 4 :** captures regardées (la lettre lue, la vue en grand, l'enveloppe) et comparées aux maquettes 3 et 4.
- [ ] **Étape 5 :** commit « Courrier : la création s'ouvre en grand chez sa sœur ».

### Tâche 13 : le bot du Courrier, la doc et la livraison du lot 2

**Fichiers :**
- Modifier : `scripts/play.mjs` (`courrier-lettre`), `CLAUDE.md` (la ligne du Courrier, la feuille), `README.md`, `ROADMAP.md` (l'idée : faite), `docs/superpowers/specs/2026-12-04-courrier-creations-design.md` (statut : en ligne)

- [ ] **Étape 1 :** `courrier-lettre` : avant d'entrer, `window.__album.prendre(…)` pose une création de Jade (un vrai WebP de quelques pixels, petite et grande) ; sur la feuille, l'onglet Créations, une tuile collée (`window.__co.feuille.objets` +1) ; chez Joyce, le polaroïd touché ouvre la vue en grand, un toucher la referme.
- [ ] **Étape 2 :** `BOTS=courrier npm run test:play` → OK.
- [ ] **Étape 3 :** la doc (ROADMAP sans date ni commit).
- [ ] **Étape 4 :** `git fetch origin && git merge origin/main` ; `npm run build && npm run test:smoke` ; `node scripts/touched.mjs origin/main` puis ses bots → OK.
- [ ] **Étape 5 :** commit ; demander au père l'envoi sur `main` ; sur la tablette, il regarde : l'onglet, coller, ouvrir en grand, et qu'on ne sent rien en quittant une création.
