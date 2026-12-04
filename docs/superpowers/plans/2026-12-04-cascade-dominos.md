# La Cascade de Dominos — plan d'exécution

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** un jeu de Créer où l'on trace des lignes de dominos sur une table ronde, qu'on pousse (vraie physique, sans aide), qu'on regarde tomber et qu'on relève ; une création par fille dont la photo part en ligne (la huitième).

**Architecture :** la logique pure (tracé, motifs, gomme, annulation, sauvegarde, rembobinage) dans `core/dominos.ts`, testée ; la physique cannon-es dans `core/dominosphys.ts`, qui reçoit le module cannon en paramètre et se teste **en vrai dans Node** ; le décor et les instances dans `core/dominos3d.ts` ; le jeu dans `games/dominos.ts`, sur le modèle du Château de sable (`mine`, cartes, outils, palette). La photo passe par `box.snap`, la huitième création par `CREATIONS`.

**Tech Stack :** TypeScript strict, three.js (`InstancedMesh`, `RoundedBoxGeometry`), cannon-es (sommeil des corps), Vitest (Node), Playwright (smoke, bot, affiche).

**Spec :** `docs/superpowers/specs/2026-12-04-cascade-dominos-design.md` (validée sur les maquettes `.maquette/dominos/`).

## Global Constraints

- Français partout (code, commentaires, commits) ; on tutoie. Aucun mot à lire à l'écran : chaque bouton a son icône et son `tool-cap`.
- Aucun emoji dans le jeu, aucun compteur chiffré, aucune note, aucun score, aucun `ctx.finish` (Créer).
- Timers du jeu : `ctx.after` / `ctx.every` ; physique : `fixedStep(1 / 120, 8)` de `core/three3d.ts`. Jamais `setTimeout` pour piloter le jeu.
- Voiles et panneaux à `z-index` 7 au plus (la barre est à 8).
- Clés : `mine('dominos')` → `ferme:dominos:<qui>`, `ferme:dominos:photo:<qui>`, `ferme:dominos:qui`. Pas d'autre clé de stockage.
- Domino : hauteur `0.92`, largeur `0.44`, épaisseur `0.15` (m) ; écart du tracé `0.45` ; jamais à moins de `0.32` d'un autre (centre à centre) ; jamais à plus de `5.7` du centre ; table de rayon `6.2`.
- Physique : gravité `22` ; solveur `12` itérations ; frottement domino-domino **`0`**, domino-table `0.6` ; rebond `0` ; poussée du premier `angularVelocity = (sin a × 4.5, 0, −cos a × 4.5)` pour `quaternion.setFromEuler(0, −a, 0)` et demi-tailles `(0.075, 0.46, 0.22)`.
- Couleurs : `['#FF6B81', '#FFA94D', '#FFD43B', '#5EC97B', '#4FB8E7', '#B197FC', '#F58FB8']`, or `#F5BE32` ; ciel `#BFE6F7`, herbe `0x9BD26E`.
- Les dix animaux à voix : les clés de `CRY` (`core/sfx.ts`) : `cow pig hen duck sheep dog rooster goat horse cat`.
- Chaque fichier touché : `@version` = `date "+%Y-%m-%d %H:%M"` au commit. Commits courts, en français, fichiers ajoutés par leur nom, pas de push sans l'accord du père.
- Règle 6 : chaque commande longue annoncée, bornée (`timeout`), ses logs lus. Un seul navigateur à la fois.

## Review Focus

1. **Deux doigts posés pendant un tracé** : le premier doigt a déjà posé un ou deux dominos — on attend que la rotation de la table ne laisse pas des dominos parasites (Task 6 : un tracé de moins de 250 ms annulé quand un second doigt se pose).
2. **Quitter pendant la vague** (maison, « Changer », onglet caché) : la photo et la sauvegarde doivent montrer la cascade debout, et la pause doit figer la physique (Task 7 : le bot quitte en pleine chute, la sauvegarde relue est debout).
3. **Une sauvegarde d'une version future ou abîmée** (champ manquant, `NaN`, 5 000 dominos) : relue vide ou tronquée au plafond, jamais d'exception (Task 2 : tests de `lire`).
4. **La gomme ou l'annulation sur le premier domino** : le fanion passe au plus ancien qui reste ; Pousser sur une table vide ne fait rien (Task 2 et Task 6).
5. **Une cascade qui ne s'arrête jamais** (un domino qui oscille sans dormir) : la fin vient au bout de 90 s (Task 3 : `calme` et la borne `FIN_S` de `Chute`).

---

## Les fichiers

| Fichier | Rôle |
|---|---|
| `src/core/dominos.ts` (nouveau) | la cascade debout : types, tracé, toucher, bouts de ligne, motifs, gomme, clochettes, historique, premier domino, sauvegarde, délais du rembobinage, notes des clochettes |
| `src/core/dominos.test.ts` (nouveau) | ses tests |
| `src/core/dominosphys.ts` (nouveau) | le monde cannon : corps, sommeil, poussée, événements (chute, animal), calme |
| `src/core/dominosphys.test.ts` (nouveau) | la physique en vrai dans Node, chronométrée |
| `src/core/dominos3d.ts` (nouveau) | la table, les dominos en instances, les grelots, le fanion, les animaux |
| `src/games/dominos.ts` (nouveau) | le jeu |
| `src/games/index.ts`, `src/core/badges.ts` | le catalogue, la vignette |
| `src/core/creationsfil.ts`, `src/core/creationsvides.ts` (+ test), `src/games/courrier-feuille.ts` | la huitième création |
| `scripts/play.mjs`, `scripts/touched.mjs`, `scripts/posters.mjs`, `public/assets/affiches/dominos.webp` | le bot, sa ligne `OWN`, l'affiche |
| `CLAUDE.md`, `README.md`, `ROADMAP.md`, `src/styles/` si une classe commune manque | la doc |

---

### Task 1 : la cascade debout — le tracé et le toucher

**Files :**
- Create : `src/core/dominos.ts`, `src/core/dominos.test.ts`

**Interfaces :**
- Produces :
  ```ts
  export const DOM = { H: 0.92, W: 0.44, T: 0.15 } as const
  export const PAS = 0.45, ECART = 0.32, BORD = 5.7, TABLE_R = 6.2, MAX_DOMINOS = 200, MAX_ANIMAUX = 6, PRES_DU_BOUT = 0.7
  export const COULEURS: readonly string[]   // les sept
  export const OR = '#F5BE32'
  export const ANIMAUX = ['cow', 'pig', 'hen', 'duck', 'sheep', 'dog', 'rooster', 'goat', 'horse', 'cat'] as const
  export type Animal = typeof ANIMAUX[number]
  export interface Domino { x: number; z: number; a: number; c: number; g: boolean }   // c : 0..6 ; g : clochette
  export interface Bete { k: Animal; x: number; z: number; r: number }
  export interface Cascade { d: Domino[]; a: Bete[] }
  export type Pinceau = 'arc' | number                                      // l'arc-en-ciel, ou un indice 0..6
  export const vide = (): Cascade
  export function libre(c: Cascade, x: number, z: number, sauf?: number): boolean
  export function bout(c: Cascade, x: number, z: number): { i: number; a: number } | null
  export function couleurSuivante(c: Cascade, p: Pinceau): number
  export class Traceur {
    constructor(c: Cascade, x: number, z: number, p: Pinceau)
    move(x: number, z: number): number                                      // dominos ajoutés
    fin(tap: boolean, yawCam: number): number                               // un toucher : un seul domino
  }
  ```

- [ ] **Step 1 : écrire les tests qui échouent** (`dominos.test.ts`, `describe('le tracé')`) :
  - `un tracé de 0 à 4,5 m pose un domino tous les 0,45 m dans le sens du doigt` : `new Traceur(vide(), 0, 0, 0)`, `move` par pas de 0,05 jusqu'à `(4.5, 0)`, `fin(false, 0)` → 10 ou 11 dominos, chaque écart entre voisins dans `[0.44, 0.46]`, chaque `a` à `±0.01` de `0`.
  - `le premier domino ne se pose qu'une fois la direction connue (à 0,225 m)` : après `move(0.2, 0)`, `c.d.length === 0` ; après `move(0.25, 0)`, `1`, posé en `(0, 0)` avec `a ≈ 0`.
  - `dans un virage, un domino prend l'angle de la corde de ses voisins` : un tracé en quart de cercle de rayon 2 ; pour chaque domino intérieur `i`, `a` à `±0.02` de `atan2(z[i+1] − z[i−1], x[i+1] − x[i−1])`.
  - `rien à moins de 0,32 m d'un autre : la ligne saute l'obstacle` : une ligne verticale déjà posée en `x = 2` ; un tracé horizontal de 0 à 4 → aucun nouveau domino à moins de `ECART` d'un ancien, et des dominos des deux côtés de `x = 2`.
  - `rien au-delà de 5,7 m du centre` : un tracé de `(4, 0)` à `(7, 0)` → tous les `hypot(x, z) ≤ BORD`.
  - `le plafond : 200 dominos, pas un de plus` : un tracé en spirale très long → `c.d.length === MAX_DOMINOS`.
  - `un tracé qui commence près du bout d'une ligne la continue` : une ligne de 5 dominos de `(0,0)` vers `(1.8, 0)` ; `new Traceur(c, 2.1, 0.1, 0)` puis `move` jusqu'à `(3.5, 0)` → le premier nouveau domino est à `0.45 ± 0.01` du dernier ancien, tous les nouveaux `a ≈ 0`.
  - `bout : seulement une extrémité, avec la direction qui sort de la ligne` : sur la ligne précédente, `bout(c, 2.0, 0)` → `{ i: 4, a ≈ 0 }`, `bout(c, −0.3, 0)` → `{ i: 0, a ≈ π }` (au signe près de l'angle, modulo `2π`), `bout(c, 0.9, 0)` → `null` (le milieu), `bout(c, 4, 4)` → `null`.
  - `un toucher pose un seul domino, face à la caméra` : `new Traceur(vide(), 1, 1, 2)`, `fin(true, 0.8)` → un domino en `(1, 1)`, `a === 0.8`, `c === 2`.
  - `un toucher près d'un bout ajoute un domino à la ligne` : sur la ligne de 5, `new Traceur(c, 2.2, 0, 0).fin(true, 1.3)` → un 6e en `(2.25 ± 0.01, 0)`, `a ≈ 0`.
  - `l'arc-en-ciel enchaîne les sept couleurs` : 8 dominos tracés au pinceau `'arc'` sur une table vide → `c` vaut `0,1,2,3,4,5,6,0`.

- [ ] **Step 2 : les lancer, les voir échouer**

  Run : `npx vitest run src/core/dominos.test.ts`
  Expected : FAIL, `Cannot find module './dominos'` ou équivalent.

- [ ] **Step 3 : écrire `src/core/dominos.ts`** (sans import de three ni de cannon).

  Le tracé, l'algorithme que les tests ne fixent pas entièrement :
  - l'**ancre** : le point de départ, ou le domino `bout(c, x, z)` quand le doigt se pose à moins de `PRES_DU_BOUT` d'une extrémité (alors l'ancre est ce domino, déjà posé) ;
  - premier domino d'un tracé neuf : posé à l'ancre quand le doigt en est à `PAS / 2`, orienté vers le doigt ;
  - ensuite, tant que `dist(ancre, doigt) ≥ PAS` : le point `ancre + PAS × unité(doigt − ancre)` ; posé s'il est `libre` et dans `BORD` et sous `MAX_DOMINOS` ; l'ancre avance **même s'il est sauté** (la ligne reprend après l'obstacle) ; quand un domino est posé et que son prédécesseur dans ce tracé en a un avant lui, le prédécesseur prend l'angle de la corde (avant-dernier → nouveau) ;
  - `bout(c, x, z)` : le domino le plus proche de `(x, z)` à moins de `PRES_DU_BOUT` qui a **au plus un** voisin à moins de `PAS × 1.4` ; sa direction de sortie : depuis ce voisin vers lui (seul : son propre `a`, retourné de `π` si le point est derrière lui) ;
  - un toucher (`fin(true, yaw)` sans domino posé) : près d'un bout, le domino suivant de la ligne à `PAS` du bout ; sinon un domino à l'ancre d'angle `yaw` (la caméra le voit de face) ;
  - `couleurSuivante(c, 'arc')` = `c.d.length % 7` ; un indice reste lui-même.

- [ ] **Step 4 : les relancer, les voir passer**

  Run : `npx vitest run src/core/dominos.test.ts`
  Expected : PASS, 11 tests.

- [ ] **Step 5 : commit**

  ```bash
  git add src/core/dominos.ts src/core/dominos.test.ts
  git commit -m "Dominos : le tracé, le toucher, les bouts de ligne"
  ```

---

### Task 2 : la cascade debout — motifs, gomme, clochettes, annuler, sauvegarde, rembobinage

**Files :**
- Modify : `src/core/dominos.ts`, `src/core/dominos.test.ts`

**Interfaces :**
- Consumes : Task 1 (`Cascade`, `libre`, `couleurSuivante`, constantes).
- Produces :
  ```ts
  export type Motif = 'spirale' | 'coeur' | 'vague'
  export const MOTIFS: readonly Motif[]
  export function tracerMotif(m: Motif): { x: number; z: number }[]          // le chemin, centré en (0, 0), avant rotation
  export function poserMotif(c: Cascade, m: Motif, x: number, z: number, yaw: number, p: Pinceau): number
  export function gommer(c: Cascade, x: number, z: number, r?: number): number   // r = 0.45 ; dominos et bêtes retirés
  export function poserBete(c: Cascade, k: Animal, x: number, z: number, r: number): boolean
  export function clochette(c: Cascade, x: number, z: number): boolean        // bascule le domino sous le doigt (rayon 0.35)
  export class Historique {                                                  // 30 états
    avant(c: Cascade): void                                                  // à appeler AVANT chaque geste
    annuler(c: Cascade): boolean                                             // remet l'état d'avant, en place
    vider(): void
  }
  export const premier = (c: Cascade): number                                // 0, ou -1 si vide
  export function ecrire(c: Cascade): { v: 1; d: number[][]; a: (string | number)[][] }
  export function lire(o: unknown): Cascade
  export const estVide = (c: Cascade) => boolean
  export function delaisRelever(chute: (number | null)[]): number[]           // secondes ; null : resté debout
  export const RELEVER_S = 2.5, RELEVER_UN_S = 0.35
  export function noteClochette(k: number): number                           // MIDI, pour playNote('bell', …)
  ```

- [ ] **Step 1 : écrire les tests qui échouent** (`describe('les motifs, la gomme, la sauvegarde')`) :
  - `chaque motif tient sur la table et respecte l'écart` : pour chaque `m` de `MOTIFS`, `poserMotif(vide(), m, 0, 0, 0, 'arc')` → au moins 20 dominos, tous dans `BORD`, aucune paire à moins de `ECART`.
  - `chaque motif garde ses virages au rayon 0,6 m ou plus` : pour chaque motif, sur `tracerMotif(m)` rééchantillonné à `PAS`, le rayon du cercle par trois points consécutifs ≥ `0.6` (hors la séparation du cœur, voir Step 3).
  - `un motif posé au bord est réduit pour tenir` : `poserMotif(vide(), 'spirale', 4.5, 0, 0, 0)` → tous dans `BORD`.
  - `un motif saute les dominos déjà là` : une ligne existante traversant le centre ; `poserMotif(c, 'vague', 0, 0, 0, 0)` → aucune paire à moins de `ECART`.
  - `la gomme retire ce qui est sous le doigt, dominos et bêtes` : 10 dominos en ligne et une vache en `(1, 0)` ; `gommer(c, 1, 0)` retire la vache et les dominos à moins de `0.45`, rend leur nombre, garde l'ordre des autres.
  - `six bêtes au plus` : la 7e `poserBete` rend `false`.
  - `une clochette se pose et s'enlève d'un toucher` : `clochette(c, x0, z0)` → `g === true` ; encore → `false` ; loin de tout → rend `false` sans rien changer.
  - `annuler remet l'état d'avant le geste` : `h.avant(c)`, un tracé ; `h.annuler(c)` → `c` égale l'état d'avant (`toEqual`) ; une 31e annulation après 30 gestes ne remonte pas plus loin que 30.
  - `le premier domino : le plus ancien qui reste` : `premier(vide()) === -1` ; après `gommer` du domino 0, `premier(c) === 0` et c'est l'ancien domino 1.
  - `la sauvegarde relue à l'identique (au centimètre et au millième)` : `lire(JSON.parse(JSON.stringify(ecrire(c))))` → mêmes `x, z` à `0.005`, `a` à `0.0005`, `c`, `g`, bêtes.
  - `une sauvegarde abîmée se relit vide, jamais d'exception` : `lire(null)`, `lire({ v: 2 })`, `lire({ v: 1, d: 'x' })`, `lire({ v: 1, d: [[NaN, 0, 0, 0, 0]] })` (ce domino écarté), `lire({ v: 1, d: [[0, 0, 0, 99, 0]] })` (couleur hors 0..6 → écarté), `lire({ v: 1, a: [['licorne', 0, 0, 0]] })` (bête inconnue écartée).
  - `une sauvegarde trop longue est tronquée au plafond` : 5 000 dominos → `MAX_DOMINOS` ; 20 bêtes → `MAX_ANIMAUX`.
  - `estVide : ni domino ni bête`.
  - `relever : l'ordre inverse de la chute, en 2,5 s` : chute `[0, 0.1, 0.2, null]` → délais `d` avec `d[2] === 0`, `d[0] = RELEVER_S − RELEVER_UN_S`, `d[1]` entre les deux, `d[3] === 0` (resté debout : rien à faire, délai 0) ; une seule chute `[0]` → `[0]`.
  - `les clochettes chantent une gamme pentatonique qui monte puis redescend` : `noteClochette(0..15)` toutes dans la gamme de do majeur pentatonique (`n % 12` dans `{0, 2, 4, 7, 9}`), la suite monte strictement jusqu'à son sommet puis descend.

- [ ] **Step 2 : les lancer, les voir échouer**

  Run : `npx vitest run src/core/dominos.test.ts`
  Expected : FAIL, les nouvelles fonctions n'existent pas.

- [ ] **Step 3 : écrire le code**
  - Les motifs, à la taille de la table (le constructeur règle les nombres tant que les tests passent) : **spirale** d'Archimède du rayon 3,2 vers le rayon 1,0 (le premier domino dehors) ; **vague** : sinusoïde d'amplitude 0,6 et de longueur d'onde 4, sur 9 m (rayon minimal `λ² / (4π²A) ≈ 0,67`) ; **cœur** : deux branches qui partent d'un même domino en haut (le domino de tête, puis les deux premiers de chaque branche à `±35°`, à `PAS` de lui : la séparation, exclue du test des rayons) et se rejoignent à la pointe, chaque lobe au rayon ≥ 0,8.
  - `poserMotif` : `tracerMotif`, mis à l'échelle `min(1, (BORD − 0.2 − hypot(x, z)) / rayon du motif)` (borné à 0,5), tourné de `yaw`, posé à `PAS` par le même échantillonnage que le Traceur (angles par la corde, `libre`, plafond).
  - `ecrire` : `[round(x, 2), round(z, 2), round(a, 3), c, g ? 1 : 0]` et `[k, round(x, 2), round(z, 2), round(r, 3)]`.
  - `delaisRelever` : les tombés triés par chute décroissante, le `k`-ième (de `n`) commence à `k × (RELEVER_S − RELEVER_UN_S) / max(1, n − 1)`.
  - `noteClochette(k)` : la suite `[60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]`, montée puis descente (aller-retour).

- [ ] **Step 4 : les relancer, les voir passer**

  Run : `npx vitest run src/core/dominos.test.ts`
  Expected : PASS, 11 + 16 tests.

- [ ] **Step 5 : commit**

  ```bash
  git add src/core/dominos.ts src/core/dominos.test.ts
  git commit -m "Dominos : motifs, gomme, clochettes, annuler, sauvegarde, rembobinage"
  ```

---

### Task 3 : la physique, en vrai dans Node

**Files :**
- Create : `src/core/dominosphys.ts`, `src/core/dominosphys.test.ts`

**Interfaces :**
- Consumes : Task 1-2 (`Cascade`, `DOM`, `premier`, `poserMotif`).
- Produces :
  ```ts
  type Cannon = typeof import('cannon-es')
  export const PHYS = { G: 22, ITER: 12, F_SOL: 0.6, F_DOM: 0, POUSSEE: 4.5, PAS_S: 1 / 120, SEUIL_CHUTE: 0.94, SEUIL_TOMBE: 0.7, FIN_S: 90, CALME_S: 0.8 } as const
  export type Evt = { t: 'chute'; i: number; v: number } | { t: 'bete'; k: number }
  export interface Chute {
    readonly corps: import('cannon-es').Body[]
    readonly chute: (number | null)[]          // l'heure de chute de chaque domino (s), null : debout
    temps: number
    pousser(i: number): void
    pas(): Evt[]                                // un pas de PAS_S ; ce qui vient d'arriver
    tombe(i: number): boolean                   // couché (haut.y < SEUIL_TOMBE)
    calme(): boolean                            // tout dort (ou va sous 0,05 m/s) depuis CALME_S, ou temps > FIN_S
    front(): { x: number; z: number } | null    // le milieu des dominos en train de tomber
    toutTombe(): boolean
    actifs(): number                            // corps éveillés (la mesure)
  }
  export function chute(C: Cannon, c: Cascade): Chute
  ```

- [ ] **Step 1 : écrire les tests qui échouent** (`import * as C from 'cannon-es'` ; chaque test simule au plus `FIN_S` et chronomètre avec `performance.now()`, `console.log` du nombre de pas et des ms ; `{ timeout: 20000 }`) :
  - `debout, tout dort : rien ne tombe sans poussée` : une ligne de 20 ; 2 s simulées → aucun `chute`, `actifs() === 0` après 1 s.
  - `une ligne droite de 30 tombe jusqu'au dernier` : poussée du `premier`, `pas()` jusqu'à `calme()` → `toutTombe()`, `chute[29] !== null`, et les heures de chute croissent le long de la ligne.
  - `un demi-tour de rayon 0,6 passe` : 16 dominos en arc de rayon 0,6 sur 180°, précédés de 6 en ligne droite → `toutTombe()`.
  - `chacun des trois motifs tombe en entier` : `poserMotif(vide(), m, 0, 0, 0, 0)`, poussée du premier → `toutTombe()` (le cœur : les deux branches).
  - `un trou de 1 m arrête la vague` : 10 dominos, un vide de 1 m, 10 dominos → les 10 premiers tombés, aucun des 10 derniers.
  - `une bête au bout est touchée une fois` : une ligne de 10 et une vache à `PAS + 0.35` du dernier, dans l'axe → exactement un `{ t: 'bete', k: 0 }` dans tous les événements.
  - `chaque chute est annoncée une fois, avec sa vitesse` : sur la ligne de 30, 30 événements `chute` d'`i` distincts, `v > 0`.
  - `la cascade s'arrête : calme au plus tard à 90 s` : une poussée sur une ligne de 5 → `calme()` vrai avant `FIN_S`.
  - `le coût : 200 dominos, le pire pas` (mesure, pas un seuil dur dans Node) : le plafond en serpentin, log du pas moyen et du pire pendant la vague, et `actifs()` au plus fort.

- [ ] **Step 2 : les lancer, les voir échouer**

  Run : `timeout 120 npx vitest run src/core/dominosphys.test.ts`
  Expected : FAIL, `Cannot find module './dominosphys'`.

- [ ] **Step 3 : écrire `src/core/dominosphys.ts`**
  - Le monde : `SAPBroadphase`, `allowSleep = true`, gravité `−G`, `GSSolver.iterations = ITER` ; matériaux `sol` / `dom` avec les frottements de `PHYS` ; le sol : un `Plane` tourné de `−π/2`.
  - Un domino : `Body({ mass: 1, material: dom, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 })`, `Box(0.075, 0.46, 0.22)`, en `(x, 0.46, z)`, `setFromEuler(0, −a, 0)`, **endormi dès sa pose** (`sleep()`).
  - Une bête : un corps fixe (`mass: 0`), `Cylinder` de rayon 0,45 et hauteur 1 en `(x, 0.5, z)` ; son contact est lu au `collide` du corps (un domino `tombe` ou non), une fois par cascade.
  - `pousser(i)` : `wakeUp()` puis la vitesse angulaire de `Global Constraints`.
  - `pas()` : `world.step(PAS_S)`, `temps += PAS_S` ; pour chaque domino éveillé sans `chute`, `haut = quaternion.vmult(0, 1, 0)` ; `haut.y < SEUIL_CHUTE` → `chute[i] = temps` et l'événement avec `v = |angularVelocity|`.
  - `calme()` : vrai quand aucun corps n'est éveillé au-dessus de 0,05 m/s depuis `CALME_S`, ou `temps > FIN_S`.

- [ ] **Step 4 : les relancer, les voir passer**

  Run : `timeout 120 npx vitest run src/core/dominosphys.test.ts`
  Expected : PASS, 9 tests ; noter dans le registre les ms par test et le pire pas des 200.

  Si un motif ne tombe pas : régler sa forme dans `tracerMotif` (Task 2), jamais la physique ni une aide.

- [ ] **Step 5 : commit**

  ```bash
  git add src/core/dominosphys.ts src/core/dominosphys.test.ts src/core/dominos.ts
  git commit -m "Dominos : la vraie physique, testée dans Node"
  ```

---

### Task 4 : la table et les dominos dessinés

**Files :**
- Create : `src/core/dominos3d.ts`

**Interfaces :**
- Consumes : Task 1-2 (`Cascade`, `DOM`, `COULEURS`, `OR`, `MAX_DOMINOS`, `TABLE_R`, `premier`) ; `woodTex`, `Stage`, `T3` (`core/three3d.ts`) ; `critterKit` (`core/critters.ts`).
- Produces :
  ```ts
  export interface Plateau {
    poser(c: Cascade): void                                        // tout debout, d'après la cascade
    bouger(i: number, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number }): void
    fin(): void                                                    // instanceMatrix.needsUpdate, bornes
    betes: { obj: import('three').Object3D; k: Animal }[]          // dans l'ordre de c.a
    sauter(k: number, t: number): void                             // le bond de la bête k, t de 0 à 1
    table: import('three').Mesh                                    // pour le rayon du doigt
    dispose(): void
  }
  export async function plateau(stage: Stage, T: T3): Promise<Plateau>
  ```

- [ ] **Step 1 : écrire `dominos3d.ts`** depuis la maquette (`.maquette/dominos/demo.ts:117-148`) : l'herbe, la table (`CylinderGeometry(TABLE_R + 1.15, TABLE_R + 1.25, 0.34, 72)`, `woodTex(T, '#D8AE76', 3)`), le boudin ; un `InstancedMesh` de `RoundedBoxGeometry(DOM.T, DOM.H, DOM.W, 3, 0.03)` de capacité `MAX_DOMINOS` (`count` = le nombre posé), couleur par instance (`OR` pour une clochette) ; un `InstancedMesh` de grelots (sphère 0,11, or métallique) de même capacité, posé à `DOM.H / 2 + 0.13` dans le repère du domino ; le fanion vert planté à côté du `premier` (un mât et un triangle `#5EC97B`) ; les bêtes par `critterKit(T).make(k, 1.3)`, recréées par `poser` quand `c.a` change. Pas de test unitaire (three) : la vérification est le Step 2 et le bot.

- [ ] **Step 2 : vérifier la compilation**

  Run : `npx tsc -b`
  Expected : aucune erreur.

- [ ] **Step 3 : commit**

  ```bash
  git add src/core/dominos3d.ts
  git commit -m "Dominos : la table, les dominos en instances, les bêtes"
  ```

---

### Task 5 : la huitième création

**Files :**
- Modify : `src/core/creationsfil.ts:18-20` (`'dominos'` à la fin de `CREATIONS`), `src/core/creationsvides.ts` (+ test), `src/games/courrier-feuille.ts:49` (`'dominos'` à la fin de `JEUX_CREATION`)

**Interfaces :**
- Consumes : Task 2 (`lire`, `estVide`).
- Produces : `idCreation('dominos') === 'dominos'` ; `creationVide('dominos', json)`.

- [ ] **Step 1 : les tests qui échouent** (`creationsvides.test.ts`) :
  - dans `aucune sauvegarde : vide`, ajouter `'dominos'` à la liste ; dans `une sauvegarde illisible : pleine`, ajouter `'dominos'` ;
  - `la Cascade de Dominos : ni domino ni bête` : `creationVide('dominos', j({ v: 1, d: [], a: [] })) === true` ; un domino → `false` ; une bête seule → `false` ;
  - dans `creationsfil.test.ts`, le test `idCreation : un jeu de création…` : `idCreation('dominos') === 'dominos'`.

  Run : `npx vitest run src/core/creationsvides.test.ts src/core/creationsfil.test.ts`
  Expected : FAIL (`dominos` pleine par défaut ; `idCreation` rend `null`).

- [ ] **Step 2 : le code** : `CREATIONS` (le Worker et l'album suivent seuls) ; `creationVide` : `if (id === 'dominos') return estVide(lire(v))` (importe `lire`, `estVide` de `./dominos`) ; `JEUX_CREATION`.

- [ ] **Step 3 : vérifier**

  Run : `npx vitest run && npx tsc -b`
  Expected : tout PASS, y compris `worker/creations.test.ts` et `creationsenligne.test.ts` (ils énumèrent `CREATIONS`).

- [ ] **Step 4 : commit**

  ```bash
  git add src/core/creationsfil.ts src/core/creationsvides.ts src/core/creationsvides.test.ts src/games/courrier-feuille.ts
  git commit -m "Créations : la Cascade de Dominos, la huitième en ligne"
  ```

---

### Task 6 : le jeu — construire

**Files :**
- Create : `src/games/dominos.ts`
- Modify : `src/games/index.ts` (import, `GAMES`, l'univers `creer` après `coiffure`), `src/core/badges.ts` (`BADGE.dominos`), `scripts/play.mjs` (le scénario `dominos`), `scripts/touched.mjs` (`'dominos': ['src/games/dominos.ts', 'src/core/dominos.ts', 'src/core/dominosphys.ts', 'src/core/dominos3d.ts']`)

**Interfaces :**
- Consumes : Task 1-4 ; `mine`, `whoCards`, `paintCards`, `meButton`, `paintMe`, `trashButton`, `twoTaps`, `calm` (`core/mine.ts`) ; `Fingers`, `Spinner`, `perWidth`, `coast` (`core/touchcam.ts`) ; `createStage`, `loadPhysics`, `loader`, `fixedStep` ; `critterPortraits` ; `preloadCries`, `CRY`, `sfx`, `preloadSfx` ; `visible`, `handNow`.
- Produces : `export const dominos: GameDef` (`id: 'dominos'`, `name: 'La Cascade de Dominos'`, `icon: '🁢'` (l'icône du catalogue, jamais affichée en jeu), `sq: 'sq-mint'`, `cat: 'creatif'`, `noTier: true`, pas de `music`, `subtitle: 'Trace, pousse, regarde tout tomber'`) ; le crochet `window.__dm` (sous `__BOT`) :
  ```ts
  { cards: boolean; who: Who | null; ready: boolean; phase: 'make' | 'chute' | 'fin' | 'relever'; tool: Outil;
    n: number; betes: number; cloches: number; premier: { x: number; z: number } | null;
    pt(x: number, z: number): { x: number; y: number } | null;   // un point de la table à l'écran
    tombes: number; touchees: number; demo(): void; speed(k: number): void }
  ```

- [ ] **Step 1 : écrire le scénario du bot qui échoue** (`scripts/play.mjs`, après celui de l'aquarium, sur le modèle de `chateau`) :
  - efface `ferme:dominos*`, `openGame('La Cascade de Dominos', '__dm')`, carte de Joyce, attend `__dm.ready` ;
  - glisse de `pt(−4, 2)` à `pt(2, 2)` en 30 pas → `__dm.n` entre 12 et 15 ;
  - un toucher en `pt(0, −2)` → `n` + 1 ;
  - Clochette : touche le domino posé en `(−1.75 ± 0.3, 2)` (`pt` du domino d'indice 5, exposé par `__dm`) → `cloches === 1` ;
  - Animal : la vache, un toucher en `pt(3, 2)` → `betes === 1` ;
  - Motifs : la vague, un toucher en `pt(0, −3.5)` → `n` grandit d'au moins 15 ;
  - Gomme : un frottement sur `pt(0, −2)` → le domino seul disparu ;
  - Annuler → il revient ; Annuler encore → la vague (motif) disparaît ;
  - « Changer » → cartes ; Jade : `n === 0` ; « Changer » → Joyce : `n`, `betes`, `cloches` relus à l'identique.

  Run : `BOTS=dominos timeout 600 npm run test:play` (serveur `vite preview` sur 4188 lancé avant, en arrière-plan, borné)
  Expected : FAIL, la tuile « La Cascade de Dominos » introuvable.

- [ ] **Step 2 : écrire le jeu (construction)** — l'habillage et les icônes repris de la maquette (`.maquette/dominos/demo.ts:17-82`), le CSS dans le jeu comme pour le Château (`dm-` partout) :
  - les cartes Jade / Joyce (`whoCards('dm')`, `paintCards(arena, box, BADGE.dominos)`), la scène créée au choix (`createStage(arena, { sky: '#BFE6F7', fov: 38, cam: [0, 12.2, 11.4], target: [0, 0, 0], hemi: ['#FFF9EE', '#9E7D58', 1.05], sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 }, fill: 0.45, exposure: 1.04 })`), la table tourne autour de son axe (`Spinner({ max: 3, sign: -1, perPx: perWidth(canvas, 160, 0.5) })`, `coast(spin, dt, 0.08)`), la caméra fixe ;
  - les outils : `tracer` (départ) · `cloche` · `animal` (tiroir des dix portraits au-dessus de la palette, la vache par défaut, le dernier choisi retenu pendant la partie) · `motifs` (tiroir de trois icônes) · `gomme` · `annuler` (un bouton, pas un outil) ; la palette : arc-en-ciel puis les sept ; à droite `meButton('dmMe', 'dm-me', 'Changer')` et `trashButton('dmReset', 'dm-reset', 'Tout effacer')` (`twoTaps` : `vide()`, `Historique.vider()`, `box.effacer(who)`) ; en bas à droite Pousser (`.dm-big`, Task 7) ;
  - les doigts (`Fingers<{ kind: 'outil' | 'tourner' }>`) : un doigt seul applique l'outil (tracer : `Traceur` au `pointerdown`, `move`, `fin(tap = moved < 12 px)` ; gomme : `gommer` à chaque mouvement ; cloche, animal, motifs : au toucher) ; **un second doigt** fait passer les deux en `tourner` — si le tracé du premier a moins de 250 ms, `Historique.annuler` le défait (Review Focus 1) ; le doigt qui reste après deux ne fait rien ;
  - `Historique.avant(c)` avant chaque geste qui change la cascade ; chaque changement → `plateau.poser(c)` puis `save()` (`box.save(who, () => ecrire(c))`, `mine('dominos', { delay: 600 })`) ;
  - le son des gestes : `sfx('drop', …)` par domino posé (au plus un par 40 ms), `sfx('pluck')` à la clochette, `cry` de la bête posée (`preloadCries` des dix à l'ouverture), `sfx('whoosh')` à la gomme ;
  - au plafond, la palette prend la classe `.plein` 0,6 s (grisée, sans chiffre) ;
  - `leave(s)` (Changer, sortie) : remet tout debout (`plateau.poser(c)`), `save`, `box.flush()`, `box.snap(stage, who, { vide: estVide(c) })`, `stage.dispose()` ;
  - le catalogue : `index.ts` (import, `GAMES`, `creer` après `coiffure`), la vignette `BADGE.dominos` (`viewBox 0 0 48 48`, formes pleines : trois dominos qui penchent en couleur, le dernier d'or).

- [ ] **Step 3 : vérifier**

  Run : `npx tsc -b && npm run lint && npx vitest run && BOTS=dominos timeout 600 npm run test:play`
  Expected : aucune erreur ; le scénario `dominos` PASS. Regarder une capture de la construction (format tablette 1280 × 800) : la ligne, la vache, la clochette, les outils comme sur la maquette.

- [ ] **Step 4 : commit**

  ```bash
  git add src/games/dominos.ts src/games/index.ts src/core/badges.ts scripts/play.mjs scripts/touched.mjs
  git commit -m "Dominos : le jeu, construire"
  ```

---

### Task 7 : le jeu — pousser, la vague, la fin, relever

**Files :**
- Modify : `src/games/dominos.ts`, `scripts/play.mjs`

**Interfaces :**
- Consumes : Task 3 (`chute`, `Chute`, `Evt`, `PHYS`), Task 2 (`delaisRelever`, `noteClochette`, `RELEVER_S`), Task 4 (`Plateau.bouger`, `sauter`), Task 6 (l'état du jeu, `__dm`).
- Produces : les phases `make → chute → fin → relever → make` ; `__dm.tombes`, `__dm.touchees`, `__dm.phase`.

- [ ] **Step 1 : prolonger le scénario du bot** (il échoue : Pousser ne fait rien) :
  - sur la cascade de Joyce, `__dm.speed(3)`, clic `#dmGo` → `phase === 'chute'` ; attend `phase === 'fin'` (120 s au plus) → `tombes ≥ 12` (la ligne tracée tombe), `touchees === 1` (la vache au bout) ;
  - clic `#dmGo` (devenu Relever) → `phase === 'relever'` puis `'make'` ; `tombes === 0` ;
  - un toucher sur `__dm.premier` → `phase === 'chute'` ; **Menu pendant la chute** ; `creationDe('joyce', 'dominos')` (la photo est partie) ; rouvert : la sauvegarde de Joyce relue a le même `n` qu'avant la chute, et `__dm.tombes === 0` (Review Focus 2) ;
  - « Tout effacer » (deux touchers) → `n === 0` ; `sansCreation('joyce', 'dominos')`.

  Run : `BOTS=dominos timeout 600 npm run test:play`
  Expected : FAIL à `phase === 'chute'` (Pousser ne fait rien encore).

- [ ] **Step 2 : la vague**
  - Pousser (`#dmGo`) ou un toucher à moins de 40 px du `premier` à l'écran (outil `tracer`) : `loadPhysics()` déjà chargé, `chute(C, c)`, `pousser(premier(c))`, phase `chute` ; outils, palette, Changer, Effacer cachés (`data-phase="chute"`, comme la maquette `data-s="cascade"`) ; le gros bouton devient Relever (`.dm-rel`, icône de la maquette) ;
  - la boucle : `fixedStep(PHYS.PAS_S, 8)` autour de `ch.pas()`, chaque corps éveillé recopié par `plateau.bouger` ; les événements : `chute` → `impact(force(v), { matter: 'bois' })` au plus un par 30 ms, et pour une clochette `playNote('bell', noteClochette(k++), ac.currentTime, 0.8, 0.35)` ; `bete` → `sauter` (un bond de 0,6 s, `ctx.after`) et `cry(CRY[k])` ;
  - la caméra : sa cible glisse (amorti `1 − exp(−3 dt)`) vers `ch.front()` ; position = cible + `(−dz × 3.6 − dx × 2.2, 4.4, dx × 3.6 − dz × 2.2)` dans le repère de la direction de la vague (la maquette, `demo.ts:207-210`) ; sans front, retour vers la vue de construction ;
  - `ch.calme()` → phase `fin` : la caméra remonte sur la table ; `ch.toutTombe()` → `confetti()` ; le bouton Relever pulse (classe `.pulse`) ;
  - Relever (pendant la chute ou à la fin) : phase `relever` ; chaque domino tombé repart de sa pose vers sa pose debout (position lerp, quaternion slerp, une courbe `easeOutBack` douce) selon `delaisRelever(ch.chute)`, en `RELEVER_UN_S` ; `sfx('whoosh', { rate: 1.4 })` au départ ; au bout, `ch` jeté, `plateau.poser(c)`, phase `make` ;
  - la pause globale fige tout (`createStage` arrête sa boucle ; rien sur `setTimeout`) ; quitter pendant `chute`, `fin` ou `relever` : `leave` remet tout debout avant la photo.

- [ ] **Step 3 : vérifier**

  Run : `npx tsc -b && npm run lint && npx vitest run && BOTS=dominos timeout 600 npm run test:play`
  Expected : PASS. Regarder deux captures : la vague (caméra au front), la fin (la vache en l'air, confettis).

- [ ] **Step 4 : commit**

  ```bash
  git add src/games/dominos.ts scripts/play.mjs
  git commit -m "Dominos : pousser, la vague qui se suit, la fin, relever"
  ```

---

### Task 8 : la main, l'affiche, la mesure, la doc

**Files :**
- Modify : `src/games/dominos.ts` (`hand`, `__dm.demo`), `scripts/posters.mjs` (`STAGE.dominos`), `CLAUDE.md`, `README.md`, `ROADMAP.md`, `.maquette/dominos/` (ajoutée au dépôt comme les maquettes d'avant)
- Create : `public/assets/affiches/dominos.webp`

- [ ] **Step 1 : la main** : cartes → `{ choose: visible(root, '.dm-card') }` ; `make` et table vide → `{ trace: [pt(−3, 1), pt(−1, 1.6), pt(1, 1), pt(2.5, 0.4)] }` ; `make`, 5 dominos ou plus, jamais poussée depuis l'ouverture → `{ tap: visible(root, '#dmGo') }` ; `chute`, `relever` → `null` ; `fin` → `{ tap: visible(root, '#dmGo') }`.

- [ ] **Step 2 : l'affiche** : `__dm.demo()` pose le serpentin de la maquette (`ETAPES` de `demo.ts:87`), une clochette sur neuf, la vache au bout, puis pousse et fige l'image quand ~55 % sont tombés (la maquette `cascade`) ; `STAGE.dominos` sur le modèle de `chateau` (`ready: () => window.__dm && window.__dm.cards`, cache `.dm-tools,.dm-pal,.dm-me,.dm-reset,.dm-big`).

  Run : `ONLY=dominos timeout 300 node scripts/posters.mjs`
  Expected : `public/assets/affiches/dominos.webp` écrit ; **la regarder** (la vague à mi-course, lisible en tuile).

- [ ] **Step 3 : la mesure (règle 6, spec § 7)** : un script `.verify-dominos-perf.mjs` (Chromium du projet, `--use-angle=d3d11`, 1280 × 800, DPR 1,5, `Emulation.setCPUThrottlingRate` à 4) : 200 dominos en serpentin par `__dm`, poussée, et pendant la vague le pas de physique moyen et le pire (mesurés dans le jeu sous `__BOT` : `__dm.mesure`), le temps d'une image. Plafond tenu si le pire pas reste sous 4 ms ; sinon `MAX_DOMINOS` baisse (ruling au registre, tests de Task 1 ajustés). Durée annoncée avant, `timeout` à 3 fois.

- [ ] **Step 4 : la doc** :
  - `CLAUDE.md` : règle 3 (« les PHOTOS des **huit** créations (… Salon de coiffure, **Cascade de Dominos**) ») ; la table du socle : une ligne `dominos.ts` + `dominosphys.ts` + `dominos3d.ts` (« la Cascade de Dominos : la cascade debout et sa sauvegarde — testée ; la vraie physique, sans aide, testée dans Node ; la table et les instances ») ; la ligne de `mine.ts` (la liste des créations) ; la ligne de `creationsfil.ts` si elle les compte ;
  - `README.md` : le jeu dans Créer, la huitième création ;
  - `ROADMAP.md` : la Cascade de Dominos ✅ (sans date ni commit) et, dans la liste du père pour la tablette, « la Cascade de Dominos : la vague fluide avec la table pleine (`?fps`) ».

- [ ] **Step 5 : vérifier et commit**

  Run : `npm run build && npm run lint && npx vitest run && timeout 900 npm run test:smoke && BOTS=dominos timeout 600 npm run test:play`
  Expected : tout PASS.

  ```bash
  git add src/games/dominos.ts scripts/posters.mjs public/assets/affiches/dominos.webp CLAUDE.md README.md ROADMAP.md .maquette/dominos/ docs/superpowers/specs/2026-12-04-cascade-dominos-design.md docs/superpowers/plans/2026-12-04-cascade-dominos.md
  git commit -m "Dominos : la main, l'affiche, la mesure, la doc"
  ```

---

## Après les tâches

La revue de toute la branche (un relecteur neuf), une passe de corrections, puis `node scripts/touched.mjs origin/main` (attendu : `dominos` et `courrier`, car `courrier-feuille.ts` est touché) : leurs bots, le smoke, et l'accord du père avant l'envoi sur `main`.
