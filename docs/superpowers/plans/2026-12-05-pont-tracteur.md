# Le Pont du tracteur — plan d'exécution (lot 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** un jeu Jouer jouable jusqu'à l'écran de fin : poser un pont de planches sur six rivières, le tracteur traverse, un pont mal fait casse.

**Architecture :** la logique pure et la simulation cannon-es (injectée) dans `src/core/pont.ts`, testées sous Vitest avec la vraie physique ; la scène, le geste et les manches dans `src/games/pont.ts`, sur `createStage` + `arcade` comme la Tour de Glace ; le diorama repris de `.maquette/pont/demo.ts`.

**Tech Stack :** TypeScript strict, three.js (`core/three3d`), cannon-es 0.20 (`loadPhysics()`), Vitest, Playwright (bots).

**Spec :** `docs/superpowers/specs/2026-12-05-pont-tracteur-design.md`

## Global Constraints

- Français partout (textes, commentaires, commits), tutoiement, aucun texte à lire en jeu.
- Jamais `setTimeout` pour piloter le jeu : `game.after` (arcade) ou `ctx.after`.
- Pas fixe `DT = 1/120`, 30 itérations ; `fixedStep(DT, 8)`.
- Raideur de flexion 150, couple de rupture 14, force de rupture 120 (§ 5 de la spec).
- `NEAR = 0.9` : le « presque » (la largeur 2 en tablier seul, 85 %, n'en est pas un ; la 3, 97 %, en est un).
- Niveaux : easy {start 2, max 4, cœurs 4, marge 3} · med {2, 5, 3, 2} · exp {3, 6, 3, 1}. `RIVERS = 6`.
- Préfixe CSS `.pnt-`, accroche `window.__pnt` sous `__BOT` seulement.
- Ne pas toucher `src/core/farm3d.ts` ni `src/core/tracteur.ts`.
- `@version` = `date "+%Y-%m-%d %H:%M"` sur chaque fichier touché au commit ; pas de push.
- Navigateur : verrou `C:/Users/thiba/TLD/.navigateur.lock` pris et rendu dans la même commande ; port 4191.

## Review Focus

1. Retirer une planche du milieu → celles qui ne tiennent plus reviennent aussi dans la pile (test `prune`).
2. Deux doigts : le second ne pose rien, le premier garde son geste (`pointerId`).
3. Pause pendant la traversée : la physique s'arrête (la boucle de `createStage` est figée) et reprend sans saut (`fixedStep` borne le rattrapage).
4. Rejouer / quitter pendant le ralenti de la casse : le nettoyage est idempotent, plus aucun timer (`game.after` meurt avec `game.dispose`).
5. Une planche posée sur une cheville déjà occupée par la même planche → refusée (test `canPlace` doublon, dans les deux sens).

---

### Task 1 : le treillis et les règles (pur)

**Files :** Create `src/core/pont.ts`, `src/core/pont.test.ts`

**Interfaces — Produces :**
```ts
export const L = 1, H = 0.12, RH = Math.sqrt(3) / 2, DT = 1 / 120, NEAR = 0.9, RIVERS = 6
export type Peg = [number, number]            // [rangée, colonne]
export type Span = [Peg, Peg]
export const pegKey: (p: Peg) => string
export const spanKey: (s: Span) => string     // indépendant de l'ordre
export const pegPos: (r: number, k: number) => { x: number; y: number }
export interface Lattice { n: number; pegs: Peg[]; anchors: Peg[] }
export function lattice(n: number): Lattice   // rangées 0, +1, −1, −2 ; ancrages [0,0] [0,n] [−1,0] [−1,n−1]
export function neighbors(lat: Lattice, p: Peg): Peg[]   // à distance L, dans le treillis
export const isRoad: (s: Span) => boolean
export function held(lat: Lattice, spans: Span[]): Set<string>
export function canPlace(lat: Lattice, spans: Span[], a: Peg, b: Peg): boolean
export function prune(lat: Lattice, spans: Span[]): Span[]   // garde ce qui tient à un ancrage
export function roadComplete(n: number, spans: Span[]): boolean
export interface TierRule { start: number; max: number; hearts: number; margin: number }
export const TIERS: Record<'easy' | 'med' | 'exp', TierRule>
export function nextWidth(rule: TierRule, width: number, firstTry: boolean): number
export function reference(n: number): Span[]
export function budget(n: number, margin: number): number   // reference(n).length + margin
```

- [ ] **Step 1 : tests** (`pont.test.ts`) — `lattice(3)` : 4 + 3 + 3 + 2 = 12 chevilles ; `neighbors` de [0,1] dans `lattice(3)` = [0,0] [0,2] [1,0] [1,1] [−1,0] [−1,1] (6) ; de [0,0] = [0,1] [1,0] [−1,0] ; `canPlace` : depuis un ancrage vers une voisine ✓, depuis une cheville non tenue ✗, vers une non-voisine ✗, doublon dans les deux sens ✗ ; `prune` : tablier [0,0]→[0,1]→[0,2] + [0,2]→[−1,1], retirer [0,0]→[0,1] laisse vide (rien ne tient) ; `roadComplete(3)` seulement avec les trois planches du tablier ; `nextWidth` : easy 4 du premier coup reste 4, 2 du premier coup → 3, après chute → même ; `reference(n).length` = 2, 5, 6, 11, 16 pour n = 2…6, chaque référence `prune`-stable et symétrique ; `budget(4, 2)` = 8.
- [ ] **Step 2 :** `npx vitest run src/core/pont.test.ts` → échec (module absent).
- [ ] **Step 3 :** écrire le module. `neighbors` par distance (|d − L| < 1e-6). `prune` : parcours des chevilles depuis les ancrages. Références mesurées (recherche exhaustive des sous-ensembles symétriques du treillis dessous, `.verify-pont-ref3.mjs`) — le tablier plus :
  - 2 : rien (85 %) · 3 : [0,1]–[−1,0], [0,2]–[−1,2] (53 %) · 4 : [0,1]–[−1,0], [0,3]–[−1,3] (79 %)
  - 5 : [0,1]–[−1,0], [0,4]–[−1,4], [0,2]–[−1,1], [0,3]–[−1,3], [−1,0]–[−1,1], [−1,4]–[−1,3] (71 %)
  - 6 : [0,1]–[−1,0], [0,5]–[−1,5], [0,2]–[−1,1], [0,4]–[−1,4], [0,2]–[−1,2], [0,4]–[−1,3], [0,3]–[−1,2], [0,3]–[−1,3], [−1,0]–[−1,1], [−1,5]–[−1,4] (85 %)
- [ ] **Step 4 :** les tests passent.

### Task 2 : la simulation

**Files :** Modify `src/core/pont.ts`, `src/core/pont.test.ts`

**Interfaces — Produces :**
```ts
export interface Plank { span: Span; road: boolean; body: CANNON.Body; broken: boolean; stress: number }
export interface Pin { c: CANNON.PointToPointConstraint; bend: CANNON.Constraint; planks: Plank[]; hinge: boolean; dead: boolean; at: { x: number; y: number } }
export interface Sim {
  world; planks: Plank[]; pins: Pin[]; chassis; rear; front; t: number; peak: number
  /** Un pas ; renvoie les chevilles qui ont craqué ou sauté à ce pas (sons, éclats). */
  step(drive: boolean): { cracked: Pin[]; snapped: Pin[] }
  /** 'roule' | 'passe' (le châssis a franchi n + 1,2) | 'tombe' (y < −1,6). */
  verdict(): 'roule' | 'passe' | 'tombe'
}
export const TRACTOR = { X0: -2.2, RR: 0.31, RF: 0.17 }
export function buildSim(C: typeof CANNON, n: number, spans: Span[]): Sim
export function crossing(C: typeof CANNON, n: number, spans: Span[], maxT?: number): { ok: boolean; peak: number; broken: number }
```

- [ ] **Step 1 : tests** — `crossing` : tablier seul tient à 2 et 3 (pic ≥ `NEAR` à 3, < `NEAR` à 2), casse à 4 ; chaque `reference(n)` pour n = 2…6 tient avec pic < 0,9 ; un pas moyen < 1 ms pour `reference(6)` ; un pont vide → `tombe`.
- [ ] **Step 2 :** échec attendu.
- [ ] **Step 3 :** porter `buildSim` de `.maquette/pont/physique.ts` (mêmes valeurs), avec : ancrages pris de `lattice(n)`, `step` qui renvoie `cracked`/`snapped`, `verdict`, `at` (la position de la cheville, pour les éclats). Le ressort de flexion : la classe `Bend` de la maquette (une `RotationalEquation`, `setSpookParams(150, 4, DT)`).
- [ ] **Step 4 :** les tests passent ; commit `Pont : le treillis, les ponts de référence et la physique, testés`.

### Task 3 : le jeu

**Files :** Create `src/games/pont.ts` ; Modify `src/styles/global.css` (bloc `.pnt-`)

**Interfaces — Consumes :** Task 1 et 2 ; `createStage`, `loader`, `loadPhysics`, `fixedStep`, `woodTex` (three3d) ; `pieceKit` (farm3d : `tractor`, `appleTree`, `bush`, `haystack`, `barn`) ; `critterKit`, `CRY`, `cry` ; `particles`, `camShake`, `toScreen` (scene3d) ; `arcade` ; `sfx`, `preloadSfx`, `impact` ; `ICON`.
**Produces :** `export const pont: GameDef` (id `pont`, cat `action`, music `meadow`, sq `sq-sky`) ; `window.__pnt = { phase, width, budget, used, round, build(spans: Span[]), go() }` sous `__BOT`.

- [ ] **Step 1 :** la scène — reprendre de `demo.ts` : `earthTex`, `canyon(stage, n)` (reconstruit à chaque rivière, l'ancienne libérée), l'eau, le décor de la ferme, les chevilles (points, anneau jaune de la cible, boulons dorés), la caméra cadrée sur la largeur. Le tracteur (`pieceKit.make('tractor')` × 0,55) avec une botte de foin dans le godet ; l'animal à droite.
- [ ] **Step 2 :** le geste — `pointerdown` sur l'arène : la cheville tenue la plus proche à l'écran (≤ 9 % de la largeur de l'arène) démarre un glissé (son `pointerId`, `pointermove`/`pointerup` sur `window`) ; sinon la planche la plus proche du doigt (≤ 5 %) est retirée (`prune`, son `pluck`). Fantôme : planche translucide de la cheville vers la voisine la plus proche du doigt ; lâcher → `canPlace` et pile non vide → pose (`sfx('chop')`, petite poussière) ; sinon rien (`sfx('error', {vol: .3})` si la pile est vide).
- [ ] **Step 3 :** la pile (une icône de planche par planche, `.used` en creux) et ▶ (`.pnt-go`, visible quand `roadComplete`, pulse à l'arrivée).
- [ ] **Step 4 :** la traversée — `buildSim` à ▶ ; `fixedStep(DT, 8)` ; rendu : position de repos + (physique − repos) × 3 pour les planches et la hauteur du tracteur ; couleur bois → orange → rouge selon `stress`, grincement (`sfx('creak')`) quand une planche passe 0,6 (au plus un toutes les 0,4 s) ; `cracked` → `sfx('chop')` + éclats ; `snapped` → `impact` + secousse ; `verdict` 'passe' → l'animal saute, `cry`, confettis, `game.hit()` si premier essai (sinon `hit(1, {silent})`), « Ouf ! » si pic ≥ `NEAR` (planches rouges qui clignotent en blanc) ; 'tombe' → `stage.timeScale = 0.35`, plouf (particules), `game.hurt()` ; dernière vie → `game.end` avec `outroMs: 2600`, sinon après 2,2 s le pont revient tel que construit.
- [ ] **Step 5 :** les manches — 6 rivières ; `nextWidth` ; animal tiré dans `CRY` sans répétition ; fin à 6 traversées : la caméra recule, `game.end({ title, msg, outroMs: 2400 })` ; étoiles 3 = 6, 2 = 4–5, 1 sinon ; score = traversées (`plainScore`).
- [ ] **Step 6 :** `hand` : construction sans planche → `{ drag: [boulon [0,0], cheville [0,1]] }` en `toScreen` ; ▶ visible → `{ tap: visible(root, '.pnt-go') }` ; sinon `null`.
- [ ] **Step 7 :** nettoyage idempotent (`dead`, `stage.keep({ dispose })` pour les écouteurs de `window`, `game.dispose`, `delete window.__pnt`).
- [ ] **Step 8 :** `npm run build` et `npm run lint` passent.

### Task 4 : le catalogue, la vignette, le bot, l'affiche

**Files :** Modify `src/games/index.ts`, `src/core/badges.ts`, `scripts/play.mjs`, `scripts/touched.mjs`, `scripts/posters.mjs` ; Create `public/assets/affiches/pont.webp`

- [ ] **Step 1 :** `pont` dans GAMES et dans l'univers Jouer ; `BADGE.pont` (viewBox 0 0 48 48, formes pleines : une arche de planches en triangles sur l'eau, le tracteur dessus) ; `OWN.pont = ['src/games/pont.ts', 'src/core/pont.ts']`.
- [ ] **Step 2 :** le scénario `pont` de `play.mjs` : ouvrir « Le Pont du tracteur » (`__pnt`, niveau facile) ; première rivière : tablier seul si la largeur ≥ 4 sinon `reference`, puis ▶ ; à chaque rivière `build(reference(width))` + `go()` ; une fois un tablier seul sur une largeur ≥ 4 pour voir la casse et le cœur perdu ; jusqu'à `finDe`.
- [ ] **Step 3 :** `STAGE.pont` de `posters.mjs` : rivière de 4, le pont de référence, le tracteur au milieu (`__pnt.go()` puis attente) ; `ONLY=pont node scripts/posters.mjs` ; REGARDER l'image.

### Task 5 : vérifier et livrer

- [ ] `npm run build`, `npm run lint`, `npm test`.
- [ ] Sous le verrou, port 4191 : captures (construire, traverser, casser) regardées ; le bot `BOTS=pont PORT=4191 npm run test:play` ; la mesure ×4 (CPU ralenti, `?fps`, durée d'image pendant la traversée) ; le smoke complet.
- [ ] `CLAUDE.md` (la ligne `pont.ts` du socle), `ROADMAP.md` (sans date), `README.md` (la liste des jeux) ; supprimer les `.verify-*.mjs`.
- [ ] Commit(s) en français, `@version` sur chaque fichier touché ; pas de push ; demander au père l'envoi sur `main`.
