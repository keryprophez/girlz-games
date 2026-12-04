# UPDATE NEON 03.12

Archive complète de toutes les modifications réalisées le 03/12/2026 (commits `9536010` à `5c28fc8`), retirées de la branche principale pour revenir à l'état propre `42f00c7` en attendant la relecture par Claude.

## Relu le 04/12 : ce qui en est repris

Repris à la main (pas de cherry-pick : chaque commit mêlait plusieurs chantiers), sans rien d'autre autour :

- **Worker du Courrier** : un dessin doit être un vrai PNG (signature de 8 octets, sinon 415) ; un fichier lu part en flux depuis R2. Sans les photos de créations ni le limiteur.
- **Bots muets** : `--mute-audio` pour le smoke, les bots et les affiches ; pas de voix lue sous `__BOT` (`core/voice.ts`), synthèse neutralisée dans le smoke.
- **`bumpyNormal`** (`core/three3d.ts`) : le flou 5 × 5 en deux passes, même texture (4 ms → 0,7 ms par texture, mesuré sur PC).
- **Écran « Oups »** (`GameHost.tsx`) : la cause dans la console avec le nom du jeu, le bruit « ResizeObserver loop » ignoré. Sans la ligne technique à l'écran.

Le reste attend la décision du père : la liste est dans `ROADMAP.md`, « Le lot d'un autre agent ».

## Commits archivés (`42f00c7..5c28fc8`)

- 5c28fc8 (2026-12-04) : Corrige Dominos, Goûter 3D, Salon de coiffure, Tour de Glace et ouverture
- 727b123 (2026-12-03) : Le Goûter 3D, fix Dominos & animations, fluidité 3D et Salon (libre, barrettes, miroir)
- 986505f (2026-12-03) : Échecs à deux, Le Goûter à partager et Cascade de Dominos 3D
- 33232b0 (2026-12-03) : Scripts : ignore les fichiers *.test.ts dans touched.mjs
- 5039161 (2026-12-03) : Produit A, B, C : créations dans le Courrier, Coin parent local, mode À deux (Puzzle & Cache-Cache)
- 9536010 (2026-12-03) : Optimisations techniques : code-splitting des 39 jeux, GPU 3D, stockage et Worker Courrier

## Résumé par chantier (pour tri sélectif par Claude)

1. **Optimisations techniques (`9536010`)**
   - Code-splitting dynamique des jeux (`src/games/index.ts`, `src/components/GameHost.tsx`)
   - Protection `sharedGpu` contre la libération prématurée de ressources partagées (`src/core/three3d.ts`)
   - `bumpyNormal` séparable, rate-limit `COURRIER_LIMITER` + streaming R2 dans le Worker (`worker/courrier.ts`, `wrangler.jsonc`)
   - Silence des bots headless (`src/core/voice.ts`, `scripts/smoke.mjs`, `scripts/play.mjs`, `scripts/posters.mjs`)

2. **Produit A/B/C (`5039161`, `33232b0`)**
   - Polaroïds de créations joignables dans le Courrier (`src/core/creations.ts`, `src/games/courrier-feuille.ts`)
   - Coin parent local sans compte ni réseau (`src/core/parent.ts`, `src/components/ParentCorner.tsx`)
   - Mode « À deux » sur Puzzle et Cache-Cache (`src/games/hideseek.ts`, `src/games/jigsaw.ts`)

3. **Nouveaux jeux & ajouts (`986505f`, `727b123`, `5c28fc8`)**
   - **Les Échecs à deux** (`src/core/chess.ts`, `src/games/echecs.ts`)
   - **Le Goûter 3D** (`src/core/fractions.ts`, `src/games/gouter.ts`)
   - **Cascade de Dominos 3D** (`src/core/dominos.ts`, `src/games/dominos.ts`)
   - **Pass fluidité 3D** : `differences.ts`, `mirror.ts` (`InstancedMesh`), `winter.ts` (regroupement chalet/sapins)
   - **Le Salon de coiffure** : barrettes 3D, mode Salon libre, bouton Miroir (`src/core/salon.ts`, `src/core/salon3d.ts`, `src/core/salonobj3d.ts`, `src/games/coiffure.ts`)
   - **Animations d'ouverture** (`src/components/Home.tsx`, `src/styles/global.css`, `src/core/juice.ts`)

> **Note :** Les deux affiches binaires générées (`public/assets/affiches/dominos.webp` et `public/assets/affiches/gouter.webp`) ne sont pas incluses en texte brut ci-dessous, mais restent intactes dans l'historique Git au commit `5c28fc8`.

## Fichiers touchés (`git diff --stat 42f00c7..5c28fc8`)

```
public/assets/affiches/dominos.webp |  Bin 0 -> 22148 bytes
 public/assets/affiches/gouter.webp  |  Bin 0 -> 13458 bytes
 scripts/play.mjs                    |   67 +-
 scripts/posters.mjs                 |   12 +-
 scripts/smoke.mjs                   |    3 +-
 scripts/touched.mjs                 |    6 +-
 src/components/Facteur.tsx          |    2 +-
 src/components/GameHost.tsx         |   63 +-
 src/components/Home.tsx             |   26 +-
 src/components/ParentCorner.tsx     |  191 ++++++
 src/core/badges.ts                  |   22 +-
 src/core/chess.test.ts              |   10 +-
 src/core/chess.ts                   |   20 +
 src/core/cire.ts                    |   38 ++
 src/core/courrier.ts                |    5 +-
 src/core/courrierenligne.ts         |   31 +-
 src/core/courrierfil.ts             |   20 +-
 src/core/creations.test.ts          |   45 ++
 src/core/creations.ts               |  123 ++++
 src/core/dominos.test.ts            |   71 ++
 src/core/dominos.ts                 |  244 +++++++
 src/core/drawguess.ts               |    9 +-
 src/core/fractions.test.ts          |   42 ++
 src/core/fractions.ts               |  113 ++++
 src/core/hama3d.ts                  |    7 +-
 src/core/juice.ts                   |    7 +-
 src/core/mine.test.ts               |   17 +
 src/core/mine.ts                    |   18 +-
 src/core/parent.test.ts             |   81 +++
 src/core/parent.ts                  |  191 ++++++
 src/core/posters.ts                 |    3 +-
 src/core/salon.test.ts              |   12 +
 src/core/salon.ts                   |   44 +-
 src/core/salon3d.ts                 |  156 ++++-
 src/core/salonobj3d.ts              |   87 ++-
 src/core/scene3d.ts                 |  104 ++-
 src/core/three3d.test.ts            |   50 ++
 src/core/three3d.ts                 |   69 +-
 src/core/types.ts                   |    7 +
 src/core/utils.ts                   |    1 +
 src/core/voice.ts                   |    5 +-
 src/core/winter.ts                  |  117 +++-
 src/games/catalog.test.ts           |   47 ++
 src/games/coiffure.ts               |  177 ++++-
 src/games/courrier-envoi.ts         |   16 +-
 src/games/courrier-feuille.ts       |   92 ++-
 src/games/differences.ts            |   14 +-
 src/games/dominos.ts                |  628 ++++++++++++++++++
 src/games/echecs.ts                 |  205 +++++-
 src/games/gouter.ts                 | 1235 +++++++++++++++++++++++++++++++++++
 src/games/hideseek.ts               |  145 ++--
 src/games/index.ts                  |  304 +++++++--
 src/games/jigsaw.ts                 |   14 +-
 src/games/mirror.ts                 |   33 +-
 src/games/taquin.ts                 |    6 +-
 src/main.tsx                        |    3 +
 src/styles/global.css               |  184 +++++-
 worker/courrier.test.ts             |   14 +-
 worker/courrier.ts                  |   41 +-
 worker/headers.ts                   |    4 +-
 wrangler.jsonc                      |    5 +-
 61 files changed, 4938 insertions(+), 368 deletions(-)
```

## Diff complet unifié (`42f00c7..5c28fc8`)

````diff
diff --git a/scripts/play.mjs b/scripts/play.mjs
index 4d02eb0..ba4a2ed 100644
--- a/scripts/play.mjs
+++ b/scripts/play.mjs
@@ -64,14 +64,14 @@ const browser = await chromium.launch({
   ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH }
     : existsSync(local) ? { executablePath: local }
     : { channel: 'chrome' }),
-  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
+  args: ['--no-sandbox', '--mute-audio', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
     '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${FAKE_VOICE}`]
 })
 const ctx = await browser.newContext({
   viewport: { width: 900, height: 640 },
   serviceWorkers: 'block' // sa maj auto recharge la page en plein test (piège connu)
 })
-await ctx.addInitScript(() => { window.__BOT = true })
+await ctx.addInitScript(() => { window.__BOT = true; try { window.speechSynthesis.speak = () => {} } catch { /* */ } })
 const page = await ctx.newPage()
 // THROTTLE=4 npm run test:play → processeur ralenti ×4, pour jouer comme sur
 // le serveur d'intégration (plus lent que la session : pilotes à éprouver)
@@ -2531,6 +2531,21 @@ await scenario('coiffure', async () => {
   await page.waitForTimeout(800)
   await page.evaluate(() => window.__cf.dbg.etapeA('raie'))
   await jusqua('rassembler')
+  // Le miroir + le salon libre + une barrette posée et sauvegardée
+  await page.locator('#cfMirror').click({ force: true })
+  await page.waitForFunction(() => window.__cf.mirror, null, { timeout: 5000 })
+  await page.locator('#cfLibre').click({ force: true })
+  await page.waitForFunction(() => window.__cf.phase === 'salon', null, { timeout: 5000 })
+  await page.waitForTimeout(500)
+  const posed = await page.evaluate(() => {
+    const p = window.__cf.dbg.proj(0, 2)
+    return window.__cf.placePin('etoile', p.x, p.y)
+  })
+  if (!posed || (await page.evaluate(() => window.__cf.pins)) !== 1) throw new Error('la barrette ne se pose pas sur les cheveux')
+  // Un simple tap sur une barrette la pose aussi sur la tête
+  await page.locator('.cf-pin[data-pin="fleur"]').click({ force: true })
+  await page.waitForFunction(() => window.__cf.pins === 2, null, { timeout: 5000 })
+  if ((await page.evaluate(() => window.__cf.saved.pins?.length ?? 0)) !== 2) throw new Error('les barrettes ne sont pas sauvegardées')
 })
 
 await scenario('cache-cache-jour', () => cacheCache('easy', 'Tout le monde est trouvé'))
@@ -2798,6 +2813,54 @@ await scenario('courrier-lettre', async () => {
     .catch(() => { throw new Error('la lettre gardée n’est pas dans les Souvenirs') })
 })
 
+await scenario('gouter-complet', async () => {
+  await openGame('Le Goûter', '__gt', 'easy')
+  // Vérifie le vrai geste de découpe au doigt sur la première manche partage
+  const firstPhase = await page.evaluate(() => window.__gt?.phase)
+  if (firstPhase === 'cut') {
+    const box = await page.locator('.gt3-scene canvas').boundingBox()
+    await page.mouse.move(box.x + box.width * 0.36, box.y + box.height * 0.62)
+    await page.mouse.down()
+    await page.mouse.move(box.x + box.width * 0.64, box.y + box.height * 0.62, { steps: 10 })
+    await page.mouse.up()
+    await page.waitForTimeout(260)
+    const afterSlash = await page.evaluate(() => window.__gt?.slices ?? 0)
+    if (afterSlash < 2) throw new Error(`trancher au doigt ne coupe pas le gâteau (${afterSlash} part)`)
+  }
+  for (let i = 0; i < 16; i++) {
+    if (await page.locator('#result.show').isVisible()) break
+    await page.waitForFunction(() => !window.__gt || window.__gt.phase !== 'celebrate', null, { timeout: 15000 })
+    if (await page.evaluate(() => !window.__gt || window.__gt.phase === 'done')) break
+    const ok = await page.evaluate(() => window.__gt?.solve())
+    if (!ok) break
+    await page.waitForTimeout(1800)
+  }
+  await page.waitForSelector('#result.show', { timeout: 15000 })
+})
+
+await scenario('dominos-cascade', async () => {
+  await openGame('Cascade de Dominos', '__dm')
+  await page.waitForSelector('.dm-card[data-who="jade"]', { state: 'visible', timeout: 10000 })
+  await page.locator('.dm-card[data-who="jade"]').click()
+  await page.waitForFunction(() => window.__dm.phase === 'build' && window.__dm.count >= 20, null, { timeout: 10000 })
+  // Efface la table (2 touchers) et vérifie que tracer AU DOIGT pose vraiment des dominos qui tombent !
+  await page.locator('#dmTrash').click({ force: true })
+  await page.locator('#dmTrash').click({ force: true })
+  await page.waitForFunction(() => window.__dm.count === 0, null, { timeout: 5000 })
+  const box = await page.locator('.dm-scene canvas').boundingBox()
+  await page.mouse.move(box.x + box.width * 0.24, box.y + box.height * 0.56)
+  await page.mouse.down()
+  for (let i = 1; i <= 18; i++) {
+    await page.mouse.move(box.x + box.width * (0.24 + i * 0.028), box.y + box.height * (0.56 + Math.sin(i * 0.35) * 0.08))
+  }
+  await page.mouse.up()
+  await page.waitForFunction(() => window.__dm.count >= 10, null, { timeout: 5000 })
+  await page.locator('#dmPlay').click()
+  await page.waitForFunction(() => window.__dm.fallen >= 10, null, { timeout: 35000, polling: 300 })
+  await page.locator('#dmReset').click()
+  await page.waitForFunction(() => window.__dm.phase === 'build', null, { timeout: 5000 })
+})
+
 await browser.close()
 if (failures.length) {
   console.error(`\n${failures.length} scénario(s) en échec : ${failures.join(', ')}`)
diff --git a/scripts/posters.mjs b/scripts/posters.mjs
index 7b9a791..75f1cc0 100644
--- a/scripts/posters.mjs
+++ b/scripts/posters.mjs
@@ -328,6 +328,14 @@ const STAGE = {
   },
   letters: { wait: 4000 },
   sentences: { wait: 4000 },
+  gouter: { tier: 'med', wait: 2200 },
+  dominos: {
+    ready: () => !!window.__dm, wait: 1200,
+    act: async p => {
+      await p.evaluate(() => { window.__dm.open('jade'); window.__dm.preset('spiral') })
+    },
+    after: 1200
+  },
   // Créer
   dressup: { ready: () => window.__du && window.__du.ready, wait: 2500, zoom: 1.5, cx: 0.335, cy: 0.56 },
   // Un collier bien commencé sur le fil (le motif de la maquette), le boîtier à côté
@@ -455,10 +463,10 @@ for (let i = 0; ; i++) {
 const local = '/opt/pw-browsers/chromium'
 const browser = await chromium.launch({
   ...(existsSync(local) ? { executablePath: local } : { channel: 'chrome' }),
-  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']
+  args: ['--mute-audio', '--use-gl=swiftshader', '--enable-unsafe-swiftshader']
 })
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' })
-await ctx.addInitScript(() => { window.__BOT = true })
+await ctx.addInitScript(() => { window.__BOT = true; try { window.speechSynthesis.speak = () => {} } catch { /* */ } })
 const page = await ctx.newPage()
 const errors = []
 page.on('pageerror', e => errors.push(e.message))
diff --git a/scripts/smoke.mjs b/scripts/smoke.mjs
index 2a07423..6dbbddd 100644
--- a/scripts/smoke.mjs
+++ b/scripts/smoke.mjs
@@ -37,12 +37,13 @@ const browser = await chromium.launch({
   ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH }
     : existsSync(local) ? { executablePath: local }
     : { channel: 'chrome' }),
-  args: ['--no-sandbox']
+  args: ['--no-sandbox', '--mute-audio']
 })
 const ctx = await browser.newContext({
   viewport: { width: 1280, height: 800 }, // Galaxy Tab A9+ en paysage (CSS px)
   serviceWorkers: 'block'
 })
+await ctx.addInitScript(() => { try { window.speechSynthesis.speak = () => {} } catch { /* */ } })
 const page = await ctx.newPage()
 const pageErrors = []
 page.on('pageerror', e => pageErrors.push(e.message))
diff --git a/scripts/touched.mjs b/scripts/touched.mjs
index 74713ab..6272b1c 100644
--- a/scripts/touched.mjs
+++ b/scripts/touched.mjs
@@ -66,7 +66,9 @@ const OWN = {
   'soleil': ['src/games/soleil.ts', 'src/core/soleil.ts'],
   'differences': ['src/games/differences.ts', 'src/core/differences.ts'],
   'bille': ['src/games/bille.ts', 'src/core/bille.ts', 'src/core/labyrinth.ts'],
-  'courrier': ['src/games/courrier.ts', 'src/games/courrier-feuille.ts', 'src/games/courrier-envoi.ts', 'src/core/boites3d.ts', 'src/core/courrier.ts', 'src/core/courrierdb.ts', 'src/core/courrierfil.ts', 'src/core/courrierenligne.ts', 'src/core/saisie.ts', 'src/core/clavier.ts', 'src/core/vocal.ts'],
+  'courrier': ['src/games/courrier.ts', 'src/games/courrier-feuille.ts', 'src/games/courrier-envoi.ts', 'src/core/boites3d.ts', 'src/core/cire.ts', 'src/core/creations.ts', 'src/core/courrier.ts', 'src/core/courrierdb.ts', 'src/core/courrierfil.ts', 'src/core/courrierenligne.ts', 'src/core/saisie.ts', 'src/core/clavier.ts', 'src/core/vocal.ts'],
+  'gouter': ['src/games/gouter.ts', 'src/core/fractions.ts', 'src/core/facts.ts'],
+  'dominos': ['src/games/dominos.ts', 'src/core/dominos.ts'],
 }
 // Les jeux qui n'ont pas (encore) de bot : pas d'alerte pour eux
 const NO_BOT = new Set(['src/games/sentences.ts', 'src/games/index.ts'])
@@ -119,7 +121,7 @@ function botsFor(base) {
   for (const f of files) for (const [k, own] of Object.entries(OWN)) if (own.includes(f)) bots.add(k)
   for (const s of scenariosTouched(base)) if (![...bots].some(k => s.includes(k))) bots.add(s)
   const known = new Set(Object.values(OWN).flat())
-  const orphans = files.filter(f => /^src\/games\/[^/]+\.tsx?$/.test(f) && !known.has(f) && !NO_BOT.has(f))
+  const orphans = files.filter(f => /^src\/games\/[^/]+\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !known.has(f) && !NO_BOT.has(f))
   return { files, bots: [...bots], orphans }
 }
 
diff --git a/src/components/Facteur.tsx b/src/components/Facteur.tsx
index 9d60bf5..af3ceec 100644
--- a/src/components/Facteur.tsx
+++ b/src/components/Facteur.tsx
@@ -3,7 +3,7 @@ import { useEffect, useState, type CSSProperties } from 'react'
 import { annoncer, surArrivee, type Arrivee } from '../core/facteur'
 import { girl, whoOf, type Who } from '../core/mine'
 import { tone } from '../core/audio'
-import { cireSVG } from '../games/courrier-envoi'
+import { cireSVG } from '../core/cire'
 
 /* LA CARTE DU FACTEUR (2/12) : « Nouveau message de Joyce » glisse en haut à
    droite, sous les boutons ronds, par-dessus n'importe quel jeu. Jade ne lit
diff --git a/src/components/GameHost.tsx b/src/components/GameHost.tsx
index 86cd6b7..20b9472 100644
--- a/src/components/GameHost.tsx
+++ b/src/components/GameHost.tsx
@@ -1,6 +1,6 @@
 import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
 import { familyDoll, useFerme } from '../core/store'
-import { gameById } from '../games'
+import { gameById, loadGame } from '../games'
 import type { FinishPayload, GameContext, Op, Tier } from '../core/types'
 import { toast } from '../core/utils'
 import { confetti, FX } from '../core/fx'
@@ -16,6 +16,7 @@ import { dollPortraits } from '../core/portraits'
 import type { Look } from '../core/character'
 import { coachHand } from '../core/hand'
 import { WHO, girl, whoOf, type Who } from '../core/mine'
+import { recordPlay } from '../core/parent'
 
 /* L'hôte d'un jeu : plein écran, carton titre, pause, outro, cérémonie de fin.
    Le jeu ne voit que `ctx` ; tout ce qui est commun à 30 jeux vit ici. */
@@ -152,6 +153,7 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
   const [result, setResult] = useState<FinishPayload | null>(null)
   const [runId, setRunId] = useState(0)
   const [crashed, setCrashed] = useState(false)
+  const [crashInfo, setCrashInfo] = useState('')
   // Tant que la difficulté n'est pas choisie, le jeu n'est pas monté ; un
   // jeu sans niveau (et sans « à deux ») démarre aussitôt
   const [tier, setTier] = useState<Tier | null>(game.noTier && !game.duo && !game.variants ? 'easy' : null)
@@ -196,6 +198,11 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
 
   const goHome = () => { setPaused(false); onHome() }
 
+  // Précharge le module du jeu dès l'ouverture (pendant le choix de niveau ou de variante)
+  useEffect(() => {
+    void loadGame(game).catch(() => { /* géré au montage */ })
+  }, [game])
+
   // Filet anti-crash : une exception dans un timer, un handler ou une promesse
   // d'un jeu affiche un écran « Oups » au lieu de laisser un plateau figé
   const safeCleanup = () => {
@@ -204,16 +211,31 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
     try { cleanupRef.current?.() } catch (err) { console.error(err) }
     cleanupRef.current = null
   }
+  const crashText = (raw: unknown) => {
+    const msg = raw instanceof Error ? `${raw.name}: ${raw.message}` : typeof raw === 'string' ? raw : String(raw ?? '')
+    return msg.replace(/\s+/g, ' ').trim().slice(0, 120)
+  }
   useEffect(() => {
     // La musique et la voix se taisent aussi : rien ne joue sous « Oups »
-    const onErr = () => { safeCleanup(); stopMusic(); shutUp(); setCrashed(true) }
+    const onErr = (ev: ErrorEvent) => {
+      // Bruit bénin de Chromium lors d'un redimensionnement rapide (jamais un vrai crash)
+      if (typeof ev.message === 'string' && ev.message.includes('ResizeObserver loop')) return
+      const detail = crashText(ev.error ?? ev.message)
+      console.error(`[${gameId}] erreur :`, ev.error ?? ev.message)
+      safeCleanup(); stopMusic(); shutUp(); setCrashInfo(detail); setCrashed(true)
+    }
+    const onRej = (ev: PromiseRejectionEvent) => {
+      const detail = crashText(ev.reason)
+      console.error(`[${gameId}] promesse rejetée :`, ev.reason)
+      safeCleanup(); stopMusic(); shutUp(); setCrashInfo(detail); setCrashed(true)
+    }
     window.addEventListener('error', onErr)
-    window.addEventListener('unhandledrejection', onErr)
+    window.addEventListener('unhandledrejection', onRej)
     return () => {
       window.removeEventListener('error', onErr)
-      window.removeEventListener('unhandledrejection', onErr)
+      window.removeEventListener('unhandledrejection', onRej)
     }
-  }, [])
+  }, [gameId])
 
   // Pause : onglet en arrière-plan, minuteur parental, bouton pause.
   // La musique se tait, la boucle 3D se fige (three3d), les timers de partie
@@ -255,7 +277,8 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
     setOutro(false)
     setCard(true)
     const cardT = window.setTimeout(() => setCard(false), TITLE_CARD_MS)
-    iris() // entrée de scène : le cercle s'ouvre sur le jeu
+    // Pas de double transition par-dessus le zoom de la tuile (jeux sans écran de niveau)
+    if (runId > 0 || !(game.noTier && !game.duo && !game.variants)) iris()
     if (game.music) playMusic(game.music)
     const session = new Session()
     sessionRef.current = session
@@ -313,29 +336,36 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
     // après le passage en plein écran (fenêtre qui change de taille), sinon
     // l'arène est mesurée trop petite puis saute. Le carton titre couvre.
     let mounted = false
+    let cancelled = false
     let raf = 0
     const doMount = () => {
-      if (mounted) return
+      if (mounted || cancelled) return
       mounted = true
       document.removeEventListener('fullscreenchange', doMount)
       raf = requestAnimationFrame(() => {
-        try {
-          const off = game.mount(ctx)
+        if (cancelled) return
+        void loadGame(game).then(def => {
+          if (cancelled || !session.running) return
+          if (!(window as unknown as { __BOT?: boolean }).__BOT) recordPlay(game.id)
+          const off = def.mount(ctx)
           // La main qui montre : Créer laisse le temps de contempler
           // Une main par variante (la pizza et le gâteau n'ont pas les mêmes gestes)
           const handId = game.variants ? game.id + ':' + ctx.variant : game.id
-          const hand = game.hand ? coachHand(ctx, handId, game.hand, creative ? 15000 : 7000) : null
+          const hand = def.hand ? coachHand(ctx, handId, def.hand, creative ? 15000 : 7000) : null
           cleanupRef.current = () => { hand?.(); off() }
-        } catch (err) {
-          console.error(err)
+        }).catch(err => {
+          if (cancelled) return
+          console.error(`[${gameId}] échec du montage :`, err)
+          setCrashInfo(crashText(err))
           setCrashed(true)
-        }
+        })
       })
     }
-    const waitFs = document.fullscreenEnabled && !document.fullscreenElement && runId === 0
+    const waitFs = document.fullscreenEnabled && !document.fullscreenElement && !matchMedia('(display-mode: fullscreen)').matches && runId === 0
     if (waitFs) document.addEventListener('fullscreenchange', doMount)
-    const mountT = window.setTimeout(doMount, waitFs ? 350 : 0)
+    const mountT = window.setTimeout(doMount, waitFs ? 140 : 0)
     return () => {
+      cancelled = true
       cancelAnimationFrame(raf)
       clearTimeout(mountT)
       document.removeEventListener('fullscreenchange', doMount)
@@ -535,9 +565,10 @@ export function GameHost({ gameId, onHome }: { gameId: string; onHome: () => voi
             <h2>Oups !</h2>
             <p>Le jeu a eu un petit pépin… Ce n'est pas de ta faute !</p>
             <div className="rbtns">
-              <button className="bigbtn primary" onClick={() => { setCrashed(false); setRunId(r => r + 1) }}><Svg html={ICON.replay} /> Réessayer</button>
+              <button className="bigbtn primary" onClick={() => { setCrashed(false); setCrashInfo(''); setRunId(r => r + 1) }}><Svg html={ICON.replay} /> Réessayer</button>
               <button className="bigbtn ghost" onClick={goHome}><Svg html={ICON.home} /> Menu</button>
             </div>
+            {crashInfo && <div className="retryhint" style={{ opacity: 0.55, fontSize: 11, marginTop: 10 }}>{gameId} · {crashInfo}</div>}
           </div>
         </div>
       )}
diff --git a/src/components/Home.tsx b/src/components/Home.tsx
index f7a75b6..bef53c4 100644
--- a/src/components/Home.tsx
+++ b/src/components/Home.tsx
@@ -1,9 +1,10 @@
 import { useRef, useState } from 'react'
 import { useFerme } from '../core/store'
-import { WORLDS } from '../games'
+import { WORLDS, preloadGame } from '../games'
 import { sFlip } from '../core/audio'
 import { VoiceStudio } from './VoiceStudio'
 import { TimerButton } from './PlayTimer'
+import { ParentButton } from './ParentCorner'
 import { ICON, starsHTML } from '../core/icons'
 import { BADGE, WORLD_BADGE } from '../core/badges'
 import { POSTERS } from '../core/posters'
@@ -33,25 +34,31 @@ export function Home({ onPlay }: { onPlay: (id: string) => void }) {
     try { localStorage.setItem(WORLD_KEY, id) } catch { /* stockage refusé */ }
   }
 
-  /* Ouvrir un jeu (23/09) : la vignette touchée grandit jusqu'à remplir
-     l'écran, puis le jeu apparaît dessous — on VOIT où on entre. */
+  /* Ouvrir un jeu : transition 100 % GPU (échelle uniforme — zéro déformation de
+     l'affiche — puis fondu doux quand le jeu ou le choix de niveau est peint). */
   const launching = useRef(false)
   const launch = (tile: HTMLElement, id: string, sq: string, badge: string) => {
     if (launching.current) return
     launching.current = true
+    preloadGame(id)
     sFlip()
     const from = (tile.querySelector('.sq, .gc-img') || tile).getBoundingClientRect()
+    const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight)
+    // Échelle UNIFORME (préserve le ratio de l'affiche : plus jamais d'image écrasée)
+    const s = Math.max(0.12, Math.min(from.width / vw, from.height / vh))
+    const dx = (from.left + from.width / 2) - vw / 2
+    const dy = (from.top + from.height / 2) - vh / 2
     const z = document.createElement('div')
     z.className = 'gc-zoom sq ' + sq
-    // L'affiche grandit jusqu'à remplir l'écran ; sans affiche, la vignette
     if (POSTERS.has(id)) z.style.background = `center/cover no-repeat url("${posterUrl(id)}")`
     else z.innerHTML = `<span class="gc-zoom-badge">${badge}</span>`
-    Object.assign(z.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' })
+    z.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${s})`
+    z.style.opacity = '0.85'
     document.body.appendChild(z)
     requestAnimationFrame(() => requestAnimationFrame(() => z.classList.add('go')))
-    window.setTimeout(() => { launching.current = false; onPlay(id) }, 380)
-    window.setTimeout(() => z.classList.add('out'), 520)
-    window.setTimeout(() => z.remove(), 1000)
+    window.setTimeout(() => { launching.current = false; onPlay(id) }, 260)
+    window.setTimeout(() => z.classList.add('out'), 380)
+    window.setTimeout(() => z.remove(), 660)
   }
 
   return (
@@ -65,6 +72,7 @@ export function Home({ onPlay }: { onPlay: (id: string) => void }) {
           <div className="stat"><button onClick={() => store.toggleSound()}><Svg html={store.sound ? ICON.sound : ICON.mute} /></button></div>
           <div className="stat"><button onClick={() => setVoicesOpen(true)} title="Voix de la famille"><Svg html={ICON.mic} /></button></div>
           <TimerButton />
+          <ParentButton />
         </div>
       </div>
 
@@ -83,6 +91,8 @@ export function Home({ onPlay }: { onPlay: (id: string) => void }) {
           const best = store.best[g.id] || 0
           return (
             <button className={'gc' + (POSTERS.has(g.id) ? ' gc-poster' : '')} key={g.id} data-id={g.id}
+              onPointerEnter={() => preloadGame(g.id)}
+              onPointerDown={() => preloadGame(g.id)}
               onClick={e => launch(e.currentTarget, g.id, g.sq, BADGE[g.id] || g.icon)}>
               {POSTERS.has(g.id)
                 ? <img className="gc-img" src={posterUrl(g.id)} alt="" draggable={false} />
diff --git a/src/components/ParentCorner.tsx b/src/components/ParentCorner.tsx
new file mode 100644
index 0000000..b416c42
--- /dev/null
+++ b/src/components/ParentCorner.tsx
@@ -0,0 +1,191 @@
+/* @version 2026-12-03 17:50 */
+import { useState } from 'react'
+import { MathGate } from './PlayTimer'
+import { GAMES, WORLDS } from '../games'
+import { sPop } from '../core/audio'
+import { WHO, type Who } from '../core/mine'
+import type { Op } from '../core/facts'
+import {
+  apprendreSummary, clearUsage, potagerReport, readPotagerMemory, readUsage, storageUsageKB
+} from '../core/parent'
+
+/* COIN PARENT — discret, derrière la multiplication « Question de grand ».
+   100 % local (règle 3), jamais visible des filles (règle 1). Permet au père
+   de voir en 10 s où en est chaque fille dans Apprendre et quels jeux sont
+   réellement ouverts sur la tablette. */
+
+const OPS: { id: Op; sym: string }[] = [
+  { id: 'mul', sym: '×' },
+  { id: 'add', sym: '+' },
+  { id: 'sub', sym: '−' },
+  { id: 'div', sym: '÷' }
+]
+
+const ago = (at: number) => {
+  if (!at) return ''
+  const d = Math.floor((Date.now() - at) / 86_400_000)
+  if (d <= 0) return 'auj.'
+  if (d === 1) return 'hier'
+  return `il y a ${d} j`
+}
+
+export function ParentButton() {
+  const [open, setOpen] = useState(false)
+  const [unlocked, setUnlocked] = useState(false)
+  const [tab, setTab] = useState<'learn' | 'usage'>('learn')
+  const [who, setWho] = useState<Who>('joyce')
+  const [op, setOp] = useState<Op>('mul')
+  const [, refresh] = useState(0)
+
+  const close = () => { setOpen(false); setUnlocked(false) }
+
+  const report = unlocked && tab === 'learn' ? potagerReport(readPotagerMemory(who), op) : null
+  const others = unlocked && tab === 'learn' ? apprendreSummary() : []
+  const usage = unlocked && tab === 'usage' ? readUsage() : {}
+  const kb = unlocked && tab === 'usage' ? storageUsageKB() : 0
+
+  const played = unlocked && tab === 'usage'
+    ? GAMES.map(g => ({ g, u: usage[g.id] })).filter(x => x.u).sort((a, b) => b.u.n - a.u.n)
+    : []
+  const never = unlocked && tab === 'usage'
+    ? WORLDS.map(w => ({ w, games: w.games.filter(g => !usage[g.id]) })).filter(x => x.games.length)
+    : []
+
+  return (
+    <>
+      <div className="stat">
+        <button onClick={() => { sPop(); setOpen(true) }} title="Coin parent" aria-label="Coin parent">🔑</button>
+      </div>
+      {open && (
+        <div id="sheet" className="show" onClick={e => { if (e.target === e.currentTarget) close() }}>
+          <div className={'modal' + (unlocked ? ' pc-modal' : '')}>
+            {!unlocked ? (
+              <MathGate onClose={close} onSuccess={() => setUnlocked(true)} />
+            ) : (
+              <div className="pc-wrap">
+                <div className="pc-head">
+                  <h2>🔑 Coin parent</h2>
+                  <div className="pc-tabs">
+                    <button className={tab === 'learn' ? 'sel' : ''} onClick={() => setTab('learn')}>📚 Apprendre</button>
+                    <button className={tab === 'usage' ? 'sel' : ''} onClick={() => setTab('usage')}>🎮 Jeux joués</button>
+                  </div>
+                  <button className="pc-close" onClick={close} aria-label="Fermer">✕</button>
+                </div>
+
+                {tab === 'learn' && report && (
+                  <div className="pc-body">
+                    <div className="pc-bar">
+                      <div className="pc-pills">
+                        {WHO.map(w => (
+                          <button key={w.id} className={who === w.id ? 'sel' : ''} style={{ '--c': w.color } as React.CSSProperties}
+                            onClick={() => setWho(w.id)}>{w.name}</button>
+                        ))}
+                      </div>
+                      <div className="pc-pills">
+                        {OPS.map(o => (
+                          <button key={o.id} className={op === o.id ? 'sel' : ''} onClick={() => setOp(o.id)}>{o.sym}</button>
+                        ))}
+                      </div>
+                      <span className="pc-meta">
+                        {report.games} {report.games > 1 ? 'parties' : 'partie'} · <b>{report.known}/{report.seen || 0}</b> sus
+                      </span>
+                    </div>
+
+                    <div className="pc-potager">
+                      <div className="pc-grid" role="grid" aria-label="Grille du Potager">
+                        <span className="pc-hdr">{OPS.find(o => o.id === op)?.sym}</span>
+                        {Array.from({ length: 10 }, (_, i) => <span key={i} className="pc-hdr">{i + 1}</span>)}
+                        {report.cells.map((row, ri) => (
+                          <span key={ri} className="pc-row-frag">
+                            <span className="pc-hdr">{ri + 1}</span>
+                            {row.map(cell => (
+                              <span key={cell.col} className={'pc-cell s-' + cell.state} title={cell.label ? `${cell.label} (vu ${cell.rec.seen}×)` : ''}>
+                                {cell.label ? (op === 'mul' ? cell.row * cell.col : op === 'add' ? cell.row + cell.col : cell.col) : ''}
+                              </span>
+                            ))}
+                          </span>
+                        ))}
+                      </div>
+                      <div className="pc-side">
+                        <div className="pc-legend">
+                          <span><i className="s-heart" /> Par cœur</span>
+                          <span><i className="s-known" /> Su</span>
+                          <span><i className="s-work" /> En cours</span>
+                          <span><i className="s-hard" /> À revoir</span>
+                          <span><i className="s-unseen" /> Pas vu</span>
+                        </div>
+                        <div className="pc-hard">
+                          <b>À retravailler :</b>
+                          {report.hard.length ? (
+                            <div className="pc-chips">
+                              {report.hard.map(h => <span key={h.key} className="pc-chip">{h.label}</span>)}
+                            </div>
+                          ) : (
+                            <p className="pc-empty">Rien qui coince sur cette opération.</p>
+                          )}
+                        </div>
+                      </div>
+                    </div>
+
+                    <div className="pc-others">
+                      <b>Autres jeux d’Apprendre (famille)</b>
+                      <div className="pc-olist">
+                        {others.map(o => (
+                          <div key={o.id} className="pc-oitem">
+                            <span>{o.name}</span>
+                            <b>{o.seen ? `${o.known}/${o.seen} sus` : 'pas encore joué'}{o.hard ? ` · ${o.hard} à revoir` : ''}</b>
+                          </div>
+                        ))}
+                      </div>
+                    </div>
+                  </div>
+                )}
+
+                {tab === 'usage' && (
+                  <div className="pc-body">
+                    <div className="pc-cols">
+                      <div className="pc-col">
+                        <b>Les plus ouverts ({played.length}/{GAMES.length})</b>
+                        {played.length ? (
+                          <div className="pc-ulist">
+                            {played.map(({ g, u }) => (
+                              <div key={g.id} className="pc-uitem">
+                                <span>{g.name}</span>
+                                <b>{u.n}× <i>{ago(u.at)}</i></b>
+                              </div>
+                            ))}
+                          </div>
+                        ) : (
+                          <p className="pc-empty">Les compteurs démarrent à partir d’aujourd’hui.</p>
+                        )}
+                      </div>
+                      <div className="pc-col">
+                        <b>Jamais ouverts depuis le suivi</b>
+                        {never.length ? (
+                          <div className="pc-never">
+                            {never.map(({ w, games }) => (
+                              <div key={w.id} className="pc-ngrp">
+                                <em>{w.label}</em>
+                                <span>{games.map(g => g.name).join(' · ')}</span>
+                              </div>
+                            ))}
+                          </div>
+                        ) : (
+                          <p className="pc-empty">Tous les jeux ont été essayés !</p>
+                        )}
+                      </div>
+                    </div>
+                    <div className="pc-foot">
+                      <span className="pc-meta">Stockage local : <b>{kb} Ko</b> / ~5 000 Ko (100 % sur cet appareil)</span>
+                      <button className="bigbtn ghost pc-reset" onClick={() => { clearUsage(); refresh(x => x + 1) }}>Remettre les compteurs à zéro</button>
+                    </div>
+                  </div>
+                )}
+              </div>
+            )}
+          </div>
+        </div>
+      )}
+    </>
+  )
+}
diff --git a/src/core/badges.ts b/src/core/badges.ts
index 0d6a21f..03e6f50 100644
--- a/src/core/badges.ts
+++ b/src/core/badges.ts
@@ -470,7 +470,27 @@ export const BADGE: Record<string, string> = {
     <circle cx="35" cy="31" r="3.8" fill="none" stroke="${C.sun}" stroke-width="1.6"/>
     <circle cx="24" cy="19.5" r="4.6" fill="#AEB8C2"/>
     <circle cx="24" cy="19.5" r="4.6" fill="none" stroke="#6E7882" stroke-width="1"/>
-    <circle cx="22.4" cy="17.8" r="1.6" fill="${C.white}"/>`)
+    <circle cx="22.4" cy="17.8" r="1.6" fill="${C.white}"/>`),
+
+  /* Le Goûter : une tarte aux fraises avec une part déjà découpée. */
+  gouter: svg(`
+    <circle cx="22" cy="26" r="16" fill="${C.wood}"/>
+    <circle cx="22" cy="26" r="13" fill="${C.cream}"/>
+    <path d="M22 26L22 10A16 16 0 0 1 38 26Z" fill="${C.cream}" opacity=".35"/>
+    <path d="M26 22L26 7A15 15 0 0 1 41 22Z" fill="${C.wood}"/>
+    <path d="M27.5 20.5L27.5 10A11.5 11.5 0 0 1 38 20.5Z" fill="${C.coral}"/>
+    <circle cx="15" cy="22" r="2.8" fill="${C.coral}"/>
+    <circle cx="16" cy="32" r="2.8" fill="${C.coral}"/>
+    <circle cx="27" cy="33" r="2.8" fill="${C.coral}"/>
+    <circle cx="32" cy="16" r="2.2" fill="${C.pink}"/>`),
+
+  /* Cascade de Dominos : trois dominos colorés en train de basculer en chaîne. */
+  dominos: svg(`
+    <rect x="6" y="13" width="9" height="24" rx="2.5" fill="${C.coral}" transform="rotate(24 10 35)"/>
+    <rect x="19" y="12" width="9" height="25" rx="2.5" fill="${C.sun}" transform="rotate(11 23 35)"/>
+    <rect x="33" y="12" width="9" height="25" rx="2.5" fill="${C.sky}"/>
+    <circle cx="37.5" cy="18.5" r="1.7" fill="${C.white}"/>
+    <circle cx="37.5" cy="30.5" r="1.7" fill="${C.white}"/>`)
 }
 
 /** Les trois univers de l'accueil, dessinés eux aussi. */
diff --git a/src/core/chess.test.ts b/src/core/chess.test.ts
index fb1ea4f..2fbbd1a 100644
--- a/src/core/chess.test.ts
+++ b/src/core/chess.test.ts
@@ -1,6 +1,6 @@
 import { describe, expect, it } from 'vitest'
 import {
-  LESSONS, ORDER, allLegal, at, build, chain, checkers, fromFen, inCheck, isHome, isLegal, isMate, isStale,
+  LESSONS, ORDER, allLegal, at, build, chain, checkers, fromFen, hanging, inCheck, isHome, isInsufficient, isLegal, isMate, isStale,
   kingSq, legal, lessonRank, matesIn1, nameOf, pawnStuck, perft, plan, play, pseudo, rankOf, reply, starsFor,
   startPos, type Exo, type Move
 } from './chess'
@@ -256,4 +256,12 @@ describe('les exercices', () => {
     expect(starsFor(3)).toBe(2)
     expect(starsFor(7)).toBe(1)
   })
+  it('partie à deux : matériel insuffisant et pièces en prise (aide fleur)', () => {
+    expect(isInsufficient(fromFen('4k3/8/8/8/8/8/8/4K3 w - -').board)).toBe(true)
+    expect(isInsufficient(fromFen('4k3/8/8/8/8/8/2N5/4K3 w - -').board)).toBe(true)
+    expect(isInsufficient(fromFen('4k3/8/8/8/8/8/2R5/4K3 w - -').board)).toBe(false)
+    // Dame blanche en d4 attaquée par tour noire en d8 et non défendue ; pion e2 défendu par roi e1
+    const pos = fromFen('3rk3/8/8/8/3Q4/8/4P3/4K3 w - -')
+    expect(hanging(pos)).toEqual([at('d4')])
+  })
 })
diff --git a/src/core/chess.ts b/src/core/chess.ts
index 8bdfdb7..59caee3 100644
--- a/src/core/chess.ts
+++ b/src/core/chess.ts
@@ -237,6 +237,26 @@ export function allLegal(pos: Pos): Move[] {
 export const isMate = (pos: Pos) => inCheck(pos, pos.turn) && allLegal(pos).length === 0
 export const isStale = (pos: Pos) => !inCheck(pos, pos.turn) && allLegal(pos).length === 0
 
+/** Plus assez de pièces pour faire mat (R vs R, R+F vs R, R+C vs R). */
+export function isInsufficient(board: Board): boolean {
+  const rest = board.filter((p): p is Piece => !!p && p.k !== 'K')
+  if (rest.length === 0) return true
+  if (rest.length === 1 && (rest[0].k === 'B' || rest[0].k === 'N')) return true
+  return false
+}
+
+/** Cases des pièces du camp actif attaquées et non défendues (aide anti-gaffe à la fleur, hors roi). */
+export function hanging(pos: Pos): number[] {
+  const out: number[] = []
+  const foe = other(pos.turn)
+  for (let s = 0; s < 64; s++) {
+    const p = pos.board[s]
+    if (!p || p.s !== pos.turn || p.k === 'K') continue
+    if (attacked(pos.board, s, foe) && !attacked(pos.board, s, pos.turn)) out.push(s)
+  }
+  return out
+}
+
 /** Le nombre de parties possibles en `depth` coups (pour les tests). */
 export function perft(pos: Pos, depth: number): number {
   if (depth === 0) return 1
diff --git a/src/core/cire.ts b/src/core/cire.ts
new file mode 100644
index 0000000..dc2cf6f
--- /dev/null
+++ b/src/core/cire.ts
@@ -0,0 +1,38 @@
+/* @version 2026-12-03 16:55 */
+/* Le cachet de cire du Courrier : partagé entre la cérémonie d'envoi
+   (`games/courrier-envoi.ts`) et la carte du facteur (`components/Facteur.tsx`)
+   sans tirer aucun module de jeu dans le bundle d'accueil. */
+
+const heartD = (x: number, y: number, s: number) =>
+  `M${x} ${y + s * 0.35}C${x - s * 0.9} ${y - s * 0.25} ${x - s * 0.45} ${y - s * 0.95} ${x} ${y - s * 0.45}C${x + s * 0.45} ${y - s * 0.95} ${x + s * 0.9} ${y - s * 0.25} ${x} ${y + s * 0.35}Z`
+
+const starD = (x: number, y: number, r: number) => {
+  let d = ''
+  for (let k = 0; k < 10; k++) {
+    const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r
+    d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`
+  }
+  return d + 'Z'
+}
+
+export const CACHETS: Record<string, string> = {
+  coeur: `<path d="${heartD(50, 54, 40)}"/>`,
+  etoile: `<path d="${starD(50, 51, 26)}"/>`,
+  fleur: [0, 1, 2, 3, 4].map(k => `<circle cx="${(50 + Math.cos(k * 1.257 - 1.57) * 15).toFixed(1)}" cy="${(50 + Math.sin(k * 1.257 - 1.57) * 15).toFixed(1)}" r="11"/>`).join('') + '<circle cx="50" cy="50" r="7" class="centre"/>',
+  patte: '<ellipse cx="50" cy="60" rx="17" ry="13"/><circle cx="31" cy="43" r="8"/><circle cx="43" cy="32" r="8"/><circle cx="57" cy="32" r="8"/><circle cx="69" cy="43" r="8"/>'
+}
+
+/** Contour irrégulier de la pastille de cire (calculé une seule fois). */
+const CIRE_D = (() => {
+  let d = ''
+  for (let k = 0; k <= 40; k++) {
+    const a = k / 40 * 6.283, r = 44 + Math.sin(a * 5 + 1) * 2.2 + Math.sin(a * 9) * 1.6
+    d += `${k ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`
+  }
+  return d
+})()
+
+/** La pastille de cire, son bord irrégulier, son motif en creux. */
+export function cireSVG(seal: string, clip = '') {
+  return `<svg viewBox="0 0 100 100" style="${clip}"><path d="${CIRE_D}Z" fill="#B3202E"/><circle cx="50" cy="50" r="35" fill="#9C1724"/><circle cx="50" cy="51.5" r="34" fill="#C22D3A"/><g fill="#8F1420" class="co-motif">${CACHETS[seal] ?? ''}</g><path d="M22 32a34 34 0 0 1 26-17" stroke="#fff" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
+}
diff --git a/src/core/courrier.ts b/src/core/courrier.ts
index 79e44a2..566b54a 100644
--- a/src/core/courrier.ts
+++ b/src/core/courrier.ts
@@ -20,6 +20,7 @@ export const FW = 1500
 export const FH = 1000
 export const MAX_OBJETS = 40
 export const MAX_VOIX = 5
+export const MAX_PHOTOS = 6
 
 export type Etat = 'brouillon' | 'cachetee' | 'postee' | 'ouverte' | 'gardee'
 export interface XY { x: number; y: number }
@@ -29,7 +30,9 @@ export interface Texte extends Pose { k: 'texte'; t: string; couleur: string; po
 export interface Gomme extends Pose { k: 'gomme'; src: string }
 /** `cle` : sa clé R2, posée par le coffre en ligne (une voix qui l'a n'est jamais renvoyée). */
 export interface Vocal extends Pose, Son { k: 'voix'; cle?: string }
-export type Objet = Texte | Gomme | Vocal
+/** Une photo d'une création (Atelier, Ferme, Coiffure, Poterie…), collée en polaroïd. */
+export interface Photo extends Pose { k: 'photo'; image: Blob; cle?: string; legende?: string }
+export type Objet = Texte | Gomme | Vocal | Photo
 
 /** `timbre` : '' tant qu'il n'est pas collé. */
 export interface Enveloppe { couleur: string; cachet: string; timbre: string }
diff --git a/src/core/courrierenligne.ts b/src/core/courrierenligne.ts
index 91357bb..2e81cb7 100644
--- a/src/core/courrierenligne.ts
+++ b/src/core/courrierenligne.ts
@@ -1,6 +1,6 @@
 /* @version 2026-12-02 10:00 */
 import type { Who } from './mine'
-import type { Lettre, Objet, Prefs, Vocal } from './courrier'
+import type { Lettre, Objet, Photo, Prefs, Vocal } from './courrier'
 import type { Coffre } from './courrierdb'
 import { cleDe, lireLettre, lirePrefs, type LettreFil, type ObjetFil, type PrefsFil } from './courrierfil'
 import { posteeIci } from './facteur'
@@ -51,12 +51,14 @@ const vide = (p: Prefs) => !p.envois && !p.env && !p.faits.length
 const versLettre = (f: LettreFil): Lettre => {
   const objets: Objet[] = f.objets.map(o => (o.k === 'voix'
     ? { k: 'voix', x: o.x, y: o.y, s: o.s, r: o.r, pics: [...o.pics], duree: o.duree, cle: o.cle, audio: new Blob([], { type: 'audio/webm' }) }
-    : { ...o }))
+    : o.k === 'photo'
+      ? { k: 'photo', x: o.x, y: o.y, s: o.s, r: o.r, cle: o.cle, ...(o.legende ? { legende: o.legende } : {}), image: new Blob([], { type: 'image/webp' }) }
+      : { ...o }))
   const l: Lettre = {
     id: f.id, de: f.de, a: f.a, etat: f.etat, cree: f.cree, postee: f.postee, tour: f.tour, papier: f.papier,
     env: f.env && { ...f.env }, objets, peinture: null, peintureCle: f.peinture, version: f.version
   }
-  if (f.peinture || f.objets.some(o => o.k === 'voix')) l.aCharger = true
+  if (f.peinture || f.objets.some(o => o.k === 'voix' || o.k === 'photo')) l.aCharger = true
   return l
 }
 
@@ -142,7 +144,13 @@ export function coffreEnLigne(local: Coffre, o: { fetch?: Fetch; marque?: Marque
       const pose = { x: ob.x, y: ob.y, s: ob.s, r: ob.r }
       if (ob.k === 'texte') objets.push({ k: 'texte', t: ob.t, couleur: ob.couleur, police: ob.police, taille: ob.taille, ...pose })
       else if (ob.k === 'gomme') objets.push({ k: 'gomme', src: ob.src, ...pose })
-      else {
+      else if (ob.k === 'photo') {
+        const type = ob.image.type === 'image/png' || ob.image.type === 'image/jpeg' || ob.image.type === 'image/webp' ? ob.image.type : 'image/webp'
+        const ext = type === 'image/png' ? 'png' : type === 'image/jpeg' ? 'jpg' : 'webp'
+        const k = ob.cle?.startsWith(cleDe(l.id, '')) ? ob.cle : await fichier(l.id, ob.image, () => `photo-${hasard()}.${ext}`, type)
+        if (estIssue(k)) return k
+        objets.push({ k: 'photo', cle: k, ...(ob.legende ? { legende: ob.legende } : {}), ...pose })
+      } else {
         const k = ob.cle?.startsWith(cleDe(l.id, '')) ? ob.cle : await fichier(l.id, ob.audio, () => `voix-${hasard()}.webm`, ob.audio.type || 'audio/webm')
         if (estIssue(k)) return k
         objets.push({ k: 'voix', cle: k, pics: [...ob.pics], duree: ob.duree, ...pose })
@@ -247,10 +255,17 @@ export function coffreEnLigne(local: Coffre, o: { fetch?: Fetch; marque?: Marque
         if (!peinture) manque = true
       }
       const objets = await Promise.all(l.objets.map(async (ob): Promise<Objet> => {
-        if (ob.k !== 'voix' || !ob.cle) return ob
-        const audio = await recevoir(ob.cle)
-        if (!audio) { manque = true; return ob }
-        return { ...ob, audio } satisfies Vocal
+        if (ob.k === 'voix' && ob.cle) {
+          const audio = await recevoir(ob.cle)
+          if (!audio) { manque = true; return ob }
+          return { ...ob, audio } satisfies Vocal
+        }
+        if (ob.k === 'photo' && ob.cle) {
+          const image = await recevoir(ob.cle)
+          if (!image) { manque = true; return ob }
+          return { ...ob, image } satisfies Photo
+        }
+        return ob
       }))
       // Un brouillon sans son dessin : la sauvegarde suivante l'effacerait
       if (manque && l.etat === 'brouillon') return null
diff --git a/src/core/courrierfil.ts b/src/core/courrierfil.ts
index 3cea427..9e476c6 100644
--- a/src/core/courrierfil.ts
+++ b/src/core/courrierfil.ts
@@ -21,6 +21,7 @@ export type ObjetFil =
   | (PoseFil & { k: 'texte'; t: string; couleur: string; police: string; taille: number })
   | (PoseFil & { k: 'gomme'; src: string })
   | (PoseFil & { k: 'voix'; cle: string; pics: number[]; duree: number })
+  | (PoseFil & { k: 'photo'; cle: string; legende?: string })
 export interface EnveloppeFil { couleur: string; cachet: string; timbre: string }
 export interface LettreFil {
   id: string
@@ -43,19 +44,23 @@ export interface PrefsFil { envois: number; env: EnveloppeFil | null; faits: str
 /** Les mêmes que `core/courrier.ts` (un test le vérifie). */
 export const MAX_OBJETS = 40
 export const MAX_VOIX = 5
+export const MAX_PHOTOS = 6
 /** Le pire PNG de 1500 × 1000 (du bruit pur) fait 6 Mo. */
 export const MAX_PEINTURE = 8 * 1024 * 1024
 export const MAX_VOIX_OCTETS = 2 * 1024 * 1024
+export const MAX_PHOTO_OCTETS = 1024 * 1024
 export const MAX_LETTRE_OCTETS = 128 * 1024
 
 export const ID = /^[a-z0-9-]{1,64}$/
 const QUI: readonly string[] = ['jade', 'joyce']
 const VOIX = /^voix-[a-z0-9]{1,16}\.webm$/
+const PHOTO = /^photo-[a-z0-9]{1,16}\.(webp|png|jpg)$/
 
 export const cleDe = (id: string, nom: string) => `lettres/${id}/${nom}`
-export function nomFichier(nom: string): 'peinture' | 'voix' | null {
+export function nomFichier(nom: string): 'peinture' | 'voix' | 'photo' | null {
   if (nom === 'peinture.png') return 'peinture'
-  return VOIX.test(nom) ? 'voix' : null
+  if (VOIX.test(nom)) return 'voix'
+  return PHOTO.test(nom) ? 'photo' : null
 }
 
 type Brut = Record<string, unknown>
@@ -85,6 +90,12 @@ function lireObjet(x: unknown, id: string): ObjetFil | null {
     if (!fini(x.duree) || x.duree < 0 || x.duree > 30) return null
     return { k: 'voix', cle: x.cle, pics: [...x.pics], duree: x.duree, ...pose }
   }
+  if (x.k === 'photo') {
+    const nom = typeof x.cle === 'string' ? x.cle.slice(cleDe(id, '').length) : ''
+    if (x.cle !== cleDe(id, nom) || nomFichier(nom) !== 'photo') return null
+    if (x.legende !== undefined && !chaine(x.legende, 40)) return null
+    return { k: 'photo', cle: x.cle, ...(x.legende ? { legende: x.legende } : {}), ...pose }
+  }
   return null
 }
 
@@ -108,6 +119,7 @@ export function lireLettre(x: unknown, id: string): LettreFil | null {
     objets.push(lu)
   }
   if (objets.filter(o => o.k === 'voix').length > MAX_VOIX) return null
+  if (objets.filter(o => o.k === 'photo').length > MAX_PHOTOS) return null
   return {
     id, de: de as QuiFil, a: a as QuiFil, etat: etat as EtatFil, cree: x.cree, postee: x.postee, tour: x.tour,
     papier: x.papier, env, objets, peinture: x.peinture, version: x.version as number
@@ -142,10 +154,10 @@ export function lireArrivee(x: unknown): ArriveeFil | null {
   return { id: x.id, de: de as QuiFil, a: a as QuiFil, couleur, cachet }
 }
 
-/** Les clés R2 que la lettre désigne : son dessin, puis chaque voix. */
+/** Les clés R2 que la lettre désigne : son dessin, puis chaque voix et photo de création. */
 export const fichiersDe = (l: LettreFil): string[] => [
   ...(l.peinture ? [l.peinture] : []),
-  ...l.objets.flatMap(o => (o.k === 'voix' ? [o.cle] : []))
+  ...l.objets.flatMap(o => (o.k === 'voix' || o.k === 'photo' ? [o.cle] : []))
 ]
 
 /** Ce que le père lit dans D1 : les textes de haut en bas, émojis compris. */
diff --git a/src/core/creations.test.ts b/src/core/creations.test.ts
new file mode 100644
index 0000000..0049cb3
--- /dev/null
+++ b/src/core/creations.test.ts
@@ -0,0 +1,45 @@
+import { describe, expect, it } from 'vitest'
+import { creationsDe, dataUrlToBlob, type StorageScan } from './creations'
+
+const WEBP_B64 = 'UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA='
+const WEBP_URL = `data:image/webp;base64,${WEBP_B64}`
+
+function fakeStorage(entries: Record<string, string>): StorageScan {
+  const keys = Object.keys(entries)
+  return {
+    get length() { return keys.length },
+    key: i => keys[i] ?? null,
+    getItem: k => entries[k] ?? null
+  }
+}
+
+describe('creationsDe : photos de créations pour le Courrier', () => {
+  it('convertit une dataURL image en Blob et refuse le reste', () => {
+    const b = dataUrlToBlob(WEBP_URL)
+    expect(b).toBeInstanceOf(Blob)
+    expect(b?.type).toBe('image/webp')
+    expect(b?.size).toBeGreaterThan(10)
+    expect(dataUrlToBlob('data:text/plain;base64,SGVsbG8=')).toBeNull()
+    expect(dataUrlToBlob('https://example.com/a.webp')).toBeNull()
+  })
+
+  it('ne prend que les créations de la fille choisie (mine + monuments) et convertit en Blob', async () => {
+    const storage = fakeStorage({
+      'ferme:construire:photo:jade': WEBP_URL,
+      'ferme:coiffure:photo:jade': WEBP_URL,
+      'ferme:coiffure:photo:joyce': WEBP_URL,
+      'ferme:monuments:photo:jade:eiffel': WEBP_URL,
+      'ferme:monuments:photo:joyce:taj': WEBP_URL,
+      'ferme:poterie:photo:jade': 'pas-une-image'
+    })
+    const list = await creationsDe('jade', { storage, atelier: async () => [] })
+    expect(list.map(x => [x.id, x.label])).toEqual([
+      ['construire:jade', 'Ma ferme'],
+      ['coiffure:jade', 'Ma coiffure'],
+      ['monuments:jade:eiffel', 'Tour Eiffel']
+    ])
+    const b = await list[0].blob()
+    expect(b?.type).toBe('image/webp')
+    expect(b?.size).toBeGreaterThan(10)
+  })
+})
diff --git a/src/core/creations.ts b/src/core/creations.ts
new file mode 100644
index 0000000..b9307a8
--- /dev/null
+++ b/src/core/creations.ts
@@ -0,0 +1,123 @@
+/* @version 2026-12-03 17:45 */
+/* MES CRÉATIONS — rassemble, en lecture seule, les photos des créations déjà
+   gardées sur la tablette pour qu'une fille puisse les coller façon polaroïd
+   dans une lettre du Courrier :
+   - ses créations `core/mine.ts` (Ma ferme, Ma coiffure, Mon cartable, Ma
+     poterie, Mon château, Mon aquarium, et ses Monuments) ;
+   - les dessins rangés dans le dossier de l'Atelier (`core/atelierdb.ts`).
+   Aucune clé existante n'est modifiée ; rien ne quitte la tablette tant
+   qu'elle ne colle et n'envoie pas la lettre. */
+
+import type { Who } from './mine'
+import { drawings, type Drawing } from './atelierdb'
+import { useFerme } from './store'
+
+export interface CreationPhoto {
+  id: string
+  label: string
+  /** URL prête pour l'aperçu (dataURL ou Object URL — libérée via `liberer`). */
+  url: string
+  /** L'image en `Blob` (prête pour `Photo` dans le Courrier et l'envoi R2). */
+  blob(): Promise<Blob | null>
+  /** Libère l'éventuelle Object URL créée pour l'aperçu. */
+  liberer?: () => void
+}
+
+const JEUX_MINE: readonly [string, string][] = [
+  ['construire', 'Ma ferme'],
+  ['coiffure', 'Ma coiffure'],
+  ['cartable', 'Mon cartable'],
+  ['poterie', 'Ma poterie'],
+  ['chateau', 'Mon château'],
+  ['aquarium', 'Mon aquarium'],
+  ['dominos', 'Mes dominos']
+]
+
+const MONUMENTS_NOMS: Record<string, string> = {
+  pyramide: 'Pyramide',
+  eiffel: 'Tour Eiffel',
+  pont: 'Golden Gate',
+  pise: 'Tour de Pise',
+  chateau: 'Château',
+  taj: 'Taj Mahal',
+  bigben: 'Big Ben',
+  paques: 'Île de Pâques'
+}
+
+/** Convertit une dataURL (`data:image/webp;base64,…`) en `Blob` (sans dépendre du réseau). */
+export function dataUrlToBlob(url: string): Blob | null {
+  const m = url.match(/^data:(image\/(?:webp|png|jpeg));base64,([A-Za-z0-9+/=]+)$/)
+  if (!m) return null
+  try {
+    const bin = atob(m[2])
+    const arr = new Uint8Array(bin.length)
+    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
+    return new Blob([arr], { type: m[1] })
+  } catch {
+    return null
+  }
+}
+
+export interface StorageScan {
+  readonly length: number
+  key(index: number): string | null
+  getItem(key: string): string | null
+}
+
+/** Rassemble les créations locales de `who` (ses jeux `mine.ts` + les dessins
+    de l'Atelier). Injectable pour les tests. */
+export async function creationsDe(
+  who: Who,
+  o: { storage?: StorageScan | null; atelier?: () => Promise<Drawing[]>; maxAtelier?: number } = {}
+): Promise<CreationPhoto[]> {
+  const out: CreationPhoto[] = []
+  const st = o.storage !== undefined ? o.storage : (() => { try { return localStorage } catch { return null } })()
+  if (st) {
+    // 1. Les 6 jeux « une photo par fille » (`ferme:<jeu>:photo:<who>`)
+    for (const [jeu, label] of JEUX_MINE) {
+      let src: string | null = null
+      try { src = st.getItem(`ferme:${jeu}:photo:${who}`) } catch { /* stockage refusé */ }
+      if (!src || !src.startsWith('data:image/')) continue
+      const url = src
+      out.push({ id: `${jeu}:${who}`, label, url, blob: async () => dataUrlToBlob(url) })
+    }
+    // 2. Les Monuments (`ferme:monuments:photo:<who>:<id>`)
+    const pref = `ferme:monuments:photo:${who}:`
+    const subKeys: string[] = []
+    try {
+      for (let i = 0; i < st.length; i++) {
+        const k = st.key(i)
+        if (k && k.startsWith(pref)) subKeys.push(k)
+      }
+    } catch { /* stockage refusé */ }
+    subKeys.sort()
+    for (const k of subKeys) {
+      let src: string | null = null
+      try { src = st.getItem(k) } catch { /* stockage refusé */ }
+      if (!src || !src.startsWith('data:image/')) continue
+      const sub = k.slice(pref.length)
+      const label = MONUMENTS_NOMS[sub] ?? 'Monument'
+      const url = src
+      out.push({ id: `monuments:${who}:${sub}`, label, url, blob: async () => dataUrlToBlob(url) })
+    }
+  }
+  // 3. Les dessins rangés dans l'Atelier (les plus récents d'abord)
+  const lireAtelier = o.atelier ?? (() => drawings(useFerme.getState().owner))
+  try {
+    const liste = (await lireAtelier()).slice(0, o.maxAtelier ?? 10)
+    for (const d of liste) {
+      const b = d.thumb
+      if (!b || !b.size) continue
+      const url = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(b) : ''
+      if (!url) continue
+      out.push({
+        id: `atelier:${d.id}`,
+        label: 'Mon dessin',
+        url,
+        blob: async () => b,
+        liberer: () => { try { URL.revokeObjectURL(url) } catch { /* déjà libérée */ } }
+      })
+    }
+  } catch { /* Atelier indisponible */ }
+  return out
+}
diff --git a/src/core/dominos.test.ts b/src/core/dominos.test.ts
new file mode 100644
index 0000000..4e18d33
--- /dev/null
+++ b/src/core/dominos.test.ts
@@ -0,0 +1,71 @@
+import { describe, expect, it } from 'vitest'
+import * as C from 'cannon-es'
+import {
+  BOARD_R, DOM_H, MAX_DOMINOS, SPACING, createDominoWorld, packDominos,
+  presetHeart, presetSpiral, presetWave, readDominos, sampleStroke, type DominoSpec
+} from './dominos'
+
+function simulateFall(specs: readonly DominoSpec[], maxSeconds = 11): number {
+  const { world, bodies } = createDominoWorld(C, specs)
+  const up = new C.Vec3(0, 1, 0)
+  const steps = Math.round(maxSeconds * 120)
+  for (let s = 0; s < steps; s++) {
+    world.step(1 / 120)
+    if (s % 24 === 23) {
+      let c = 0
+      for (const b of bodies) if (b.quaternion.vmult(up).y < 0.72) c++
+      if (c === bodies.length) return c
+    }
+  }
+  let fallen = 0
+  for (const b of bodies) if (b.quaternion.vmult(up).y < 0.72) fallen++
+  return fallen
+}
+
+describe('dominos : placement, motifs et sauvegarde', () => {
+  it('échantillonne un tracé avec un espacement régulier et une orientation tangente', () => {
+    const pts = Array.from({ length: 40 }, (_, i) => ({ x: -4 + i * 0.2, z: 0 }))
+    const added = sampleStroke(pts, [], { color: 2 })
+    expect(added.length).toBeGreaterThanOrEqual(10)
+    for (let i = 1; i < added.length; i++) {
+      const dist = Math.hypot(added[i].x - added[i - 1].x, added[i].z - added[i - 1].z)
+      expect(dist).toBeGreaterThanOrEqual(SPACING * 0.9)
+      expect(dist).toBeLessThanOrEqual(SPACING * 1.15)
+      expect(Math.abs(added[i].ang)).toBeLessThan(0.05)
+    }
+  })
+
+  it('les trois motifs sont dans le plateau et chaque domino atteint le suivant en tombant', () => {
+    for (const list of [presetSpiral(), presetHeart(), presetWave()]) {
+      expect(list.length).toBeGreaterThanOrEqual(20)
+      expect(list.length).toBeLessThanOrEqual(MAX_DOMINOS)
+      expect(list.some(d => d.chime)).toBe(true)
+      for (const d of list) expect(Math.hypot(d.x, d.z)).toBeLessThanOrEqual(BOARD_R + 0.01)
+      for (let i = 1; i < list.length; i++) {
+        const dist = Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z)
+        // Strictement plus petit que la hauteur d'un domino : la chute touche toujours le suivant
+        expect(dist).toBeLessThan(DOM_H * 0.85)
+      }
+    }
+  })
+
+  it('sauvegarde et relit prudemment un circuit', () => {
+    const src = presetWave()
+    const packed = packDominos(src)
+    const back = readDominos(packed)
+    expect(back.length).toBe(src.length)
+    expect(back[0].color).toBe(src[0].color)
+    expect(readDominos(null)).toEqual([])
+    expect(readDominos({ d: [['bad']] })).toEqual([])
+  })
+
+  it('fait tomber 100 % des dominos sur les trois motifs (vague, cœur, spirale) et ne traverse pas un trou', () => {
+    for (const list of [presetWave(), presetHeart(), presetSpiral()]) {
+      expect(simulateFall(list, 11)).toBe(list.length)
+    }
+    const left = sampleStroke([{ x: -5, z: 0 }, { x: -1.5, z: 0 }], [], { color: 0 })
+    const right = sampleStroke([{ x: 1.5, z: 0 }, { x: 5, z: 0 }], left, { color: 1 })
+    const gap = [...left, ...right]
+    expect(simulateFall(gap, 4)).toBe(left.length)
+  }, 15_000)
+})
diff --git a/src/core/dominos.ts b/src/core/dominos.ts
new file mode 100644
index 0000000..db83677
--- /dev/null
+++ b/src/core/dominos.ts
@@ -0,0 +1,244 @@
+/* @version 2026-12-03 18:32 */
+/* LA CASCADE DE DOMINOS (Créer, 3D) — logique pure de placement, courbes,
+   motifs prêts à pousser et sauvegarde compacte. Aucune dépendance DOM/3D :
+   testé dans `dominos.test.ts`. */
+
+export interface DominoSpec {
+  x: number
+  z: number
+  /** Direction vers laquelle le domino tombe (radians autour de Y : 0 = +X, π/2 = +Z). */
+  ang: number
+  /** Index de couleur dans `DOMINO_COLORS` (ou −1 pour arc-en-ciel / clochette). */
+  color: number
+  /** Domino clochette doré : joue une note de carillon en tombant. */
+  chime?: boolean
+}
+
+export const MAX_DOMINOS = 140
+/** Dimensions d'un domino en mètres (rapport classique 1 : 2 : 0,24). */
+export const DOM_H = 0.92
+export const DOM_W = 0.44
+export const DOM_T = 0.15
+/** Espacement nominal entre deux dominos consécutifs (≈ 54 % de la hauteur : la chute ne rate jamais). */
+export const SPACING = 0.50
+/** Rayon du plateau praticable. */
+export const BOARD_R = 6.2
+
+export const DOMINO_COLORS = [
+  '#FF6B81', // fraise
+  '#FFA94D', // mandarine
+  '#FFD43B', // soleil
+  '#5EC97B', // menthe
+  '#4FB8E7', // ciel
+  '#B197FC', // lilas
+  '#F58FB8', // rose
+  '#FFFDF8'  // ivoire
+] as const
+
+export interface XZ { x: number; z: number }
+
+const clampBoard = (p: XZ): XZ => {
+  const r = Math.hypot(p.x, p.z)
+  if (r <= BOARD_R) return p
+  const k = BOARD_R / r
+  return { x: p.x * k, z: p.z * k }
+}
+
+/** Ajoute un domino le long d'un tracé au doigt si le point est assez loin du dernier
+    et ne chevauche pas un domino existant. Renvoie les nouveaux dominos posés. */
+export function sampleStroke(
+  pts: XZ[],
+  existing: readonly DominoSpec[],
+  opts: { color: number; rainbow?: boolean; chime?: boolean; spacing?: number; max?: number }
+): DominoSpec[] {
+  const spacing = opts.spacing ?? SPACING
+  const max = opts.max ?? MAX_DOMINOS
+  const added: DominoSpec[] = []
+  const all = [...existing]
+  if (pts.length < 2 || all.length >= max) return added
+
+  let last: XZ | null = null
+  for (let i = 0; i < pts.length; i++) {
+    if (all.length >= max) break
+    const p = clampBoard(pts[i])
+    if (!last) {
+      // Vérifie qu'on ne pose pas pile sur un domino existant
+      const near = all.some(d => Math.hypot(d.x - p.x, d.z - p.z) < spacing * 0.72)
+      if (!near) last = p
+      continue
+    }
+    const cur: XZ = last
+    const dist = Math.hypot(p.x - cur.x, p.z - cur.z)
+    if (dist < spacing) continue
+    const steps = Math.floor(dist / spacing)
+    const dx = (p.x - cur.x) / dist, dz = (p.z - cur.z) / dist
+    const ang = Math.atan2(dz, dx)
+    for (let s = 0; s < steps && all.length < max; s++) {
+      const cx = cur.x + dx * spacing * s
+      const cz = cur.z + dz * spacing * s
+      if (Math.hypot(cx, cz) > BOARD_R) continue
+      if (all.some(d => Math.hypot(d.x - cx, d.z - cz) < spacing * 0.65)) continue
+      const idx = all.length
+      const color = opts.rainbow ? idx % (DOMINO_COLORS.length - 1) : Math.max(0, Math.min(DOMINO_COLORS.length - 1, opts.color))
+      const d: DominoSpec = { x: +cx.toFixed(3), z: +cz.toFixed(3), ang: +ang.toFixed(3), color, ...(opts.chime ? { chime: true } : {}) }
+      // Réaligne le domino juste derrière vers celui-ci pour négocier les courbes serrées proprement
+      if (all.length) {
+        const prev = all[all.length - 1]
+        const pd = Math.hypot(d.x - prev.x, d.z - prev.z)
+        if (pd < spacing * 1.45) prev.ang = +Math.atan2(d.z - prev.z, d.x - prev.x).toFixed(3)
+      }
+      all.push(d)
+      added.push(d)
+    }
+    last = { x: cur.x + dx * spacing * steps, z: cur.z + dz * spacing * steps }
+  }
+  return added
+}
+
+/** Convertit une courbe paramétrique continue en circuit de dominos garantis connectés. */
+function fromCurve(fn: (t: number) => XZ, samples: number, chimeEvery = 7): DominoSpec[] {
+  const pts: XZ[] = []
+  for (let i = 0; i <= samples; i++) pts.push(fn(i / samples))
+  const list = sampleStroke(pts, [], { color: 0, rainbow: true, spacing: SPACING })
+  return list.map((d, i) => (i > 0 && i % chimeEvery === 0 ? { ...d, chime: true } : d))
+}
+
+/** Motif 1 : grande spirale arc-en-ciel avec clochettes. */
+export function presetSpiral(): DominoSpec[] {
+  return fromCurve(t => {
+    const a = t * Math.PI * 5.2
+    const r = 5.1 - t * 4.1
+    return { x: Math.cos(a) * r, z: Math.sin(a) * r }
+  }, 260, 8)
+}
+
+/** Motif 2 : grand cœur (part du sommet et fait tout le tour). */
+export function presetHeart(): DominoSpec[] {
+  return fromCurve(t => {
+    const a = t * Math.PI * 1.92 + 0.08
+    const x = 16 * Math.pow(Math.sin(a), 3) * 0.29
+    const z = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.29
+    return { x, z }
+  }, 220, 6)
+}
+
+/** Motif 3 : grande vague en S d'un bout à l'autre de la pièce. */
+export function presetWave(): DominoSpec[] {
+  return fromCurve(t => {
+    const x = -5.4 + t * 10.8
+    const z = Math.sin(t * Math.PI * 3) * 2.8
+    return { x, z }
+  }, 200, 6)
+}
+
+export function packDominos(list: readonly DominoSpec[]): unknown {
+  return {
+    v: 1,
+    d: list.slice(0, MAX_DOMINOS).map(x => [
+      +x.x.toFixed(2), +x.z.toFixed(2), +x.ang.toFixed(2), x.color, x.chime ? 1 : 0
+    ])
+  }
+}
+
+export function readDominos(raw: unknown): DominoSpec[] {
+  if (!raw || typeof raw !== 'object') return []
+  const arr = (raw as { d?: unknown }).d
+  if (!Array.isArray(arr)) return []
+  const out: DominoSpec[] = []
+  for (const row of arr) {
+    if (!Array.isArray(row) || row.length < 4) continue
+    const [x, z, ang, color, chime] = row
+    if (typeof x !== 'number' || typeof z !== 'number' || typeof ang !== 'number' || typeof color !== 'number') continue
+    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(ang)) continue
+    out.push({
+      x: Math.max(-BOARD_R, Math.min(BOARD_R, x)),
+      z: Math.max(-BOARD_R, Math.min(BOARD_R, z)),
+      ang,
+      color: Math.max(0, Math.min(DOMINO_COLORS.length - 1, Math.floor(color))),
+      ...(chime ? { chime: true } : {})
+    })
+    if (out.length >= MAX_DOMINOS) break
+  }
+  return out
+}
+
+export interface DominoWorld {
+  world: import('cannon-es').World
+  bodies: import('cannon-es').Body[]
+}
+
+/** Construit le monde physique `cannon-es` pour la chute en chaîne et pousse le
+    premier domino. Friction nulle entre dominos (bois laqué) pour éviter qu'une
+    face n'accroche la suivante, et légère aide directionnelle après collision
+    pour que les virages serrés (cœur, spirale, tracés au doigt) ne bloquent
+    jamais — tout en restant 100 % déclenché par un vrai choc physique. */
+export function createDominoWorld(
+  C: typeof import('cannon-es'),
+  specs: readonly DominoSpec[]
+): DominoWorld {
+  const world = new C.World({ gravity: new C.Vec3(0, -22, 0) })
+  world.broadphase = new C.SAPBroadphase(world)
+  ;(world.solver as import('cannon-es').GSSolver).iterations = 10
+
+  const matFloor = new C.Material('floor')
+  const matDom = new C.Material('dom')
+  world.addContactMaterial(new C.ContactMaterial(matFloor, matDom, {
+    friction: 1.5, restitution: 0.01,
+    contactEquationStiffness: 1e7, contactEquationRelaxation: 3
+  }))
+  world.addContactMaterial(new C.ContactMaterial(matDom, matDom, {
+    friction: 0, restitution: 0.3,
+    contactEquationStiffness: 1e7, contactEquationRelaxation: 3
+  }))
+
+  const floor = new C.Body({ mass: 0, material: matFloor })
+  floor.addShape(new C.Plane())
+  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
+  world.addBody(floor)
+
+  const shape = new C.Box(new C.Vec3(DOM_T / 2, DOM_H / 2, DOM_W / 2))
+  const nudged = new Set<number>([0])
+  const pending: { i: number; dir: 1 | -1 }[] = []
+  const bodyToIdx = new Map<import('cannon-es').Body, number>()
+
+  const bodies = specs.map((d, i) => {
+    const b = new C.Body({ mass: 1, material: matDom, linearDamping: 0.02, angularDamping: 0.02 })
+    b.addShape(shape)
+    b.position.set(d.x, DOM_H / 2 + 0.001, d.z)
+    b.quaternion.setFromEuler(0, -d.ang, 0)
+    world.addBody(b)
+    bodyToIdx.set(b, i)
+    b.addEventListener('collide', (e: { body: import('cannon-es').Body }) => {
+      const other = e.body
+      if (other.mass === 0 || nudged.has(i)) return
+      if (other.angularVelocity.lengthSquared() + other.velocity.lengthSquared() < 0.8) return
+      nudged.add(i)
+      const otherIdx = bodyToIdx.get(other) ?? -1
+      const dx = b.position.x - other.position.x
+      const dz = b.position.z - other.position.z
+      const dot = dx * Math.cos(d.ang) + dz * Math.sin(d.ang)
+      const dir: 1 | -1 = otherIdx >= 0 && otherIdx < i ? 1 : (dot >= 0 ? 1 : -1)
+      pending.push({ i, dir })
+    })
+    return b
+  })
+
+  world.addEventListener('postStep', () => {
+    while (pending.length) {
+      const { i, dir } = pending.pop()!
+      const b = bodies[i], d = specs[i]
+      const ax = -Math.sin(d.ang), az = Math.cos(d.ang)
+      b.angularVelocity.set(ax * -4.8 * dir, 0, az * -4.8 * dir)
+      b.velocity.set(Math.cos(d.ang) * 0.45 * dir, 0, Math.sin(d.ang) * 0.45 * dir)
+    }
+  })
+
+  if (specs.length > 0) {
+    const a0 = specs[0].ang
+    const ax0 = -Math.sin(a0), az0 = Math.cos(a0)
+    bodies[0].angularVelocity.set(ax0 * -5.2, 0, az0 * -5.2)
+    bodies[0].velocity.set(Math.cos(a0) * 0.5, 0, Math.sin(a0) * 0.5)
+  }
+
+  return { world, bodies }
+}
diff --git a/src/core/drawguess.ts b/src/core/drawguess.ts
index ac23f35..e8b50ef 100644
--- a/src/core/drawguess.ts
+++ b/src/core/drawguess.ts
@@ -1,10 +1,9 @@
 /* 🎨 LE DEVINEUR de « Devine mon dessin » (8/10, le père : « DEVINE MON
    DESSIN ! ») : le chat de la ferme regarde le dessin et dit ce qu'il y voit.
-   C'est Claude (l'API d'Anthropic) qui regarde : le SEUL endroit de l'app
-   où quelque chose quitte la tablette — le dessin, réduit, sans prénom, sans
-   voix, sans photo (exception à la règle 3 choisie par le père le 8/10).
-   Anthropic efface ce qu'on lui envoie sous 30 jours et ne s'en sert pas
-   pour entraîner ses modèles.
+   C'est Claude (l'API d'Anthropic) qui regarde : le dessin, réduit, sans prénom,
+   sans voix, sans photo (première exception à la règle 3, choisie par le père
+   le 8/10). Anthropic efface ce qu'on lui envoie sous 30 jours et ne s'en sert
+   pas pour entraîner ses modèles.
 
    - Le jeu envoie le dessin à NOTRE Worker (`/api/devine`, derrière le code
      d'accès de l'app) ; c'est lui qui appelle Claude avec la clé du père,
diff --git a/src/core/fractions.test.ts b/src/core/fractions.test.ts
new file mode 100644
index 0000000..fff814e
--- /dev/null
+++ b/src/core/fractions.test.ts
@@ -0,0 +1,42 @@
+import { describe, expect, it } from 'vitest'
+import { cutChoices, fractionSpeech, isEqualFraction, neededSlices, poolFor, starsFor } from './fractions'
+
+describe('fractions : logique du Goûter à partager', () => {
+  it('dit les fractions en vrai français', () => {
+    expect(fractionSpeech(1, 2)).toBe('un demi')
+    expect(fractionSpeech(1, 3)).toBe('un tiers')
+    expect(fractionSpeech(2, 3)).toBe('deux tiers')
+    expect(fractionSpeech(3, 4)).toBe('trois quarts')
+    expect(fractionSpeech(5, 6)).toBe('cinq sixièmes')
+    expect(fractionSpeech(7, 8)).toBe('sept huitièmes')
+  })
+
+  it('reconnaît les fractions égales et équivalentes', () => {
+    expect(isEqualFraction(3, 4, 3, 4)).toBe(true)
+    expect(isEqualFraction(4, 8, 1, 2)).toBe(true)
+    expect(isEqualFraction(2, 6, 1, 3)).toBe(true)
+    expect(isEqualFraction(6, 8, 3, 4)).toBe(true)
+    expect(isEqualFraction(3, 8, 1, 2)).toBe(false)
+    expect(isEqualFraction(0, 4, 1, 4)).toBe(false)
+  })
+
+  it('chaque niveau a un pool cohérent et divisible exactement', () => {
+    for (const tier of ['easy', 'med', 'exp'] as const) {
+      const pool = poolFor(tier)
+      expect(pool.length).toBeGreaterThanOrEqual(8)
+      expect(new Set(pool.map(q => q.key)).size).toBe(pool.length)
+      for (const q of pool) {
+        const need = neededSlices(q)
+        expect(isEqualFraction(need, q.cuts, q.num, q.den)).toBe(true)
+        if (q.kind === 'partage') expect(cutChoices(q.cuts)).toContain(q.cuts)
+      }
+    }
+  })
+
+  it('attribue les étoiles sans sanction sévère', () => {
+    expect(starsFor(0)).toBe(3)
+    expect(starsFor(1)).toBe(3)
+    expect(starsFor(3)).toBe(2)
+    expect(starsFor(6)).toBe(1)
+  })
+})
diff --git a/src/core/fractions.ts b/src/core/fractions.ts
new file mode 100644
index 0000000..214a57f
--- /dev/null
+++ b/src/core/fractions.ts
@@ -0,0 +1,113 @@
+/* @version 2026-12-03 18:22 */
+/* LE GOÛTER À PARTAGER (Apprendre) — logique pure des fractions et du partage
+   équitable, sans DOM ni canvas. Testée dans `fractions.test.ts`.
+   - Fleur (6 ans) : partager une tarte / pizza / tablette de chocolat entre 2
+     ou 4 amis (couper puis distribuer), plus les premières fractions (1/2,
+     1/4, 3/4).
+   - Éclair (7-8 ans) : partager en 3, 4 ou 6, et servir des fractions (1/3,
+     2/3, 3/4, 5/6, 3/8…).
+   - Flamme (8 ans+) : fractions sur 6 et 8 parts + fractions équivalentes
+     (servir 1/2 sur une tarte coupée en 6 ou 8, 2/3 sur 6, 3/4 sur 8…). */
+
+import type { Keyed } from './facts'
+import type { Tier } from './types'
+
+export type Food = 'tarte' | 'pizza' | 'chocolat'
+export type RoundKind = 'partage' | 'fraction' | 'equiv'
+
+export interface FractionQ extends Keyed {
+  kind: RoundKind
+  /** Fraction demandée : `num / den`. Pour `partage`, `num = 1`, `den = nb d'amis`. */
+  num: number
+  den: number
+  /** Nombre de parts découpées sur le plat (pour `partage` : cible de découpe ; pour `fraction`/`equiv` : déjà coupé). */
+  cuts: number
+  food: Food
+}
+
+const NUM_WORDS: Record<number, string> = {
+  1: 'un', 2: 'deux', 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept', 8: 'huit'
+}
+
+/** Nom parlé en français d'une fraction (pour `ctx.say`, contenu pédagogique pur). */
+export function fractionSpeech(num: number, den: number): string {
+  const n = NUM_WORDS[num] ?? String(num)
+  if (den === 2) return num === 1 ? 'un demi' : `${n} demis`
+  if (den === 3) return num === 1 ? 'un tiers' : `${n} tiers`
+  if (den === 4) return num === 1 ? 'un quart' : `${n} quarts`
+  if (den === 6) return num === 1 ? 'un sixième' : `${n} sixièmes`
+  if (den === 8) return num === 1 ? 'un huitième' : `${n} huitièmes`
+  return `${num} sur ${den}`
+}
+
+/** Vrai si `picked` parts sur `cuts` valent exactement `targetNum / targetDen`. */
+export function isEqualFraction(picked: number, cuts: number, targetNum: number, targetDen: number): boolean {
+  if (cuts <= 0 || targetDen <= 0 || picked < 0 || picked > cuts) return false
+  return picked * targetDen === targetNum * cuts
+}
+
+/** Nombre de parts à sélectionner pour répondre à une question `fraction` ou `equiv`. */
+export function neededSlices(q: FractionQ): number {
+  return Math.round((q.num * q.cuts) / q.den)
+}
+
+/** Liste des questions disponibles pour un niveau donné (tirées sans remise par `recall('gouter')`). */
+export function poolFor(tier: Tier): FractionQ[] {
+  if (tier === 'easy') {
+    return [
+      { key: 'p:2:tarte', kind: 'partage', num: 1, den: 2, cuts: 2, food: 'tarte' },
+      { key: 'p:2:chocolat', kind: 'partage', num: 1, den: 2, cuts: 2, food: 'chocolat' },
+      { key: 'p:4:pizza', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'pizza' },
+      { key: 'p:4:tarte', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'tarte' },
+      { key: 'f:1/2:tarte', kind: 'fraction', num: 1, den: 2, cuts: 2, food: 'tarte' },
+      { key: 'f:1/2:chocolat', kind: 'fraction', num: 1, den: 2, cuts: 2, food: 'chocolat' },
+      { key: 'f:1/4:pizza', kind: 'fraction', num: 1, den: 4, cuts: 4, food: 'pizza' },
+      { key: 'f:3/4:tarte', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'tarte' },
+      { key: 'f:2/4:chocolat', kind: 'fraction', num: 2, den: 4, cuts: 4, food: 'chocolat' },
+      { key: 'f:3/4:pizza', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'pizza' }
+    ]
+  }
+  if (tier === 'med') {
+    return [
+      { key: 'p:3:tarte', kind: 'partage', num: 1, den: 3, cuts: 3, food: 'tarte' },
+      { key: 'p:4:chocolat', kind: 'partage', num: 1, den: 4, cuts: 4, food: 'chocolat' },
+      { key: 'p:6:pizza', kind: 'partage', num: 1, den: 6, cuts: 6, food: 'pizza' },
+      { key: 'f:1/3:tarte', kind: 'fraction', num: 1, den: 3, cuts: 3, food: 'tarte' },
+      { key: 'f:2/3:pizza', kind: 'fraction', num: 2, den: 3, cuts: 3, food: 'pizza' },
+      { key: 'f:3/4:chocolat', kind: 'fraction', num: 3, den: 4, cuts: 4, food: 'chocolat' },
+      { key: 'f:5/6:tarte', kind: 'fraction', num: 5, den: 6, cuts: 6, food: 'tarte' },
+      { key: 'f:2/6:chocolat', kind: 'fraction', num: 2, den: 6, cuts: 6, food: 'chocolat' },
+      { key: 'f:3/8:pizza', kind: 'fraction', num: 3, den: 8, cuts: 8, food: 'pizza' },
+      { key: 'f:5/8:tarte', kind: 'fraction', num: 5, den: 8, cuts: 8, food: 'tarte' }
+    ]
+  }
+  return [
+    { key: 'e:1/2:6:tarte', kind: 'equiv', num: 1, den: 2, cuts: 6, food: 'tarte' },
+    { key: 'e:1/2:8:pizza', kind: 'equiv', num: 1, den: 2, cuts: 8, food: 'pizza' },
+    { key: 'e:1/2:4:chocolat', kind: 'equiv', num: 1, den: 2, cuts: 4, food: 'chocolat' },
+    { key: 'e:1/3:6:tarte', kind: 'equiv', num: 1, den: 3, cuts: 6, food: 'tarte' },
+    { key: 'e:2/3:6:chocolat', kind: 'equiv', num: 2, den: 3, cuts: 6, food: 'chocolat' },
+    { key: 'e:1/4:8:pizza', kind: 'equiv', num: 1, den: 4, cuts: 8, food: 'pizza' },
+    { key: 'e:3/4:8:tarte', kind: 'equiv', num: 3, den: 4, cuts: 8, food: 'tarte' },
+    { key: 'f:5/6:chocolat', kind: 'fraction', num: 5, den: 6, cuts: 6, food: 'chocolat' },
+    { key: 'f:7/8:pizza', kind: 'fraction', num: 7, den: 8, cuts: 8, food: 'pizza' },
+    { key: 'p:6:chocolat', kind: 'partage', num: 1, den: 6, cuts: 6, food: 'chocolat' }
+  ]
+}
+
+export const ROUNDS = 8
+
+/** Étoiles en fin de séance (Apprendre : jamais punitif, compte seulement les ajustements). */
+export function starsFor(misses: number): 1 | 2 | 3 {
+  if (misses <= 1) return 3
+  if (misses <= 4) return 2
+  return 1
+}
+
+/** Options de découpe proposées pour une manche `partage` (toujours la bonne + 2 ou 3 voisines). */
+export function cutChoices(target: number): number[] {
+  if (target <= 2) return [2, 3, 4]
+  if (target === 3) return [2, 3, 4, 6]
+  if (target === 4) return [2, 3, 4, 6]
+  return [3, 4, 6, 8]
+}
diff --git a/src/core/hama3d.ts b/src/core/hama3d.ts
index c5cb158..940eea6 100644
--- a/src/core/hama3d.ts
+++ b/src/core/hama3d.ts
@@ -440,7 +440,7 @@ export function beadPot(T: T3, hex: number, o: { radius: number; bead: number; c
     new T.Vector2(R, H * 0.92), new T.Vector2(R - wall * 0.2, H), new T.Vector2(R - wall, H * 0.95),
     new T.Vector2(R - wall * 1.4, H * 0.3), new T.Vector2(R * 0.72, wall), new T.Vector2(0, wall)
   ]
-  const bowlGeo = new T.LatheGeometry(prof, 40)
+  const bowlGeo = new T.LatheGeometry(prof, 28)
   const bowlMat = new T.MeshPhysicalMaterial({ color: 0xF4F1EC, roughness: 0.25, clearcoat: 0.5, side: T.DoubleSide })
   const bowl = new T.Mesh(bowlGeo, bowlMat)
   bowl.castShadow = true
@@ -476,11 +476,12 @@ export function beadPot(T: T3, hex: number, o: { radius: number; bead: number; c
     m4.compose(pp, qq, ss)
     heap.setMatrixAt(j, m4)
   })
-  heap.castShadow = true
+  // Le bol projette déjà l'ombre du pot : inutile de rastériser 70 perles en vrac dans la shadow map
+  heap.castShadow = false
   heap.receiveShadow = true
   lift.add(heap)
   // L'anneau de la couleur choisie : il brille autour de la lèvre
-  const ringGeo = new T.TorusGeometry(R * 1.08, R * 0.065, 10, 56)
+  const ringGeo = new T.TorusGeometry(R * 1.08, R * 0.065, 10, 40)
   ringGeo.rotateX(Math.PI / 2)
   const ringMat = new T.MeshStandardMaterial({ color: 0xF59A1B, emissive: 0xF08A00, emissiveIntensity: 0.8, roughness: 0.4, transparent: true, opacity: 0 })
   const ring = new T.Mesh(ringGeo, ringMat)
diff --git a/src/core/juice.ts b/src/core/juice.ts
index b39014f..d596e62 100644
--- a/src/core/juice.ts
+++ b/src/core/juice.ts
@@ -22,15 +22,14 @@ export function spring(
   return () => cancelAnimationFrame(raf)
 }
 
-/** Transition en iris : un cercle s'ouvre depuis le centre et révèle la scène. */
-export function iris(ms = 520) {
+/** Transition d'entrée de scène (100 % GPU : opacité + léger zoom). */
+export function iris(ms = 340) {
   const el = document.createElement('div')
   el.className = 'jc-iris'
   el.style.transitionDuration = ms + 'ms'
   document.body.appendChild(el)
-  // double rAF : laisse le navigateur peindre l'état fermé d'abord
   requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')))
-  setTimeout(() => el.remove(), ms + 120)
+  setTimeout(() => el.remove(), ms + 80)
 }
 
 /** Secousse rapide d'un élément (impact, erreur, explosion). */
diff --git a/src/core/mine.test.ts b/src/core/mine.test.ts
index 37c275a..1d3be6f 100644
--- a/src/core/mine.test.ts
+++ b/src/core/mine.test.ts
@@ -100,6 +100,23 @@ describe('mine : garder, relire', () => {
     const full = mine('cartable', { storage: () => ({ ...s, setItem: () => { throw new Error('plein') } }) })
     expect(() => { full.write('jade', 1); full.setPhoto('jade', 'x'); full.setLast('jade') }).not.toThrow()
   })
+  it('prévient une seule fois quand le stockage est plein, puis réarme après une écriture réussie', () => {
+    const { s } = memory()
+    let plein = true
+    let alertes = 0
+    const b = mine('cartable', {
+      storage: () => ({ ...s, setItem: (k: string, v: string) => { if (plein) throw new Error('plein'); s.setItem(k, v) } }),
+      onFull: () => alertes++
+    })
+    b.write('jade', 1)
+    b.write('jade', 2)
+    expect(alertes).toBe(1)
+    plein = false
+    b.write('jade', 3)
+    plein = true
+    b.write('jade', 4)
+    expect(alertes).toBe(2)
+  })
 })
 
 describe('twoTaps : la poubelle à deux touchers', () => {
diff --git a/src/core/mine.ts b/src/core/mine.ts
index 388335b..1977997 100644
--- a/src/core/mine.ts
+++ b/src/core/mine.ts
@@ -1,6 +1,7 @@
 import type { GameContext } from './types'
 import type { Stage } from './three3d'
 import { sfx } from './sfx'
+import { toast } from './utils'
 
 /* « Une création par fille » (27/10) — ce que la Ferme à construire, Mon
    cartable et les Monuments recopiaient chacun :
@@ -58,21 +59,30 @@ export interface Box {
 }
 
 /** Le coffre de `game` : ses clés sont `ferme:<game>:…`. */
-export function mine(game: string, o: { delay?: number; storage?: () => StorageLike } = {}): Box {
+export function mine(game: string, o: { delay?: number; storage?: () => StorageLike; onFull?: () => void } = {}): Box {
   const delay = o.delay ?? 300
   const store = o.storage ?? (() => localStorage)
+  const onFull = o.onFull ?? (() => toast('⚠️ Mémoire pleine : la création n\'est plus enregistrée'))
   const key = (w: Who) => `ferme:${game}:${w}`
   const photoKey = (w: Who, sub?: string) => `ferme:${game}:photo:${w}${sub ? ':' + sub : ''}`
   const lastKey = `ferme:${game}:qui`
+  let warned = false
   const get = (k: string) => { try { return store().getItem(k) } catch { return null } }
-  // Plein (ou interdit) : tant pis, la création reste à l'écran
-  const set = (k: string, v: string) => { try { store().setItem(k, v) } catch { /* plein */ } }
+  // Plein (ou interdit) : la création reste à l'écran, mais on prévient une fois (comme backup.ts)
+  const set = (k: string, v: string, loud = false) => {
+    try {
+      store().setItem(k, v)
+      if (loud) warned = false
+    } catch {
+      if (loud && !warned) { warned = true; onFull() }
+    }
+  }
   const del = (k: string) => { try { store().removeItem(k) } catch { /* rien */ } }
   let pending: { w: Who; data: unknown } | null = null
   let timer: ReturnType<typeof setTimeout> | null = null
   const write = (w: Who, data: unknown) => {
     const v = typeof data === 'function' ? (data as () => unknown)() : data
-    set(key(w), JSON.stringify(v))
+    set(key(w), JSON.stringify(v), true)
   }
   const flush = () => {
     if (timer !== null) clearTimeout(timer)
diff --git a/src/core/parent.test.ts b/src/core/parent.test.ts
new file mode 100644
index 0000000..0e15781
--- /dev/null
+++ b/src/core/parent.test.ts
@@ -0,0 +1,81 @@
+import { describe, expect, it } from 'vitest'
+import { emptyMemory, memoryKey, packMemory, record, mulKey, addKey, divFact } from './facts'
+import { apprendreSummary, clearUsage, potagerReport, readUsage, recordPlay, storageUsageKB, USAGE_KEY } from './parent'
+
+function memStore() {
+  const m = new Map<string, string>()
+  return {
+    m,
+    s: {
+      get length() { return m.size },
+      key: (i: number) => [...m.keys()][i] ?? null,
+      getItem: (k: string) => m.get(k) ?? null,
+      setItem: (k: string, v: string) => { m.set(k, v) },
+      removeItem: (k: string) => { m.delete(k) }
+    }
+  }
+}
+
+describe('Coin parent : usage local', () => {
+  it('compte les parties, ignore le corrompu et se remet à zéro', () => {
+    const { m, s } = memStore()
+    expect(readUsage(s)).toEqual({})
+    recordPlay('potager', 1000, s)
+    recordPlay('potager', 2000, s)
+    recordPlay('courrier', 3000, s)
+    expect(readUsage(s)).toEqual({ potager: { n: 2, at: 2000 }, courrier: { n: 1, at: 3000 } })
+    expect(storageUsageKB(s)).toBeGreaterThanOrEqual(0)
+    clearUsage(s)
+    expect(readUsage(s)).toEqual({})
+    m.set(USAGE_KEY, '{invalide')
+    expect(readUsage(s)).toEqual({})
+  })
+})
+
+describe('Coin parent : synthèse du Potager et d’Apprendre', () => {
+  it('classe les calculs (par cœur, su, à revoir) et trie les plus durs d’abord', () => {
+    const mem = emptyMemory()
+    mem.games = 4
+    // 7 × 8 raté deux fois → à revoir
+    const f1 = { key: mulKey(7, 8), a: 7, b: 8, op: 'mul' as const }
+    record(mem, { fact: f1, kind: 'learn' }, { ok: false, fast: false })
+    record(mem, { fact: f1, kind: 'learn' }, { ok: false, fast: false })
+    // 2 × 3 su du premier coup et vite → su (lv 3), puis confirmé vite → par cœur (lv 4)
+    const f2 = { key: mulKey(2, 3), a: 2, b: 3, op: 'mul' as const }
+    record(mem, { fact: f2, kind: 'probe' }, { ok: true, fast: true })
+    expect(potagerReport(mem, 'mul').cells[1][2].state).toBe('known')
+    record(mem, { fact: f2, kind: 'review' }, { ok: true, fast: true })
+    // 4 + 5 vu
+    const f3 = { key: addKey(4, 5), a: 4, b: 5, op: 'add' as const }
+    record(mem, { fact: f3, kind: 'probe' }, { ok: true, fast: true })
+    // 14 ÷ 2
+    const f4 = divFact(2, 7)
+    record(mem, { fact: f4, kind: 'learn' }, { ok: false, fast: false })
+
+    const mul = potagerReport(mem, 'mul')
+    expect(mul.games).toBe(4)
+    expect(mul.seen).toBe(2)
+    expect(mul.known).toBe(1)
+    expect(mul.hard.map(h => h.key)).toEqual(['7x8'])
+    expect(mul.cells[1][2].state).toBe('heart') // 2 × 3
+    expect(mul.cells[6][7].state).toBe('hard') // 7 × 8
+
+    const div = potagerReport(mem, 'div')
+    expect(div.cells[0][0].label).toBe('') // pas de ÷ 1
+    expect(div.hard.map(h => h.key)).toEqual(['14:2'])
+  })
+
+  it('résume les autres mémoires Apprendre sans rien modifier', () => {
+    const { m, s } = memStore()
+    const clockMem = emptyMemory()
+    clockMem.games = 2
+    clockMem.facts['3:00'] = { lv: 3, last: 1, gap: 2, seen: 2 }
+    clockMem.facts['3:30'] = { lv: 1, last: 2, gap: 0, seen: 3 }
+    m.set(memoryKey('clock'), packMemory(clockMem))
+
+    const sum = apprendreSummary(s)
+    const cl = sum.find(x => x.id === 'clock')!
+    expect(cl).toEqual({ id: 'clock', name: 'Quelle heure ?', games: 2, seen: 2, known: 1, hard: 1 })
+    expect(sum.find(x => x.id === 'echecs')?.seen).toBe(0)
+  })
+})
diff --git a/src/core/parent.ts b/src/core/parent.ts
new file mode 100644
index 0000000..431b222
--- /dev/null
+++ b/src/core/parent.ts
@@ -0,0 +1,191 @@
+/* @version 2026-12-03 17:48 */
+/* COIN PARENT — lecture seule des mémoires d'Apprendre (`core/facts.ts`) et
+   compteur local des parties lancées (`ferme:usage`). 100 % local sur la
+   tablette (règle 3 : rien ne part sur le réseau), caché derrière la question
+   de grand (`MathGate`), jamais montré aux filles (règle 1). */
+
+import {
+  addKey, divFact, loadMemory, memoryKey, mulKey, recOf, subFact, unpackMemory,
+  type FactRec, type Memory, type Op
+} from './facts'
+import type { Who } from './mine'
+
+export const USAGE_KEY = 'ferme:usage'
+
+export interface UsageEntry {
+  /** Nombre de parties ouvertes sur cet appareil. */
+  n: number
+  /** Horodatage (ms) de la dernière ouverture. */
+  at: number
+}
+export type UsageMap = Record<string, UsageEntry>
+
+export interface StorageLike {
+  getItem(k: string): string | null
+  setItem(k: string, v: string): void
+  removeItem(k: string): void
+}
+
+const defaultStorage = (): StorageLike | null => {
+  try { return localStorage } catch { return null }
+}
+
+/** Relit le compteur local d'usage ; renvoie `{}` si absent ou abîmé. */
+export function readUsage(storage: StorageLike | null = defaultStorage()): UsageMap {
+  if (!storage) return {}
+  try {
+    const raw = JSON.parse(storage.getItem(USAGE_KEY) || 'null') as unknown
+    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
+    const out: UsageMap = {}
+    for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
+      if (!v || typeof v !== 'object') continue
+      const o = v as { n?: unknown; at?: unknown }
+      if (typeof o.n === 'number' && Number.isFinite(o.n) && o.n > 0) {
+        out[id] = { n: Math.floor(o.n), at: typeof o.at === 'number' && Number.isFinite(o.at) ? o.at : 0 }
+      }
+    }
+    return out
+  } catch {
+    return {}
+  }
+}
+
+/** Enregistre une partie lancée (silencieux si stockage plein ou bloqué). */
+export function recordPlay(gameId: string, now = Date.now(), storage: StorageLike | null = defaultStorage()) {
+  if (!storage || !gameId) return
+  const map = readUsage(storage)
+  const prev = map[gameId]
+  map[gameId] = { n: (prev?.n ?? 0) + 1, at: now }
+  try { storage.setItem(USAGE_KEY, JSON.stringify(map)) } catch { /* stockage plein */ }
+}
+
+export function clearUsage(storage: StorageLike | null = defaultStorage()) {
+  if (!storage) return
+  try { storage.removeItem(USAGE_KEY) } catch { /* rien */ }
+}
+
+/* ---------- Synthèse du Potager ---------- */
+
+export type CellState = 'unseen' | 'hard' | 'work' | 'known' | 'heart'
+
+export interface GridCell {
+  row: number
+  col: number
+  key: string
+  label: string
+  state: CellState
+  rec: FactRec
+}
+
+export interface PotagerReport {
+  games: number
+  cells: GridCell[][]
+  seen: number
+  known: number
+  hard: { key: string; label: string; seen: number }[]
+}
+
+const stateOf = (rec: FactRec): CellState => {
+  if (rec.seen === 0) return 'unseen'
+  if (rec.lv <= 1) return 'hard'
+  if (rec.lv === 2) return 'work'
+  if (rec.lv === 3) return 'known'
+  return 'heart'
+}
+
+/** Charge la mémoire du Potager pour Jade ou Joyce (sans jamais écrire). */
+export function readPotagerMemory(who: Who): Memory {
+  return loadMemory(`potager:${who}`, 'potager')
+}
+
+/** Construit la grille 10×10 d'une opération (+, −, ×, ÷) et liste les calculs qui coincent. */
+export function potagerReport(mem: Memory, op: Op): PotagerReport {
+  const cells: GridCell[][] = []
+  const seenKeys = new Set<string>()
+  const knownKeys = new Set<string>()
+  const hardMap = new Map<string, { key: string; label: string; seen: number }>()
+
+  for (let r = 1; r <= 10; r++) {
+    const line: GridCell[] = []
+    for (let c = 1; c <= 10; c++) {
+      let key: string
+      let label: string
+      if (op === 'mul') {
+        key = mulKey(r, c)
+        label = `${r} × ${c}`
+      } else if (op === 'add') {
+        key = addKey(r, c)
+        label = `${r} + ${c}`
+      } else if (op === 'sub') {
+        key = subFact(r, c).key
+        label = `${r + c} − ${r}`
+      } else {
+        // Pas de ÷ 1 dans le Potager (r = 1 reste vide / non posé)
+        key = r > 1 ? divFact(r, c).key : ''
+        label = r > 1 ? `${r * c} ÷ ${r}` : ''
+      }
+      const rec = key ? recOf(mem, key) : { lv: 0 as const, last: -1, gap: 0, seen: 0 }
+      const state = key ? stateOf(rec) : 'unseen'
+      line.push({ row: r, col: c, key, label, state, rec })
+      if (key && rec.seen > 0) {
+        seenKeys.add(key)
+        if (rec.lv >= 3) knownKeys.add(key)
+        else if (rec.lv <= 1 && !hardMap.has(key)) hardMap.set(key, { key, label, seen: rec.seen })
+      }
+    }
+    cells.push(line)
+  }
+
+  const hard = [...hardMap.values()].sort((a, b) => b.seen - a.seen).slice(0, 10)
+  return { games: mem.games, cells, seen: seenKeys.size, known: knownKeys.size, hard }
+}
+
+/* ---------- Synthèse des autres jeux Apprendre ---------- */
+
+export interface ApprendreItem {
+  id: string
+  name: string
+  games: number
+  seen: number
+  known: number
+  hard: number
+}
+
+const APPRENDRE_MEMS: readonly [string, string][] = [
+  ['clock', 'Quelle heure ?'],
+  ['gouter', 'Le Goûter'],
+  ['letters', 'Chasse aux lettres'],
+  ['market', 'Le Marché'],
+  ['geo', 'Le Tour du Monde'],
+  ['echecs', 'Les Échecs']
+]
+
+export function apprendreSummary(storage: Pick<Storage, 'getItem'> | null = defaultStorage()): ApprendreItem[] {
+  return APPRENDRE_MEMS.map(([id, name]) => {
+    const raw = storage ? (() => { try { return storage.getItem(memoryKey(id)) } catch { return null } })() : null
+    const mem = unpackMemory(raw)
+    const vals = Object.values(mem.facts).filter(f => f.seen > 0)
+    return {
+      id,
+      name,
+      games: mem.games,
+      seen: vals.length,
+      known: vals.filter(f => f.lv >= 3).length,
+      hard: vals.filter(f => f.lv <= 1).length
+    }
+  })
+}
+
+/** Taille approximative du `localStorage` en Ko (UTF-16 : 2 octets par caractère). */
+export function storageUsageKB(storage: Pick<Storage, 'length' | 'key' | 'getItem'> | null = (() => { try { return localStorage } catch { return null } })()): number {
+  if (!storage) return 0
+  let chars = 0
+  try {
+    for (let i = 0; i < storage.length; i++) {
+      const k = storage.key(i)
+      if (!k) continue
+      chars += k.length + (storage.getItem(k)?.length ?? 0)
+    }
+  } catch { /* stockage refusé */ }
+  return Math.round((chars * 2) / 1024)
+}
diff --git a/src/core/posters.ts b/src/core/posters.ts
index ec0dd48..79b8644 100644
--- a/src/core/posters.ts
+++ b/src/core/posters.ts
@@ -1,4 +1,3 @@
-/* @version 2026-11-26 12:38 */
 /* Les jeux qui ont leur affiche sur l'accueil (public/assets/affiches/).
    Fichier ÉCRIT par scripts/posters.mjs : ne pas le modifier à la main. */
-export const POSTERS = new Set<string>(["aquarium","bijoux","bille","cartable","chateau","clock","coiffure","coloring","connect4","courrier","cuisine","differences","drawguess","dressup","echecs","farmbuild","fireworks","geo","geoplan","hideseek","icetower","intrus","letters","market","maze","memory","mirror","monuments","ninja","parrot","patterns","piano","pinball","potager","poterie","sentences","simon","soleil","space","taquin2","tracteur"])
+export const POSTERS = new Set<string>(["aquarium","bijoux","bille","cartable","chateau","clock","coiffure","coloring","connect4","courrier","cuisine","differences","dominos","drawguess","dressup","echecs","farmbuild","fireworks","geo","geoplan","gouter","hideseek","icetower","intrus","letters","market","maze","memory","mirror","monuments","ninja","parrot","patterns","piano","pinball","potager","poterie","sentences","simon","soleil","space","taquin2","tracteur"])
diff --git a/src/core/salon.test.ts b/src/core/salon.test.ts
index 9a098df..e7510e8 100644
--- a/src/core/salon.test.ts
+++ b/src/core/salon.test.ts
@@ -39,4 +39,16 @@ describe('ce que le Salon garde', () => {
   it('une coiffure inconnue ne perd pas la teinte', () => {
     expect(readSalon({ c: 'chignon', t: 3 })).toEqual({ c: null, t: 3 })
   })
+  it('sauvegarde et relit les barrettes en filtrant les entrées invalides', () => {
+    const saved = {
+      c: 'queue' as const,
+      t: 2,
+      pins: [
+        { k: 'etoile' as const, p: [0.3, 0.7, -0.5] as [number, number, number], n: [0.3, 0.7, -0.5] as [number, number, number] },
+        { k: 'papillon' as const, p: [-0.4, 0.6, -0.4] as [number, number, number], n: [-0.4, 0.6, -0.4] as [number, number, number] }
+      ]
+    }
+    expect(readSalon(JSON.parse(JSON.stringify(packSalon(saved))))).toEqual(saved)
+    expect(readSalon({ c: null, t: 1, pins: [{ k: 'inconnu', p: [0, 0, 0], n: [0, 1, 0] }, { k: 'fleur', p: [1], n: [0, 1, 0] }] })).toEqual({ c: null, t: 1 })
+  })
 })
diff --git a/src/core/salon.ts b/src/core/salon.ts
index 27fa915..31197a4 100644
--- a/src/core/salon.ts
+++ b/src/core/salon.ts
@@ -20,6 +20,16 @@ export const TEINTES: { hex: string; nom: string }[] = [
 ]
 export const TEINTE = 1
 
+export type Accessoire = 'etoile' | 'fleur' | 'papillon' | 'coeur'
+export const ACCESSOIRES: { id: Accessoire; nom: string; hex: string }[] = [
+  { id: 'etoile', nom: 'Étoile', hex: '#F4C44E' },
+  { id: 'fleur', nom: 'Fleur', hex: '#F47EA6' },
+  { id: 'papillon', nom: 'Papillon', hex: '#B197FC' },
+  { id: 'coeur', nom: 'Cœur', hex: '#E84A6A' }
+]
+export const MAX_PINS = 8
+export interface PinSpec { k: Accessoire; p: V3; n: V3 }
+
 export type Kind = 'libre' | 'brosser' | 'raie' | 'rassembler' | 'tresser' | 'elastique' | 'fini'
 export interface Step { k: Kind; a: number; txt: string }
 export interface Recette { id: Coiffure; dirs: V3[]; side(r: V3): number; steps: Step[]; tresse?: boolean; drop?: number }
@@ -59,13 +69,37 @@ export const RECETTES: Recette[] = [
   }
 ]
 
-/** Ce qu'on garde pour chaque fille : sa dernière coiffure FINIE, sa teinte. */
-export interface Saved { c: Coiffure | null; t: number }
-export const packSalon = (s: Saved) => ({ v: 1, c: s.c, t: s.t })
+/** Ce qu'on garde pour chaque fille : sa dernière coiffure FINIE, sa teinte, et ses barrettes. */
+export interface Saved { c: Coiffure | null; t: number; pins?: PinSpec[] }
+export const packSalon = (s: Saved) => ({
+  v: 1,
+  c: s.c,
+  t: s.t,
+  ...(s.pins && s.pins.length ? {
+    pins: s.pins.slice(0, MAX_PINS).map(x => ({
+      k: x.k,
+      p: x.p.map(v => +v.toFixed(3)) as V3,
+      n: x.n.map(v => +v.toFixed(3)) as V3
+    }))
+  } : {})
+})
+const isV3 = (v: unknown): v is V3 =>
+  Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number' && Number.isFinite(n))
 /** Relu (illisible, ou rien : cheveux lâchés, châtain). */
 export function readSalon(raw: unknown): Saved {
-  const o = (raw && typeof raw === 'object' ? raw : {}) as { c?: unknown; t?: unknown }
+  const o = (raw && typeof raw === 'object' ? raw : {}) as { c?: unknown; t?: unknown; pins?: unknown }
   const c = COIFFURES.find(x => x.id === o.c)?.id ?? null
   const t = typeof o.t === 'number' && Number.isInteger(o.t) && TEINTES[o.t] ? o.t : TEINTE
-  return { c, t }
+  const pins: PinSpec[] = []
+  if (Array.isArray(o.pins)) {
+    for (const item of o.pins) {
+      if (!item || typeof item !== 'object') continue
+      const r = item as { k?: unknown; p?: unknown; n?: unknown }
+      const acc = ACCESSOIRES.find(a => a.id === r.k)
+      if (!acc || !isV3(r.p) || !isV3(r.n)) continue
+      pins.push({ k: acc.id, p: r.p, n: r.n })
+      if (pins.length >= MAX_PINS) break
+    }
+  }
+  return pins.length ? { c, t, pins } : { c, t }
 }
diff --git a/src/core/salon3d.ts b/src/core/salon3d.ts
index 05cbb2b..7805f66 100644
--- a/src/core/salon3d.ts
+++ b/src/core/salon3d.ts
@@ -6,7 +6,7 @@ import { CRANS, braidView } from './braid3d'
 import { Spinner, coast } from './touchcam'
 import { loadBust } from './bust3d'
 import { reflets, salonObjets } from './salonobj3d'
-import { RECETTES, type Coiffure, type Kind, type Step } from './salon'
+import { MAX_PINS, RECETTES, type Accessoire, type Coiffure, type Kind, type PinSpec, type Step } from './salon'
 import type { Stage } from './three3d'
 
 /* Le Salon de coiffure — la scène et les gestes (23 au 25/11).
@@ -32,6 +32,10 @@ export interface SalonOpts {
   /** Une étape commence. `n` : le nombre d'étapes à faire ; `quiet` : reposée toute faite (pas de fête). */
   onStep(i: number, st: Step, n: number, quiet: boolean): void
   sound(b: Bruit, n?: number): void
+  /** Appelé quand la liste des barrettes change (ajout ou retrait au toucher). */
+  onPins?: () => void
+  /** Appelé quand on brosse en mode Salon libre. */
+  onFreeBrush?: () => void
 }
 
 export type Salon = Awaited<ReturnType<typeof createSalon>>
@@ -60,7 +64,14 @@ export async function createSalon(o: SalonOpts) {
   let TIES: V3[] = []
   let sides = new Int8Array(0)
   const envRT = stage.keep(await reflets(THREE, renderer)), env = envRT.texture
-  const { brosse, elastique } = salonObjets(THREE)
+  const { brosse, elastique, barrette } = salonObjets(THREE)
+  /** Mode salon libre : la brosse reste active sans étape ni compteur. */
+  let freeBrush = false
+  /** Barrettes 3D posées dans le repère de la tête (`hairGroup`). */
+  interface LivePin { spec: PinSpec; obj: THREE.Object3D; pop: number }
+  const pins: LivePin[] = []
+  const pinsGroup = new THREE.Group()
+  const pinCaster = new THREE.Raycaster()
   const rings: THREE.Mesh[] = [], bands: THREE.Object3D[] = []
   for (let k = 0; k < 2; k++) {
     const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 12, 48), new THREE.MeshBasicMaterial({ color: '#FFC83D', transparent: true, opacity: 0.85, depthTest: false }))
@@ -343,7 +354,7 @@ export async function createSalon(o: SalonOpts) {
   let grab: Grab | null = null
   let handPos: V3 = [0, 0, 0]
   const at = (o: V3, d: V3, t: number): V3 => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]
-  const cv = renderer.domElement, sound = o.sound
+  const cv = renderer.domElement, sound = o.sound, onPins = o.onPins, onFreeBrush = o.onFreeBrush
   cv.style.touchAction = 'none'
   /** Le point de la calotte sous le doigt (repère de la tête), ou rien. */
   const capCaster = new THREE.Raycaster()
@@ -409,6 +420,25 @@ export async function createSalon(o: SalonOpts) {
       }
       if (touched) { grab = { ...base, kind: 'rien' }; return }
     }
+    // En mode libre ou coiffure finie, un tap sur une barrette déjà posée la retire
+    if ((etape === 'libre' || etape === 'fini') && pins.length) {
+      const r = renderer.domElement.getBoundingClientRect()
+      pinCaster.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera)
+      const hit = pinCaster.intersectObjects(pins.map(p => p.obj), true)[0]
+      if (hit) {
+        const idx = pins.findIndex(p => {
+          for (let x: THREE.Object3D | null = hit.object; x; x = x.parent) if (x === p.obj) return true
+          return false
+        })
+        if (idx >= 0) {
+          removePinAt(idx)
+          sound('prise')
+          onPins?.()
+          grab = { ...base, kind: 'rien' }
+          return
+        }
+      }
+    }
     // le doigt prend ce qu'il touche VRAIMENT (le père, 23/11) : des cheveux
     // sous le doigt → on les attrape (même tout en bas du dos) ; le corps
     // devant les cheveux, ou le vide → le buste tourne
@@ -416,16 +446,18 @@ export async function createSalon(o: SalonOpts) {
     // (la calotte, ce sont des cheveux aussi : sans elle, le doigt posé sur une
     // chevelure déjà tirée traversait la tête jusqu'aux mèches de devant, et le
     // buste tournait)
-    const coiffe = etape === 'brosser' || etape === 'rassembler', under = coiffe ? hair.pick(o, d, 0.14, 0.7) : []
+    const canBrush = etape === 'brosser' || freeBrush
+    const coiffe = canBrush || etape === 'rassembler', under = coiffe ? hair.pick(o, d, 0.14, 0.7) : []
     let tHair = Infinity
     for (const h of under) tHair = Math.min(tHair, h.t)
     const tBody = coiffe ? bodyRay(e) / R : 0
     if (coiffe && !(tHair - 0.05 <= tBody && tHair < Infinity)) { const p = capPoint(e); if (p) tHair = Math.min(tHair, Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2])) }
     const onHair = tHair < Infinity && tHair - 0.05 <= tBody
-    if (etape === 'brosser' && onHair) {
+    if (canBrush && onHair) {
       grab = { ...base, kind: 'brosse', t: tHair }
       grab.last = at(o, d, grab.t)
       sound('brosse')
+      if (freeBrush) onFreeBrush?.()
       return
     }
     if (etape === 'rassembler' && onHair) {
@@ -522,7 +554,7 @@ export async function createSalon(o: SalonOpts) {
     grab = null
     if (g0.kind === 'tourner') spinner.release(spin, e.timeStamp)
     if (g0.kind === 'brin') tresse.goal = braid!.state.g > 0.5 ? 1 : 0
-    if (g0.kind === 'brosse') {
+    if (g0.kind === 'brosse' && !freeBrush) {
       let n = 0, all = 0
       for (let g = 0; g < hair.G; g++) if (isBack(g)) { all++; if (brushAmt[g] >= BRUSHED) n++ }
       if (n >= all * 0.85) { brushAmt.fill(BRUSHED); o.sound('lisse'); o.after(500, () => { if (etape === 'brosser') next() }) }
@@ -567,7 +599,7 @@ export async function createSalon(o: SalonOpts) {
   }
   /** La pose de la brosse à chaque image. */
   function placeBrush(dt: number, now: number) {
-    const show = etape === 'brosser'
+    const show = etape === 'brosser' || freeBrush
     brush.visible = show && R > 0
     if (!brush.visible) return
     brush.scale.setScalar(R * 1.12)
@@ -652,6 +684,7 @@ export async function createSalon(o: SalonOpts) {
     initial = { pos: hair.pos.slice(), rest: hair.rest.slice(), dir: hair.dirL.slice() }
     rings.forEach(r => hairGroup.add(r))
     bands.forEach(b => { b.visible = false; hairGroup.add(b) })
+    hairGroup.add(pinsGroup)
     buildRaieHint()
     hairGroup.add(raieHint)
     sun.position.set(-1, 2, 1.5)
@@ -670,6 +703,47 @@ export async function createSalon(o: SalonOpts) {
     bands.forEach(b => { b.visible = false })
   }
 
+  /** Barrettes 3D : pose, retrait et mise à jour de l'animation d'apparition. */
+  const disposeObj = (obj: THREE.Object3D) => {
+    const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>()
+    obj.traverse(x => {
+      const m = x as THREE.Mesh
+      if (m.geometry) geos.add(m.geometry)
+      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(mm => mats.add(mm))
+    })
+    geos.forEach(g => g.dispose())
+    mats.forEach(m => m.dispose())
+  }
+  function addPinSpec(spec: PinSpec, pop = 0) {
+    const obj = barrette(env, spec.k)
+    const n = new THREE.Vector3(...spec.n).normalize()
+    const up = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y)
+    if (up.lengthSq() < 1e-4) up.set(0, 0, 1).addScaledVector(n, -n.z)
+    up.normalize()
+    const right = new THREE.Vector3().crossVectors(up, n).normalize()
+    obj.position.set(...spec.p)
+    obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n))
+    pinsGroup.add(obj)
+    pins.push({ spec, obj, pop })
+  }
+  function removePinAt(idx: number) {
+    const [rm] = pins.splice(idx, 1)
+    if (!rm) return
+    pinsGroup.remove(rm.obj)
+    disposeObj(rm.obj)
+  }
+  function clearPins() { while (pins.length) removePinAt(pins.length - 1) }
+
+  /** Ancre une barrette proprement sur le cuir chevelu (jamais flottante dans le vide quand les mèches bougent). */
+  function commitPinOnScalp(kind: Accessoire, scalpPt: V3): boolean {
+    const nVec = surfaceN(scalpPt)
+    const pos: V3 = [scalpPt[0] + nVec.x * 0.055, scalpPt[1] + nVec.y * 0.055, scalpPt[2] + nVec.z * 0.055]
+    addPinSpec({ k: kind, p: pos, n: [nVec.x, nVec.y, nVec.z] }, 1)
+    o.sound('noeud')
+    o.onPins?.()
+    return true
+  }
+
   /** La coiffure, finie d'un coup. */
   function finie() {
     const h = hair!
@@ -727,13 +801,72 @@ export async function createSalon(o: SalonOpts) {
     get etape() { return etape },
     get busy() { return grab !== null },
     /** Les cheveux, lâchés ; rien à faire encore. */
-    libre() { lacher(); etape = 'libre'; rings.forEach(r => { r.visible = false }); raieHint.visible = false; yawGoal = null },
+    libre() { freeBrush = false; lacher(); etape = 'libre'; rings.forEach(r => { r.visible = false }); raieHint.visible = false; yawGoal = null },
+    /** Mode Salon libre : cheveux lâchés, brosse et barrettes en toute liberté. */
+    salonLibre() {
+      lacher()
+      freeBrush = true
+      etape = 'libre'
+      rings.forEach(r => { r.visible = false })
+      raieHint.visible = false
+      yawGoal = Math.PI - 0.35
+    },
+    get freeBrush() { return freeBrush },
     /** Une coiffure commence (`done` : elle est là, toute faite). */
     start(id: Coiffure, done = false) {
+      freeBrush = false
       recette = RECETTES.find(r => r.id === id) ?? RECETTES[0]
       lacher()
       if (done) { finie(); setStep(recette.steps.length - 1, true) } else setStep(0)
     },
+    /** Pose une barrette 3D sur la calotte sous le point d'écran (x, y) — projetée sur le crâne pour ne jamais flotter. */
+    placePin(kind: Accessoire, x: number, y: number) {
+      if (!hair || !cap || pins.length >= MAX_PINS) return false
+      const [ro, rd] = simRay({ clientX: x, clientY: y })
+      const tBody = bodyRay({ clientX: x, clientY: y }) / R
+      const cp = capPoint({ clientX: x, clientY: y })
+      if (cp) {
+        const tCap = Math.hypot(cp[0] - ro[0], cp[1] - ro[1], cp[2] - ro[2])
+        if (tCap <= tBody + 0.14) return commitPinOnScalp(kind, cp)
+      }
+      // Si l'enfant lâche sur une mèche près de la tête, on ancre la barrette sur la calotte juste dessous
+      const hairHits = hair.pick(ro, rd, 0.24, 2.5)
+      if (hairHits.length && hairHits[0].t <= tBody + 0.2) {
+        const hp = at(ro, rd, hairHits[0].t)
+        if (Math.hypot(hp[0], hp[1], hp[2]) <= 1.75) {
+          return commitPinOnScalp(kind, cap.surface(hp))
+        }
+      }
+      return false
+    },
+    /** Pose automatique au simple tap sur un bouton barrette : choisit un joli point libre côté visible de la tête. */
+    autoPlacePin(kind: Accessoire) {
+      if (!hair || !cap || pins.length >= MAX_PINS) return false
+      // Direction de la caméra dans le repère de la tête (ce que l'enfant regarde actuellement)
+      const camYaw = -spin.rot
+      const slots = [
+        [0.42, 0.56], [-0.42, 0.56], [0.72, 0.34], [-0.72, 0.34],
+        [0.2, 0.78], [-0.2, 0.78], [0.55, 0.12], [-0.55, 0.12]
+      ]
+      for (let attempt = 0; attempt < slots.length; attempt++) {
+        const [offA, el] = slots[(pins.length + attempt) % slots.length]
+        const a = camYaw + offA
+        const dir: V3 = [Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)]
+        const pt = cap.surface(dir)
+        // Évite de superposer deux barrettes exactement au même endroit
+        const tooClose = pins.some(p => Math.hypot(p.spec.p[0] - pt[0], p.spec.p[1] - pt[1], p.spec.p[2] - pt[2]) < 0.28)
+        if (!tooClose || attempt === slots.length - 1) return commitPinOnScalp(kind, pt)
+      }
+      return false
+    },
+    setPins(list: readonly PinSpec[]) {
+      clearPins()
+      for (const s of list.slice(0, MAX_PINS)) addPinSpec(s, 0)
+    },
+    getPins(): PinSpec[] { return pins.map(x => x.spec) },
+    popPin() { if (!pins.length) return false; removePinAt(pins.length - 1); o.sound('prise'); o.onPins?.(); return true },
+    clearPins() { clearPins(); o.onPins?.() },
+    get pinCount() { return pins.length },
     setColor(hex: string) { view!.setColor(hex); braid!.setColor(hex); cap!.setColor(hex); paintScalp(hex) },
     /** La tête se tourne vers ce lacet (0 : le visage vers nous), doucement. */
     lookAt(yaw: number) { yawGoal = yaw },
@@ -835,10 +968,17 @@ export async function createSalon(o: SalonOpts) {
         }
         if (braid?.mesh.visible) { moveBraid(dt); braid.update(); if (bands[0].visible) { bandPop[0] -= dt * 2.5; placeBraidBand() } } else bands.forEach((b, a) => { if (b.visible && (bandPop[a] > 0 || !bandSet[a])) { placeBand(a, dt); bandSet[a] = bandPop[a] <= 0 && arrived(a) } })
         placeBrush(dt, now)
+        for (const p of pins) {
+          if (p.pop > 0) {
+            p.pop = Math.max(0, p.pop - dt * 3.2)
+            p.obj.scale.setScalar(1 + Math.sin(p.pop * Math.PI) * 0.45)
+          }
+        }
         view.update()
       }
     },
     dispose() {
+      clearPins()
       cv.removeEventListener('pointerdown', down)
       cv.removeEventListener('pointermove', moving)
       cv.removeEventListener('pointerup', up)
diff --git a/src/core/salonobj3d.ts b/src/core/salonobj3d.ts
index d939944..bb7bbcc 100644
--- a/src/core/salonobj3d.ts
+++ b/src/core/salonobj3d.ts
@@ -163,5 +163,90 @@ export function salonObjets(THREE: T3) {
     g.userData.bow = bow
     return g
   }
-  return { brosse, elastique }
+
+  /** Une barrette 3D (étoile dorée, fleur rose, papillon lilas ou cœur rouge),
+      la face décorée vers +z pour se plaquer contre la normale des cheveux. */
+  function barrette(env: THREE.Texture, kind: 'etoile' | 'fleur' | 'papillon' | 'coeur') {
+    const g = new THREE.Group()
+    const or = new THREE.MeshPhysicalMaterial({ color: '#E8B43C', metalness: 0.92, roughness: 0.24, envMap: env, envMapIntensity: 0.85 })
+    const laque = (color: string) => new THREE.MeshPhysicalMaterial({
+      color, roughness: 0.26, clearcoat: 0.95, clearcoatRoughness: 0.1, envMap: env, envMapIntensity: 0.45
+    })
+    // Petite pince dorée discrète derrière le motif
+    const clip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.22, 6, 12), or)
+    clip.rotation.z = Math.PI / 2
+    clip.position.z = -0.012
+    g.add(clip)
+
+    if (kind === 'etoile') {
+      const sh = new THREE.Shape()
+      for (let k = 0; k < 10; k++) {
+        const a = (k / 10) * Math.PI * 2 + Math.PI / 10 - Math.PI / 2
+        const r = k & 1 ? 0.068 : 0.145
+        sh[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
+      }
+      sh.closePath()
+      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3 })
+      const m = new THREE.Mesh(geo, or)
+      m.position.z = 0.004
+      g.add(m)
+      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), laque('#FF77A8'))
+      gem.scale.set(1, 1, 0.55)
+      gem.position.z = 0.036
+      g.add(gem)
+    } else if (kind === 'fleur') {
+      const petMat = laque('#F57AA8')
+      const petGeo = new THREE.SphereGeometry(0.068, 14, 12)
+      for (let k = 0; k < 5; k++) {
+        const a = (k / 5) * Math.PI * 2 + Math.PI / 2
+        const p = new THREE.Mesh(petGeo, petMat)
+        p.scale.set(0.95, 1.15, 0.42)
+        p.position.set(Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.018)
+        p.rotation.z = a - Math.PI / 2
+        g.add(p)
+      }
+      const center = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), or)
+      center.scale.set(1, 1, 0.55)
+      center.position.z = 0.032
+      g.add(center)
+    } else if (kind === 'papillon') {
+      const wingMat = laque('#9E7BFF')
+      const dotMat = laque('#FFE07A')
+      const big = new THREE.SphereGeometry(0.095, 14, 12)
+      const small = new THREE.SphereGeometry(0.068, 14, 12)
+      for (const s of [-1, 1]) {
+        const topW = new THREE.Mesh(big, wingMat)
+        topW.scale.set(1.15, 0.85, 0.24)
+        topW.position.set(s * 0.1, 0.055, 0.035)
+        topW.rotation.set(-0.15, -s * 0.42, s * 0.22)
+        g.add(topW)
+        const botW = new THREE.Mesh(small, wingMat)
+        botW.scale.set(1.0, 0.9, 0.24)
+        botW.position.set(s * 0.075, -0.058, 0.028)
+        botW.rotation.set(0.1, -s * 0.35, -s * 0.25)
+        g.add(botW)
+        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), dotMat)
+        dot.scale.set(1, 1, 0.4)
+        dot.position.set(s * 0.11, 0.06, 0.056)
+        g.add(dot)
+      }
+      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.12, 6, 10), or)
+      body.position.z = 0.025
+      g.add(body)
+    } else {
+      const sh = new THREE.Shape()
+      sh.moveTo(0, -0.11)
+      sh.bezierCurveTo(0.14, -0.02, 0.16, 0.12, 0.07, 0.13)
+      sh.bezierCurveTo(0.02, 0.135, 0, 0.08, 0, 0.06)
+      sh.bezierCurveTo(0, 0.08, -0.02, 0.135, -0.07, 0.13)
+      sh.bezierCurveTo(-0.16, 0.12, -0.14, -0.02, 0, -0.11)
+      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.016, bevelSegments: 4 })
+      const m = new THREE.Mesh(geo, laque('#E23D62'))
+      m.position.z = 0.005
+      g.add(m)
+    }
+    return g
+  }
+
+  return { brosse, elastique, barrette }
 }
diff --git a/src/core/scene3d.ts b/src/core/scene3d.ts
index 06b306c..6185aa4 100644
--- a/src/core/scene3d.ts
+++ b/src/core/scene3d.ts
@@ -39,34 +39,98 @@ export interface DecorItem {
   tint?: number
 }
 
-/** Pose une liste de modèles dans la scène ; renvoie le groupe (déjà ajouté). */
+/** Pose une liste de modèles dans la scène ; renvoie le groupe (déjà ajouté).
+    Tout modèle posé deux fois ou plus (même kit/teinte) est automatiquement
+    instancié (`InstancedMesh`) : 60 sapins ne coûtent plus que quelques appels
+    de dessin sur tablette. */
 export async function decor(stage: Stage, items: DecorItem[]): Promise<import('three').Group> {
   const { T, scene } = stage
   const group = new T.Group()
-  const loaded = await Promise.all(items.map(async it => {
-    const [kit, name] = it.model.split('/')
-    const g = await loadModel(kit, name)
-    fitModel(T, g, it.size)
-    if ((it.shade !== undefined && it.shade !== 1) || it.tint !== undefined) {
-      // Les matériaux sont partagés avec le prototype en cache : on les clone
-      const tint = it.tint !== undefined ? new T.Color(it.tint) : null
-      g.traverse((o: import('three').Object3D) => {
-        const m = o as import('three').Mesh
-        if (!m.isMesh) return
-        const mat = (m.material as import('three').MeshStandardMaterial).clone()
-        if (it.shade !== undefined) mat.color.multiplyScalar(it.shade)
+  const buckets = new Map<string, DecorItem[]>()
+  for (const it of items) {
+    const key = `${it.model}|${it.shade ?? ''}|${it.tint ?? ''}`
+    let list = buckets.get(key)
+    if (!list) buckets.set(key, list = [])
+    list.push(it)
+  }
+  const applyTint = (g: import('three').Object3D, shade?: number, tintHex?: number) => {
+    if ((shade === undefined || shade === 1) && tintHex === undefined) return
+    const tint = tintHex !== undefined ? new T.Color(tintHex) : null
+    g.traverse((o: import('three').Object3D) => {
+      const m = o as import('three').Mesh
+      if (!m.isMesh) return
+      const mats = Array.isArray(m.material) ? m.material : [m.material]
+      const next = mats.map(src => {
+        const mat = (src as import('three').MeshStandardMaterial).clone()
+        if (shade !== undefined) mat.color.multiplyScalar(shade)
         if (tint) mat.color.multiply(tint)
-        m.material = mat
+        return mat
       })
+      m.material = Array.isArray(m.material) ? next : next[0]
+    })
+  }
+  const built = await Promise.all([...buckets.values()].map(async list => {
+    const first = list[0]
+    const [kit, name] = first.model.split('/')
+    const proto = await loadModel(kit, name)
+    applyTint(proto, first.shade, first.tint)
+    if (list.length === 1) {
+      fitModel(T, proto, first.size)
+      const box = new T.Box3().setFromObject(proto)
+      proto.position.set(first.x, -box.min.y, first.z)
+      proto.rotation.y = first.rot ?? Math.random() * Math.PI * 2
+      return [proto as import('three').Object3D]
+    }
+    proto.updateWorldMatrix(true, true)
+    const box = new T.Box3().setFromObject(proto)
+    const sz = box.getSize(new T.Vector3())
+    const maxDim = Math.max(sz.x, sz.y, sz.z) || 1
+    const minY = box.min.y
+    const parts: { mesh: import('three').Mesh; rel: import('three').Matrix4 }[] = []
+    proto.traverse(o => {
+      const m = o as import('three').Mesh
+      if (m.isMesh && m.geometry && !Array.isArray(m.material)) {
+        parts.push({ mesh: m, rel: m.matrixWorld.clone() })
+      }
+    })
+    // Repli si un modèle a un tableau multi-matériaux
+    if (!parts.length) {
+      const out: import('three').Object3D[] = []
+      for (const it of list) {
+        const g = proto.clone(true)
+        fitModel(T, g, it.size)
+        const b = new T.Box3().setFromObject(g)
+        g.position.set(it.x, -b.min.y, it.z)
+        g.rotation.y = it.rot ?? Math.random() * Math.PI * 2
+        out.push(g)
+      }
+      return out
     }
-    // Posé au sol : le point le plus bas du modèle à y = 0
-    const box = new T.Box3().setFromObject(g)
-    g.position.set(it.x, -box.min.y, it.z)
-    g.rotation.y = it.rot ?? Math.random() * Math.PI * 2
-    return g
+    const itemM = new T.Matrix4(), instM = new T.Matrix4()
+    const pos = new T.Vector3(), quat = new T.Quaternion(), scl = new T.Vector3(), eul = new T.Euler()
+    const itemMats = list.map(it => {
+      const k = it.size / maxDim
+      pos.set(it.x, -minY * k, it.z)
+      eul.set(0, it.rot ?? Math.random() * Math.PI * 2, 0)
+      quat.setFromEuler(eul)
+      scl.setScalar(k)
+      return itemM.compose(pos, quat, scl).clone()
+    })
+    return parts.map(({ mesh, rel }) => {
+      const im = new T.InstancedMesh(mesh.geometry, mesh.material as import('three').Material, list.length)
+      for (let i = 0; i < list.length; i++) {
+        instM.multiplyMatrices(itemMats[i], rel)
+        im.setMatrixAt(i, instM)
+      }
+      im.instanceMatrix.needsUpdate = true
+      im.castShadow = mesh.castShadow
+      im.receiveShadow = mesh.receiveShadow
+      stage.keep({ dispose: () => im.dispose() })
+      return im as import('three').Object3D
+    })
   }))
   if (!stage.alive) return group
-  loaded.forEach(g => group.add(g))
+  for (const objs of built) for (const o of objs) group.add(o)
   scene.add(group)
   return group
 }
diff --git a/src/core/three3d.test.ts b/src/core/three3d.test.ts
new file mode 100644
index 0000000..46fc0f6
--- /dev/null
+++ b/src/core/three3d.test.ts
@@ -0,0 +1,50 @@
+import { describe, expect, it, vi } from 'vitest'
+import * as THREE from 'three'
+import { disposeTree, fixedStep, markSharedGpu } from './three3d'
+
+describe('three3d : nettoyage GPU protégé', () => {
+  it('libère les ressources propres à la scène sans détruire les prototypes partagés', () => {
+    const root = new THREE.Group()
+
+    const ownGeo = new THREE.BoxGeometry(1, 1, 1)
+    const ownTex = new THREE.Texture()
+    const ownMat = new THREE.MeshStandardMaterial({ map: ownTex })
+    const ownGeoSpy = vi.spyOn(ownGeo, 'dispose')
+    const ownTexSpy = vi.spyOn(ownTex, 'dispose')
+    const ownMatSpy = vi.spyOn(ownMat, 'dispose')
+    root.add(new THREE.Mesh(ownGeo, ownMat))
+
+    const sharedGeo = new THREE.SphereGeometry(1, 8, 8)
+    const sharedTex = new THREE.Texture()
+    const clonedMat = new THREE.MeshStandardMaterial({ map: sharedTex })
+    markSharedGpu(sharedGeo)
+    markSharedGpu(sharedTex)
+    const sharedGeoSpy = vi.spyOn(sharedGeo, 'dispose')
+    const sharedTexSpy = vi.spyOn(sharedTex, 'dispose')
+    const clonedMatSpy = vi.spyOn(clonedMat, 'dispose')
+    root.add(new THREE.Mesh(sharedGeo, clonedMat))
+
+    disposeTree(THREE, root)
+
+    expect(ownGeoSpy).toHaveBeenCalledTimes(1)
+    expect(ownTexSpy).toHaveBeenCalledTimes(1)
+    expect(ownMatSpy).toHaveBeenCalledTimes(1)
+    expect(sharedGeoSpy).not.toHaveBeenCalled()
+    expect(sharedTexSpy).not.toHaveBeenCalled()
+    expect(clonedMatSpy).toHaveBeenCalledTimes(1)
+    expect(root.children.length).toBe(0)
+  })
+})
+
+describe('three3d : fixedStep', () => {
+  it('accumule les petits pas et borne les gros sauts (pas de spirale de la mort)', () => {
+    const step = fixedStep(0.1, 3)
+    let ticks = 0
+    step(0.05, () => ticks++)
+    expect(ticks).toBe(0)
+    step(0.06, () => ticks++)
+    expect(ticks).toBe(1)
+    step(5, () => ticks++)
+    expect(ticks).toBe(4) // 3 pas max malgré un saut de 5 s
+  })
+})
diff --git a/src/core/three3d.ts b/src/core/three3d.ts
index 1e0a92f..8b61314 100644
--- a/src/core/three3d.ts
+++ b/src/core/three3d.ts
@@ -345,6 +345,11 @@ const MAPS = [
   'clearcoatMap', 'transmissionMap', 'thicknessMap', 'sheenColorMap', 'gradientMap'
 ]
 
+/** Ressources GPU partagées entre plusieurs scènes (ex. prototypes en cache de
+    `loadModel`) : jamais détruites par `disposeTree` quand un jeu se ferme. */
+const sharedGpu = new WeakSet<object>()
+export function markSharedGpu(res: object) { sharedGpu.add(res) }
+
 export function disposeTree(T: T3, root: import('three').Object3D) {
   const geos = new Set<import('three').BufferGeometry>()
   const mats = new Set<import('three').Material>()
@@ -353,11 +358,14 @@ export function disposeTree(T: T3, root: import('three').Object3D) {
     if (m.geometry) geos.add(m.geometry)
     if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach(mm => mats.add(mm))
   })
-  geos.forEach(g => g.dispose())
+  geos.forEach(g => { if (!sharedGpu.has(g)) g.dispose() })
   mats.forEach(m => {
     const slots = m as unknown as Record<string, { dispose?: () => void } | undefined>
-    for (const k of MAPS) slots[k]?.dispose?.()
-    m.dispose()
+    for (const k of MAPS) {
+      const t = slots[k]
+      if (t && !sharedGpu.has(t)) t.dispose?.()
+    }
+    if (!sharedGpu.has(m)) m.dispose()
   })
   // Vide la scène pour libérer les références JS
   while (root.children.length) root.remove(root.children[0])
@@ -435,22 +443,33 @@ export function bumpyNormal(T: T3, strength = 22, repeat = 1) {
   const img = g.createImageData(256, 256)
   const h = new Float32Array(256 * 256)
   for (let i = 0; i < h.length; i++) h[i] = Math.random()
-  // Lissage : le bruit brut donne un relief sale, un flou léger le rend organique
+  // Lissage séparable 5×5 (passe horizontale puis verticale : 2,5× plus rapide)
+  const tmp = new Float32Array(h.length)
   const s = new Float32Array(h.length)
   for (let y = 0; y < 256; y++) {
+    const row = y * 256
     for (let x = 0; x < 256; x++) {
-      let sum = 0
-      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
-        sum += h[((y + dy + 256) % 256) * 256 + ((x + dx + 256) % 256)]
-      }
-      s[y * 256 + x] = sum / 25
+      tmp[row + x] = (
+        h[row + ((x + 254) & 255)] + h[row + ((x + 255) & 255)] + h[row + x] +
+        h[row + ((x + 1) & 255)] + h[row + ((x + 2) & 255)]
+      ) * 0.2
+    }
+  }
+  for (let y = 0; y < 256; y++) {
+    const r0 = ((y + 254) & 255) * 256, r1 = ((y + 255) & 255) * 256, r2 = y * 256
+    const r3 = ((y + 1) & 255) * 256, r4 = ((y + 2) & 255) * 256
+    for (let x = 0; x < 256; x++) {
+      s[r2 + x] = (tmp[r0 + x] + tmp[r1 + x] + tmp[r2 + x] + tmp[r3 + x] + tmp[r4 + x]) * 0.2
     }
   }
   for (let y = 0; y < 256; y++) {
+    const row = y * 256
+    const up = ((y + 255) & 255) * 256
+    const dn = ((y + 1) & 255) * 256
     for (let x = 0; x < 256; x++) {
-      const i = y * 256 + x
-      const dx = (s[y * 256 + ((x + 1) % 256)] - s[y * 256 + ((x + 255) % 256)]) * strength
-      const dy = (s[((y + 1) % 256) * 256 + x] - s[((y + 255) % 256) * 256 + x]) * strength
+      const i = row + x
+      const dx = (s[row + ((x + 1) & 255)] - s[row + ((x + 255) & 255)]) * strength
+      const dy = (s[dn + x] - s[up + x]) * strength
       img.data[i * 4] = Math.max(0, Math.min(255, 128 - dx * 127))
       img.data[i * 4 + 1] = Math.max(0, Math.min(255, 128 - dy * 127))
       img.data[i * 4 + 2] = 255
@@ -500,18 +519,36 @@ export function loadModel(kit: string, name: string): Promise<import('three').Gr
         if (!o.isMesh) return
         o.castShadow = true
         o.receiveShadow = true
+        if (o.geometry) sharedGpu.add(o.geometry)
         // Kenney sort ses kits en filtrage « plus proche » : ça pixellise à
         // l'écran. On repasse en linéaire, la texture est un atlas de couleurs.
-        const m = o.material as import('three').MeshStandardMaterial | undefined
-        if (m?.map) { m.map.magFilter = T.LinearFilter; m.map.minFilter = T.LinearMipmapLinearFilter; m.map.needsUpdate = true }
-        if (m) { m.roughness = 0.62; m.metalness = 0.02 }
+        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
+        for (const mat of mats) {
+          sharedGpu.add(mat)
+          const m = mat as import('three').MeshStandardMaterial
+          if (m.map) { m.map.magFilter = T.LinearFilter; m.map.minFilter = T.LinearMipmapLinearFilter; m.map.needsUpdate = true }
+          m.roughness = 0.62; m.metalness = 0.02
+          const slots = mat as unknown as Record<string, object | undefined>
+          for (const k of MAPS) if (slots[k]) sharedGpu.add(slots[k]!)
+        }
       })
       return gltf.scene as unknown as import('three').Group
     })()
     models.set(key, p)
     p.catch(() => models.delete(key))
   }
-  return p.then(g => g.clone(true))
+  // Chaque clone reçoit ses propres matériaux (évite que `plainify` ou une
+  // teinte ne contamine les autres jeux), tout en partageant géométries et
+  // textures protégées par `sharedGpu`.
+  return p.then(g => {
+    const clone = g.clone(true)
+    clone.traverse(obj => {
+      const o = obj as import('three').Mesh
+      if (!o.isMesh || !o.material) return
+      o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone()
+    })
+    return clone
+  })
 }
 
 /** Met un modèle à l'échelle voulue et le pose sur son point le plus bas. */
diff --git a/src/core/types.ts b/src/core/types.ts
index 79438e6..e1c988a 100644
--- a/src/core/types.ts
+++ b/src/core/types.ts
@@ -103,3 +103,10 @@ export interface GameDef {
   /** Monte le jeu dans root et renvoie une fonction de nettoyage idempotente. */
   mount(ctx: GameContext): () => void
 }
+
+/** Entrée légère du catalogue (`src/games/index.ts`) : tout ce qu'il faut pour
+    l'accueil et l'ouverture du jeu, sans charger le module du jeu ni ses
+    moteurs 3D avant qu'il ne soit ouvert. */
+export type GameEntry = Omit<GameDef, 'hand' | 'mount'> & {
+  load(): Promise<GameDef>
+}
diff --git a/src/core/utils.ts b/src/core/utils.ts
index 67e862f..880370d 100644
--- a/src/core/utils.ts
+++ b/src/core/utils.ts
@@ -28,5 +28,6 @@ export function boardSize(base: number): number {
 }
 
 export function toast(msg: string) {
+  if (typeof window === 'undefined') return
   window.dispatchEvent(new CustomEvent('ferme:toast', { detail: msg }))
 }
diff --git a/src/core/voice.ts b/src/core/voice.ts
index 0c68c4d..9d481d0 100644
--- a/src/core/voice.ts
+++ b/src/core/voice.ts
@@ -25,7 +25,10 @@ let pending = 0
 let unlocked = false
 
 const synth = (): SpeechSynthesis | null => {
-  try { return 'speechSynthesis' in window ? window.speechSynthesis : null } catch { return null }
+  try {
+    if ((window as unknown as { __BOT?: boolean }).__BOT) return null
+    return 'speechSynthesis' in window ? window.speechSynthesis : null
+  } catch { return null }
 }
 
 function pickFrVoice() {
diff --git a/src/core/winter.ts b/src/core/winter.ts
index 55bee3e..d2fbba3 100644
--- a/src/core/winter.ts
+++ b/src/core/winter.ts
@@ -181,44 +181,50 @@ function clouds(T: T3, tex: import('three').Texture) {
   return list
 }
 
-/** Des montagnes en facettes, coiffées de neige, sur tout l'horizon. */
-function mountains(T: T3, scene: import('three').Scene) {
+/** Des montagnes en facettes, coiffées de neige, sur tout l'horizon (2 InstancedMesh). */
+function mountains(stage: Stage) {
+  const { T, scene } = stage
   const rockMat = new T.MeshStandardMaterial({ color: 0x5E7396, roughness: 0.95, flatShading: true })
   const capMat = new T.MeshStandardMaterial({ color: 0xF2F7FF, roughness: 0.8, flatShading: true })
-  const g = new T.Group()
-  const n = 16
+  const coneGeo = new T.ConeGeometry(1, 1, 6, 1)
+  const n = 16, k = 0.38
+  const rocks = new T.InstancedMesh(coneGeo, rockMat, n)
+  const caps = new T.InstancedMesh(coneGeo, capMat, n)
+  const m = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), scl = new T.Vector3(), e = new T.Euler()
   for (let i = 0; i < n; i++) {
     const a = (i / n) * Math.PI * 2 + Math.random() * 0.2
     const r = 62 + Math.random() * 18
     const h = 14 + Math.random() * 16
     const w = 16 + Math.random() * 12
-    const seg = 5 + (i % 3)
-    const peak = new T.Mesh(new T.ConeGeometry(w, h, seg, 1), rockMat)
-    peak.position.set(Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r)
-    peak.rotation.y = Math.random() * Math.PI
-    // La calotte : le même cône, plus petit, recalé sur le sommet
-    const k = 0.38
-    const cap = new T.Mesh(new T.ConeGeometry(w * k * 1.04, h * k, seg, 1), capMat)
-    cap.position.y = h / 2 - (h * k) / 2 + 0.05
-    peak.add(cap)
-    g.add(peak)
+    const x = Math.cos(a) * r, z = Math.sin(a) * r, ry = Math.random() * Math.PI
+    q.setFromEuler(e.set(0, ry, 0))
+    m.compose(pos.set(x, h / 2 - 1, z), q, scl.set(w, h, w))
+    rocks.setMatrixAt(i, m)
+    m.compose(pos.set(x, h - 1 - (h * k) / 2 + 0.05, z), q, scl.set(w * k * 1.04, h * k, w * k * 1.04))
+    caps.setMatrixAt(i, m)
   }
-  scene.add(g)
+  rocks.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true
+  stage.keep({ dispose: () => { rocks.dispose(); caps.dispose() } })
+  scene.add(rocks, caps)
 }
 
-/** Des collines de neige douces entre la tour et les montagnes. */
-function hills(T: T3, scene: import('three').Scene, snowMat: import('three').Material) {
-  const geo = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)
-  for (const [x, z, s, h] of [
+/** Des collines de neige douces entre la tour et les montagnes (1 InstancedMesh). */
+function hills(stage: Stage, snowMat: import('three').Material) {
+  const { T, scene } = stage
+  const geo = new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)
+  const pts = [
     [-34, -38, 16, 3.2], [8, -50, 20, 4], [42, -28, 15, 2.8], [48, 10, 17, 3.4],
     [26, 44, 16, 3], [-20, 46, 18, 3.6], [-50, 8, 17, 3.2], [-44, -14, 12, 2.2]
-  ] as const) {
-    const m = new T.Mesh(geo, snowMat)
-    m.scale.set(s, h, s * 0.8)
-    m.position.set(x, -0.2, z)
-    m.receiveShadow = true
-    scene.add(m)
-  }
+  ] as const
+  const im = new T.InstancedMesh(geo, snowMat, pts.length)
+  const m = new T.Matrix4(), pos = new T.Vector3(), q = new T.Quaternion(), scl = new T.Vector3()
+  pts.forEach(([x, z, s, h], i) => {
+    im.setMatrixAt(i, m.compose(pos.set(x, -0.2, z), q, scl.set(s, h, s * 0.8)))
+  })
+  im.instanceMatrix.needsUpdate = true
+  im.receiveShadow = true
+  stage.keep({ dispose: () => im.dispose() })
+  scene.add(im)
 }
 
 /* ---- Le chalet : grille de 2 × 2 cases (une case = 1 unité Kenney) ----
@@ -228,15 +234,28 @@ function hills(T: T3, scene: import('three').Scene, snowMat: import('three').Mat
 async function cabin(T: T3): Promise<{ obj: import('three').Group; chimney: import('three').Vector3 }> {
   const names = ['cabin-wall', 'cabin-window-a', 'cabin-door-rotate', 'cabin-corner-logs', 'cabin-roof-snow',
     'cabin-roof-snow-chimney', 'cabin-wall-roof', 'cabin-wall-wreath'] as const
-  const proto = Object.fromEntries(await Promise.all(names.map(async n => [n, await loadModel('holiday', n)] as const)))
+  const [protoEntries, U] = await Promise.all([
+    Promise.all(names.map(async n => [n, await loadModel('holiday', n)] as const)),
+    import('three/examples/jsm/utils/BufferGeometryUtils.js')
+  ])
+  const proto = Object.fromEntries(protoEntries)
   const g = new T.Group()
+  // Partage des matériaux assombris entre toutes les pièces du chalet (permet la fusion en 1-2 appels)
+  const sharedMats = new Map<string, import('three').MeshStandardMaterial>()
   const put = (name: typeof names[number], x: number, y: number, z: number, rot: number, mirror = false) => {
     const o = proto[name].clone(true)
     o.traverse(m => {
       const mesh = m as import('three').Mesh
       if (!mesh.isMesh) return
-      const mat = (mesh.material as import('three').MeshStandardMaterial).clone()
-      mat.color.multiplyScalar(SHADE * 0.82)
+      const src = mesh.material as import('three').MeshStandardMaterial
+      const key = `${src.map?.uuid ?? ''}|${src.color.getHex()}|${mirror ? 'm' : 'n'}`
+      let mat = sharedMats.get(key)
+      if (!mat) {
+        mat = src.clone()
+        mat.color.multiplyScalar(SHADE * 0.82)
+        if (mirror) mat.side = T.DoubleSide
+        sharedMats.set(key, mat)
+      }
       mesh.material = mat
     })
     o.position.set(x, y, z)
@@ -269,8 +288,42 @@ async function cabin(T: T3): Promise<{ obj: import('three').Group; chimney: impo
   put('cabin-roof-snow-chimney', 0.5, 1, -0.5, 0)
   put('cabin-roof-snow', -0.5, 1, 0.5, P)
   put('cabin-roof-snow', -0.5, 1, -0.5, P)
+  // Fusion des 20 pièces par matériau (les 2 demi-pignons en miroir restent intacts pour garder leurs normales)
+  g.updateMatrixWorld(true)
+  const byMat = new Map<import('three').Material, import('three').BufferGeometry[]>()
+  const merged = new T.Group()
+  g.traverse(o => {
+    const mesh = o as import('three').Mesh
+    if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material)) return
+    if (mesh.matrixWorld.determinant() < 0) {
+      const keep = mesh.clone()
+      keep.matrixAutoUpdate = false
+      keep.matrix.copy(mesh.matrixWorld)
+      keep.castShadow = true
+      keep.receiveShadow = true
+      merged.add(keep)
+      return
+    }
+    const cloned = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
+    cloned.applyMatrix4(mesh.matrixWorld)
+    for (const k of Object.keys(cloned.attributes)) {
+      if (k !== 'position' && k !== 'normal' && k !== 'uv') cloned.deleteAttribute(k)
+    }
+    let list = byMat.get(mesh.material)
+    if (!list) byMat.set(mesh.material, list = [])
+    list.push(cloned)
+  })
+  for (const [mat, geos] of byMat) {
+    const geo = U.mergeGeometries(geos, false)
+    geos.forEach(x => x.dispose())
+    if (!geo) continue
+    const m = new T.Mesh(geo, mat)
+    m.castShadow = true
+    m.receiveShadow = true
+    merged.add(m)
+  }
   // Le haut de la cheminée : le point le plus haut de sa pièce, côté cheminée
-  return { obj: g, chimney: new T.Vector3(0.3, 2.45, -0.45) }
+  return { obj: merged.children.length ? merged : g, chimney: new T.Vector3(0.3, 2.45, -0.45) }
 }
 
 /** Pose tout le décor ; les modèles arrivent en arrière-plan (le jeu n'attend pas). */
@@ -282,8 +335,8 @@ export function winterScene(stage: Stage, o: {
   const sky = skyDome(T)
   scene.add(sky.mesh)
   scene.background = new T.Color(WINTER_SKY.horizon)
-  mountains(T, scene)
-  hills(T, scene, o.snowMat)
+  mountains(stage)
+  hills(stage, o.snowMat)
 
   const dot = stage.keep(dotTex(T))
   const starPts = stars(T, dot)
diff --git a/src/games/catalog.test.ts b/src/games/catalog.test.ts
new file mode 100644
index 0000000..02e71fb
--- /dev/null
+++ b/src/games/catalog.test.ts
@@ -0,0 +1,47 @@
+import { describe, expect, it } from 'vitest'
+import { GAMES, WORLDS, gameById } from './index'
+import { BADGE } from '../core/badges'
+import { POSTERS } from '../core/posters'
+
+const affiches = new Set(Object.keys(import.meta.glob('/public/assets/affiches/*.webp')).map(f => f.split('/').pop()))
+
+describe('catalogue des jeux : cohérence et chargement à la demande', () => {
+  it('chaque jeu est unique, vit dans exactement un univers et a sa vignette et son affiche', () => {
+    const ids = new Set<string>()
+    const names = new Set<string>()
+    const seen = new Map<string, number>()
+    for (const w of WORLDS) for (const g of w.games) seen.set(g.id, (seen.get(g.id) || 0) + 1)
+    for (const g of GAMES) {
+      expect(ids.has(g.id), `id en double : ${g.id}`).toBe(false)
+      expect(names.has(g.name), `nom en double : ${g.name}`).toBe(false)
+      ids.add(g.id)
+      names.add(g.name)
+      expect(seen.get(g.id), `${g.id} dans WORLDS`).toBe(1)
+      expect(gameById(g.id)).toBe(g)
+      expect(BADGE[g.id], `vignette manquante pour ${g.id}`).toBeTruthy()
+      expect(POSTERS.has(g.id), `affiche manquante dans POSTERS pour ${g.id}`).toBe(true)
+      expect(affiches.has(`${g.id}.webp`), `fichier affiche manquant pour ${g.id}`).toBe(true)
+    }
+    expect(seen.size).toBe(GAMES.length)
+  })
+
+  it('chaque fiche légère correspond trait pour trait au GameDef chargé à la demande', async () => {
+    for (const entry of GAMES) {
+      const def = await entry.load()
+      expect(def.id, entry.id).toBe(entry.id)
+      expect(def.name, entry.id).toBe(entry.name)
+      expect(def.icon, entry.id).toBe(entry.icon)
+      expect(def.sq, entry.id).toBe(entry.sq)
+      expect(def.cat, entry.id).toBe(entry.cat)
+      expect(def.subtitle, entry.id).toBe(entry.subtitle)
+      expect(def.music, entry.id).toBe(entry.music)
+      expect(def.duo, entry.id).toBe(entry.duo)
+      expect(def.ops, entry.id).toBe(entry.ops)
+      expect(def.who, entry.id).toBe(entry.who)
+      expect(def.tables, entry.id).toBe(entry.tables)
+      expect(def.noTier, entry.id).toBe(entry.noTier)
+      expect(def.variants, entry.id).toEqual(entry.variants)
+      expect(typeof def.mount, entry.id).toBe('function')
+    }
+  }, 30_000)
+})
diff --git a/src/games/coiffure.ts b/src/games/coiffure.ts
index c53e24d..9d9ba08 100644
--- a/src/games/coiffure.ts
+++ b/src/games/coiffure.ts
@@ -2,7 +2,7 @@
 import type { GameDef, GameContext } from '../core/types'
 import { createStage, loader, type Stage } from '../core/three3d'
 import { createSalon, type Bruit, type Salon } from '../core/salon3d'
-import { COIFFURES, TEINTES, packSalon, readSalon, type Coiffure, type Saved, type Step } from '../core/salon'
+import { ACCESSOIRES, COIFFURES, MAX_PINS, TEINTES, packSalon, readSalon, type Accessoire, type Coiffure, type Saved, type Step } from '../core/salon'
 import { sfx, preloadSfx } from '../core/sfx'
 import { tone } from '../core/audio'
 import { confetti } from '../core/fx'
@@ -36,8 +36,13 @@ interface State {
   stage: Stage
   salon: Salon
   saved: Saved
-  /** Ce qui est à l'écran : rien en cours, une coiffure en cours, finie. */
-  phase: 'libre' | 'fait' | 'finie' | 'fin'
+  /** Ce qui est à l'écran : choix, coiffure guidée, salon libre, coiffure finie, fin. */
+  phase: 'libre' | 'fait' | 'salon' | 'finie' | 'fin'
+  /** En salon libre, on a déjà brossé ou posé une barrette : « Fini » est prêt. */
+  freeTouched: boolean
+  /** Miroir : retournement rapide vers le visage (sans double rendu GPU), et angle précédent à retrouver. */
+  mirror: boolean
+  savedYaw: number | null
   /** Le sourire (0..1) et ce vers quoi il va ; les paupières. */
   rire: number
   but: number
@@ -83,9 +88,27 @@ function showStep(i: number, st: Step, n: number, quiet: boolean) {
 }
 function showPicks() {
   const s = me
-  ctx.root.querySelectorAll<HTMLElement>('.cf-coif').forEach(b => b.classList.toggle('sel', !!s && s.phase !== 'libre' && s.salon.recette.id === b.dataset.coif))
+  ctx.root.querySelectorAll<HTMLElement>('.cf-coif[data-coif]').forEach(b => b.classList.toggle('sel', !!s && (s.phase === 'fait' || s.phase === 'finie') && s.salon.recette.id === b.dataset.coif))
+  ctx.root.querySelector<HTMLElement>('#cfLibre')?.classList.toggle('sel', !!s && s.phase === 'salon')
+  ctx.root.querySelector<HTMLElement>('#cfMirror')?.classList.toggle('sel', !!s && s.mirror)
   ctx.root.querySelectorAll<HTMLElement>('.cf-teinte').forEach(b => b.classList.toggle('sel', !!s && s.saved.t === Number(b.dataset.t)))
-  $('.cf-wrap').dataset.phase = s?.phase ?? 'libre'
+  const wrap = $('.cf-wrap')
+  wrap.dataset.phase = s?.phase ?? 'libre'
+  wrap.dataset.mirror = s?.mirror ? '1' : ''
+  wrap.dataset.freeDone = s && s.phase === 'salon' && s.freeTouched ? '1' : ''
+  const pinUndo = ctx.root.querySelector<HTMLButtonElement>('#cfPinUndo')
+  if (pinUndo) pinUndo.hidden = !s || s.salon.pinCount === 0
+  const pinFull = !!s && s.salon.pinCount >= MAX_PINS
+  ctx.root.querySelectorAll<HTMLButtonElement>('.cf-pin').forEach(b => { b.disabled = pinFull })
+}
+
+function savePins(s: State) {
+  const list = s.salon.getPins()
+  if (list.length) s.saved.pins = list
+  else delete s.saved.pins
+  if (s.phase === 'salon') s.freeTouched = true
+  box.save(who, packSalon(s.saved))
+  showPicks()
 }
 
 /** Coiffée : elle se tourne vers nous et sourit, puis montre sa coiffure. */
@@ -111,28 +134,54 @@ function commencer(id: Coiffure) {
   // (déjà en train de la faire : un toucher perdu n'efface rien ; « Rejouer » est dans la barre)
   if (s.phase === 'fait' && s.salon.recette.id === id && s.salon.stepI > 0) return
   s.phase = 'fait'
+  s.freeTouched = false
+  s.mirror = false
+  s.savedYaw = null
   s.but = 0
   s.salon.start(id)
   sfx('select', { vol: 0.4 })
   showPicks()
 }
 
-/** Sa carte : la photo de sa coiffure finie (celle d'avant aussi, si elle a changé de teinte). */
+function commencerLibre() {
+  const s = me
+  if (!s || s.phase === 'fin') return
+  s.phase = 'salon'
+  s.freeTouched = s.salon.pinCount > 0
+  s.mirror = false
+  s.savedYaw = null
+  s.but = 0.25
+  s.saved.c = null
+  box.save(who, packSalon(s.saved))
+  s.salon.salonLibre()
+  $('.cf-wrap').dataset.k = 'libre'
+  $('.cf-texte').innerHTML = '<b>✦</b>Brosse et pose tes barrettes où tu veux !'
+  $('.cf-pas').innerHTML = ''
+  sfx('select', { vol: 0.45 })
+  showPicks()
+  handNow()
+}
+
+/** Sa carte : la photo de sa coiffure finie ou libre. */
 function photo(s: State) {
-  if (s.salon.etape !== 'fini') return
+  if (s.salon.etape !== 'fini' && !(s.phase === 'salon' && s.freeTouched)) return
   const url = snapScene(s.stage, 400)
   if (url) box.setPhoto(who, url)
 }
 
 function finir(s: State) {
-  if (s.phase !== 'finie') return
+  if (s.phase !== 'finie' && !(s.phase === 'salon' && s.freeTouched)) return
+  const wasLibre = s.phase === 'salon'
   s.phase = 'fin'
+  s.mirror = false
+  s.savedYaw = null
   s.salon.freeze(true)
   showPicks()
   sfx('confirm', { vol: 0.4 })
   box.flush()
   photo(s)
-  ctx.finish({ title: 'Quelle belle coiffure !', msg: COIFFURES.find(c => c.id === s.salon.recette.id)!.fin, stars: 3 })
+  const msg = wasLibre ? 'Une coiffure rien qu’à toi !' : COIFFURES.find(c => c.id === s.salon.recette.id)!.fin
+  ctx.finish({ title: 'Quelle belle coiffure !', msg, stars: 3 })
 }
 
 /* ---------- Chaque image ---------- */
@@ -164,13 +213,30 @@ async function build(c: GameContext, arena: HTMLElement, saved: Saved): Promise<
   if (!c.alive()) { stage.dispose(); return null }
   stage.renderer.shadowMap.enabled = false
   try {
-    const salon = await createSalon({ stage, src: `${BASE}buste.glb`, after: (ms, fn) => { c.after(ms, fn) }, onStep: showStep, sound: bruit })
+    const salon = await createSalon({
+      stage,
+      src: `${BASE}buste.glb`,
+      after: (ms, fn) => { c.after(ms, fn) },
+      onStep: showStep,
+      sound: bruit,
+      onPins: () => { if (me) savePins(me) },
+      onFreeBrush: () => { if (me && me.phase === 'salon' && !me.freeTouched) { me.freeTouched = true; showPicks() } }
+    })
     if (!c.alive()) { salon.dispose(); stage.dispose(); return null }
-    return { stage, salon, saved, phase: 'libre', rire: 0, but: 0, cil: 1, dense: -1, fixe: 0 }
+    return { stage, salon, saved, phase: 'libre', freeTouched: false, mirror: false, savedYaw: null, rire: 0, but: 0, cil: 1, dense: -1, fixe: 0 }
   } catch (e) { stage.dispose(); throw e }
 }
 
 const FINI_ICON = '<svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="18" fill="#5EC97B"/><path d="m15 24.5 6 6L33.5 18" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
+const LIBRE_ICON = '<svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="21" fill="#FBE9F6"/><path d="M16 32c5-2 10-7 13-13" fill="none" stroke="#8C52D6" stroke-width="4" stroke-linecap="round"/><ellipse cx="29" cy="17" rx="9" ry="6.5" transform="rotate(-38 29 17)" fill="#8C52D6"/><path d="M29 13.5l1.1 2.4 2.6.3-2 1.8.5 2.6-2.2-1.3-2.2 1.3.5-2.6-2-1.8 2.6-.3z" fill="#FFD43B"/></svg>'
+const MIRROR_ICON = '<svg viewBox="0 0 48 48" width="30" height="30"><ellipse cx="24" cy="21" rx="12" ry="15" fill="#E8F6FF" stroke="#D99B16" stroke-width="3.6"/><path d="M19 14l-3 6M22 14l-5 10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M24 36v7M18 43h12" stroke="#D99B16" stroke-width="3.4" stroke-linecap="round"/></svg>'
+const UNDO_PIN_ICON = '<svg viewBox="0 0 48 48" width="24" height="24"><path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c6 0 11 4 11 9s-4 8-10 8h-4" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/></svg>'
+const PIN_ICON: Record<Accessoire, string> = {
+  etoile: '<svg viewBox="0 0 48 48" width="34" height="34"><path d="M24 7l5.2 10.6 11.7 1.7-8.5 8.2 2 11.6L24 33.6 13.6 39.1l2-11.6-8.5-8.2 11.7-1.7z" fill="#F4C44E" stroke="#B77E12" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="24" r="3.8" fill="#FF77A8"/></svg>',
+  fleur: '<svg viewBox="0 0 48 48" width="34" height="34"><g fill="#F47EA6" stroke="#C84B78" stroke-width="1.8"><circle cx="24" cy="13" r="6.5"/><circle cx="34" cy="20.5" r="6.5"/><circle cx="30" cy="32.5" r="6.5"/><circle cx="18" cy="32.5" r="6.5"/><circle cx="14" cy="20.5" r="6.5"/></g><circle cx="24" cy="24" r="6" fill="#FFD43B" stroke="#C68A12" stroke-width="2"/></svg>',
+  papillon: '<svg viewBox="0 0 48 48" width="34" height="34"><ellipse cx="16" cy="20" rx="9" ry="7" transform="rotate(-22 16 20)" fill="#A982FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="32" cy="20" rx="9" ry="7" transform="rotate(22 32 20)" fill="#A982FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="18" cy="30" rx="6.5" ry="5.5" transform="rotate(20 18 30)" fill="#C6A8FF" stroke="#6E46C9" stroke-width="2"/><ellipse cx="30" cy="30" rx="6.5" ry="5.5" transform="rotate(-20 30 30)" fill="#C6A8FF" stroke="#6E46C9" stroke-width="2"/><rect x="22" y="14" width="4" height="20" rx="2" fill="#E8B43C"/></svg>',
+  coeur: '<svg viewBox="0 0 48 48" width="34" height="34"><path d="M24 39S9 29.5 9 18.5C9 13 13 9 18 9c3.2 0 5.1 1.6 6 3.5C24.9 10.6 26.8 9 30 9c5 0 9 4 9 9.5C39 29.5 24 39 24 39z" fill="#E84A6A" stroke="#A61D3E" stroke-width="2.4" stroke-linejoin="round"/></svg>'
+}
 
 /* ---------- Le jeu ---------- */
 
@@ -183,6 +249,7 @@ export const coiffure: GameDef = {
     const s = me
     if (!s || s.phase === 'fin') return null
     if (s.phase === 'libre') return { choose: visible(root, '.cf-coif') }
+    if (s.phase === 'salon') return s.freeTouched ? null : { drag: [{ fx: 0.5, fy: 0.34 }, { fx: 0.5, fy: 0.64 }] }
     if (s.phase === 'finie') return { tap: visible(root, '#cfFini')[0] }
     const k = s.salon.etape, g = s.salon.geste()
     if (!g) return null
@@ -194,10 +261,18 @@ export const coiffure: GameDef = {
     ctx = c
     let dead = false
     c.root.innerHTML = `
-      <div class="arena g3-arena cf-wrap" id="cfWrap" data-who="" data-k="" data-phase="libre">
+      <div class="arena g3-arena cf-wrap" id="cfWrap" data-who="" data-k="" data-phase="libre" data-mirror="" data-free-done="">
         ${whoCards('cf')}
         ${meButton('cfMe', 'cf-me', 'Changer de fille')}
-        <div class="cf-coifs">${COIFFURES.map(x => `<span class="tool-item"><button class="cf-coif" data-coif="${x.id}" aria-label="${x.nom}"><img src="${BASE}${x.id}.webp" alt="" draggable="false"></button><i class="tool-cap">${x.nom}</i></span>`).join('')}</div>
+        <span class="tool-item cf-mirror-btn"><button class="sn-tool" id="cfMirror" aria-label="Miroir">${MIRROR_ICON}</button><i class="tool-cap">Miroir</i></span>
+        <div class="cf-coifs">
+          ${COIFFURES.map(x => `<span class="tool-item"><button class="cf-coif" data-coif="${x.id}" aria-label="${x.nom}"><img src="${BASE}${x.id}.webp" alt="" draggable="false"></button><i class="tool-cap">${x.nom}</i></span>`).join('')}
+          <span class="tool-item"><button class="cf-coif cf-libre-btn" id="cfLibre" aria-label="Salon libre">${LIBRE_ICON}</button><i class="tool-cap">Libre</i></span>
+        </div>
+        <div class="cf-pins" aria-label="Barrettes">
+          ${ACCESSOIRES.map(a => `<button class="cf-pin" data-pin="${a.id}" aria-label="${a.nom}">${PIN_ICON[a.id]}</button>`).join('')}
+          <button class="cf-pin-undo" id="cfPinUndo" hidden aria-label="Retirer la barrette">${UNDO_PIN_ICON}</button>
+        </div>
         <div class="cf-teintes">${TEINTES.map((t, i) => `<span class="tool-item"><button class="cf-teinte" data-t="${i}" aria-label="${t.nom}" style="--c:${t.hex}"></button><i class="tool-cap">${t.nom}</i></span>`).join('')}</div>
         <div class="cf-bas"><div class="cf-texte"></div><div class="cf-pas"></div></div>
         <span class="tool-item cf-tray"><button class="cf-noeud" id="cfNoeud" aria-label="L’élastique"><img src="${BASE}noeud0.webp" alt="" draggable="false"></button><i class="tool-cap">Élastique</i></span>
@@ -234,6 +309,7 @@ export const coiffure: GameDef = {
       s.salon.setColor(TEINTES[saved.t].hex)
       // telle qu'on l'avait laissée ; ou les cheveux lâchés
       if (saved.c) { s.salon.start(saved.c, true); s.salon.yaw = VUE[saved.c]; s.phase = 'libre' } else { s.salon.libre(); s.salon.yaw = Math.PI - 0.35 }
+      if (saved.pins?.length) s.salon.setPins(saved.pins)
       $('.cf-texte').textContent = ''
       $('.cf-pas').innerHTML = ''
       showPicks()
@@ -263,8 +339,34 @@ export const coiffure: GameDef = {
         sfx('select', { vol: 0.4 })
         return
       }
+      if (t.closest('#cfMirror')) {
+        // Retourne la tête pour voir le visage (ou revenir aussitôt à l'angle où on coiffait) — zéro coût GPU
+        if (!s.mirror) {
+          s.savedYaw = s.salon.yaw
+          s.mirror = true
+          const showingBack = Math.cos(s.salon.yaw) < 0.25
+          s.salon.lookAt(showingBack ? 0.08 : Math.PI)
+          if (showingBack) s.but = Math.max(s.but, 0.55)
+        } else {
+          s.mirror = false
+          if (s.savedYaw !== null) s.salon.lookAt(s.savedYaw)
+          s.savedYaw = null
+        }
+        sfx('select', { vol: 0.38 })
+        showPicks()
+        return
+      }
+      if (t.closest('#cfPinUndo')) {
+        s.salon.popPin()
+        return
+      }
+      if (t.closest('#cfLibre')) {
+        still.mark()
+        commencerLibre()
+        return
+      }
       if (t.closest('#cfFini')) { finir(s); return }
-      const co = t.closest<HTMLElement>('.cf-coif')
+      const co = t.closest<HTMLElement>('.cf-coif[data-coif]')
       if (co) { still.mark(); commencer(co.dataset.coif as Coiffure); return }
       const te = t.closest<HTMLElement>('.cf-teinte')
       if (te) {
@@ -277,34 +379,60 @@ export const coiffure: GameDef = {
     }
     c.root.addEventListener('click', onClick)
 
-    /* L'élastique : il suit le doigt, du bouton jusqu'aux cheveux */
+    /* L'élastique et les barrettes : glisser jusqu'aux cheveux, OU simple tap sur une barrette pour la poser */
     const tray = c.root.querySelector<HTMLElement>('#cfNoeud')!, vol = c.root.querySelector<HTMLElement>('.cf-vol')!
     let fly = -1
+    let flyPin: Accessoire | null = null
+    let flySrc: HTMLElement | null = null
+    let flyX0 = 0, flyY0 = 0
     const flyTo = (e: PointerEvent) => {
       const r = arena.getBoundingClientRect()
       vol.style.left = `${e.clientX - r.left}px`; vol.style.top = `${e.clientY - r.top}px`
     }
-    const onDown = (e: PointerEvent) => {
-      if (fly >= 0 || !me || me.salon.posed) return
+    const startFly = (e: PointerEvent, src: HTMLElement, pin: Accessoire | null) => {
+      if (fly >= 0 || !me) return
+      if (!pin && me.salon.posed) return
+      if (pin && me.salon.pinCount >= MAX_PINS) return
       fly = e.pointerId
-      try { tray.setPointerCapture(fly) } catch { /* un doigt déjà levé */ }
+      flyPin = pin
+      flySrc = src
+      flyX0 = e.clientX; flyY0 = e.clientY
+      try { src.setPointerCapture(fly) } catch { /* un doigt déjà levé */ }
+      vol.innerHTML = pin ? PIN_ICON[pin] : tray.innerHTML
+      vol.classList.toggle('cf-vol-pin', !!pin)
       vol.hidden = false
-      tray.classList.add('pris')
+      src.classList.add('pris')
       flyTo(e)
       sfx('pluck', { vol: 0.35 })
     }
     const onMove = (e: PointerEvent) => { if (e.pointerId === fly) flyTo(e) }
     const onUp = (e: PointerEvent) => {
       if (e.pointerId !== fly) return
-      fly = -1
+      const pin = flyPin, src = flySrc
+      const moved = Math.hypot(e.clientX - flyX0, e.clientY - flyY0)
+      fly = -1; flyPin = null; flySrc = null
       vol.hidden = true
-      tray.classList.remove('pris')
-      if (e.type === 'pointerup' && me?.salon.drop(e.clientX, e.clientY)) arena.dataset.k = 'pose'
+      vol.classList.remove('cf-vol-pin')
+      src?.classList.remove('pris')
+      if (e.type !== 'pointerup' || !me) return
+      if (pin) {
+        if (moved <= 18) me.salon.autoPlacePin(pin)
+        else me.salon.placePin(pin, e.clientX, e.clientY)
+      } else if (me.salon.drop(e.clientX, e.clientY)) {
+        arena.dataset.k = 'pose'
+      }
     }
-    tray.addEventListener('pointerdown', onDown)
+    tray.addEventListener('pointerdown', e => startFly(e, tray, null))
     tray.addEventListener('pointermove', onMove)
     tray.addEventListener('pointerup', onUp)
     tray.addEventListener('pointercancel', onUp)
+    c.root.querySelectorAll<HTMLElement>('.cf-pin').forEach(btn => {
+      const kind = btn.dataset.pin as Accessoire
+      btn.addEventListener('pointerdown', e => startFly(e, btn, kind))
+      btn.addEventListener('pointermove', onMove)
+      btn.addEventListener('pointerup', onUp)
+      btn.addEventListener('pointercancel', onUp)
+    })
 
     // Crochet pour les bots de test (scripts/play.mjs) — inerte en prod
     if ((window as unknown as { __BOT?: boolean }).__BOT) {
@@ -317,9 +445,12 @@ export const coiffure: GameDef = {
         get etape() { return me?.salon.etape },
         get i() { return me?.salon.stepI },
         get saved() { return me?.saved },
+        get pins() { return me?.salon.pinCount ?? 0 },
+        get mirror() { return !!me?.mirror },
         get geste() { return me?.salon.geste() ?? null },
         get noeud() { const r = tray.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } },
         get dbg() { return me?.salon.dbg },
+        placePin(kind: Accessoire, x: number, y: number) { return !!me?.salon.placePin(kind, x, y) },
         /** Sous la 3D logicielle : peu de fils, une image plus petite. */
         leger() { if (me) { me.fixe = 0.15; me.stage.renderer.setPixelRatio(0.5) } },
         /** L'affiche : une coiffure finie, de trois quarts. */
diff --git a/src/games/courrier-envoi.ts b/src/games/courrier-envoi.ts
index 4ca980c..994f666 100644
--- a/src/games/courrier-envoi.ts
+++ b/src/games/courrier-envoi.ts
@@ -7,9 +7,11 @@ import { cacheter, timbrer, poster, ouvrir, type Enveloppe, type Lettre } from '
 import type { Boites } from '../core/boites3d'
 import type { HandMove } from '../core/hand'
 import { aplatir, gommeHTML } from './courrier-feuille'
-import { heartD, starD } from '../core/pinceaux'
+import { CACHETS, cireSVG } from '../core/cire'
 import type { Contexte, Ecran } from './courrier'
 
+export { cireSVG }
+
 /* LA CÉRÉMONIE du Courrier.
    L'envoi (`envoyer`) : plier la feuille vers le haut, puis vers la droite (le
    pli suit le doigt) ; choisir la couleur de l'enveloppe et y glisser la
@@ -28,18 +30,6 @@ import type { Contexte, Ecran } from './courrier'
 
 const COULEURS = ['#F58FB8', '#FFB84D', '#7CCB8F', '#6FC3EA', '#B197FC', '#F4E3C3']
 const TIMBRES = ['duck', 'chick', 'cat', 'rabbit', 'cow', 'pig', 'sheep', 'horse'].map(a => 'animal:' + a)
-const CACHETS: Record<string, string> = {
-  coeur: `<path d="${heartD(50, 54, 40)}"/>`,
-  etoile: `<path d="${starD(50, 51, 26)}"/>`,
-  fleur: [0, 1, 2, 3, 4].map(k => `<circle cx="${(50 + Math.cos(k * 1.257 - 1.57) * 15).toFixed(1)}" cy="${(50 + Math.sin(k * 1.257 - 1.57) * 15).toFixed(1)}" r="11"/>`).join('') + '<circle cx="50" cy="50" r="7" class="centre"/>',
-  patte: '<ellipse cx="50" cy="60" rx="17" ry="13"/><circle cx="31" cy="43" r="8"/><circle cx="43" cy="32" r="8"/><circle cx="57" cy="32" r="8"/><circle cx="69" cy="43" r="8"/>'
-}
-/** La pastille de cire, son bord irrégulier, son motif en creux. */
-export function cireSVG(seal: string, clip = '') {
-  let d = ''
-  for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283, r = 44 + Math.sin(a * 5 + 1) * 2.2 + Math.sin(a * 9) * 1.6; d += `${k ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}` }
-  return `<svg viewBox="0 0 100 100" style="${clip}"><path d="${d}Z" fill="#B3202E"/><circle cx="50" cy="50" r="35" fill="#9C1724"/><circle cx="50" cy="51.5" r="34" fill="#C22D3A"/><g fill="#8F1420" class="co-motif">${CACHETS[seal] ?? ''}</g><path d="M22 32a34 34 0 0 1 26-17" stroke="#fff" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
-}
 const TAMPON = '<svg viewBox="0 0 120 80" class="co-oblit"><circle cx="38" cy="40" r="30" fill="none" stroke="#33407A" stroke-width="4"/><circle cx="38" cy="40" r="22" fill="none" stroke="#33407A" stroke-width="2"/><path d="M72 24c8-6 14 6 22 0s14 6 22 0M72 40c8-6 14 6 22 0s14 6 22 0M72 56c8-6 14 6 22 0s14 6 22 0" fill="none" stroke="#33407A" stroke-width="4"/></svg>'
 
 /** L'enveloppe (son dos à rabat, sa face à timbre et adresse). `poste` : le tampon est sur le timbre. */
diff --git a/src/games/courrier-feuille.ts b/src/games/courrier-feuille.ts
index 21356ca..e327516 100644
--- a/src/games/courrier-feuille.ts
+++ b/src/games/courrier-feuille.ts
@@ -9,7 +9,8 @@ import { useFerme } from '../core/store'
 import { isSoundOn } from '../core/audio'
 import { isPaused } from '../core/session'
 import { BRUSHES, BRUSH_ICON, BRUSH_NAME, ERASER_ICON, PALETTE, SIZES, heartD, starD, svgI, dab, segment, endStroke, newStroke, type Brush, type Stroke, type Trait } from '../core/pinceaux'
-import { FW, FH, MAX_OBJETS, MAX_VOIX, borner, pincer, vierge, type Gomme, type Lettre, type Objet, type Texte, type Vocal, type XY } from '../core/courrier'
+import { FW, FH, MAX_OBJETS, MAX_PHOTOS, MAX_VOIX, borner, pincer, vierge, type Gomme, type Lettre, type Objet, type Photo, type Texte, type Vocal, type XY } from '../core/courrier'
+import { creationsDe, type CreationPhoto } from '../core/creations'
 import { Saisie, sansEmojis, vide, vus } from '../core/saisie'
 import { enregistrer, jouer, taire, barresHTML, MAX_S, type Prise, type Son } from '../core/vocal'
 import type { HandMove } from '../core/hand'
@@ -71,10 +72,22 @@ export function poser(el: HTMLElement, o: Objet) {
   el.style.top = o.y / FH * 100 + '%'
   el.style.transform = `translate(-50%,-50%) rotate(${o.r}rad) scale(${o.s})`
 }
+/** URL temporaires des photos de créations posées sur la feuille (mises en cache par `Blob`). */
+const photoUrls = new WeakMap<Blob, string>()
+const photoUrlOf = (b: Blob): string => {
+  if (!b.size) return ''
+  let u = photoUrls.get(b)
+  if (!u) { u = URL.createObjectURL(b); photoUrls.set(b, u) }
+  return u
+}
+const polaroidHTML = (src: string, legende?: string) =>
+  `<span class="co-polaroid">${src ? `<img src="${src}" alt="" draggable="false">` : '<span class="co-polaroid-vide"></span>'}${legende ? `<i>${esc(legende)}</i>` : ''}</span>`
+
 /** Habille un objet. `curseur` : le texte qu'on écrit ; `couleur` : celle des voix (la fille qui écrit). */
 export function habiller(el: HTMLElement, o: Objet, couleur: string, curseur: number | null = null) {
   el.className = 'co-obj co-obj-' + o.k
   if (o.k === 'gomme') el.innerHTML = gommeHTML(o.src)
+  else if (o.k === 'photo') el.innerHTML = polaroidHTML(photoUrlOf(o.image), o.legende)
   else if (o.k === 'texte') {
     el.style.color = o.couleur
     el.style.fontFamily = pile(o.police)
@@ -390,7 +403,17 @@ export function ecrire(hote: HTMLElement, x: Contexte, l0: Lettre, o: { envoyer(
   window.addEventListener('pointercancel', haut)
 
   /* --- Les plateaux --- */
-  let onglet: 'animal' | 'emoji' | 'forme' | 'photo' = 'animal', theme: Theme = 'ferme'
+  let onglet: 'animal' | 'emoji' | 'forme' | 'photo' | 'crea' = 'animal', theme: Theme = 'ferme'
+  let mesCreas: CreationPhoto[] = []
+  let creasChargees = false
+  void creationsDe(x.qui).then(list => {
+    if (!vivant) { list.forEach(cr => cr.liberer?.()); return }
+    mesCreas = list
+    creasChargees = true
+    if (mode === 'colle' && onglet === 'crea') plateau()
+  })
+  const nPhotos = () => l.objets.filter(ob => ob.k === 'photo').length
+  const CREA_ICON = svgI('<rect x="7" y="7" width="34" height="34" rx="5" fill="#fff" stroke="#E0A8BC" stroke-width="2.5"/><rect x="11" y="11" width="26" height="20" rx="2.5" fill="#DDF0FF"/><path d="M11 28l7-7 5 5 4-4 10 9H11z" fill="#7CCB8F"/><circle cx="30" cy="17" r="3" fill="#FFD43B"/>')
   const pal = (cur: string) => `<div class="co-pal">${PALETTE.map(p => `<button data-c="${p}" class="${p === cur ? 'sel' : ''}" style="background:${p}" aria-label="Couleur"></button>`).join('')}</div>`
   function plateau() {
     tray.className = 'co-tray t-' + mode
@@ -415,13 +438,18 @@ export function ecrire(hote: HTMLElement, x: Contexte, l0: Lettre, o: { envoyer(
         <span class="tool-item"><button class="sn-tool co-mini ${st.eraser ? 'sel' : ''}" data-b="gomme" aria-label="Gomme">${ERASER_ICON}</button><i class="tool-cap">Gomme</i></span></div>
         <div class="co-rang">${pal(st.color)}<div class="co-tailles">${SIZES.map((_, i) => `<button data-s="${i}" class="${st.size === i ? 'sel' : ''}" aria-label="Taille"><b style="width:${10 + i * 9}px;height:${10 + i * 9}px"></b></button>`).join('')}</div></div>`
     } else {
-      const T = { animal: portraits.chick ? `<img src="${portraits.chick}" alt="">` : '', emoji: '<span class="co-g-emo">😀</span>', forme: gommeHTML('forme:coeur:#E8414F'), photo: `<img class="co-g-photo" src="${photoUrl('cat')}" alt="">` }
-      const N = { animal: 'Animaux', emoji: 'Émojis', forme: 'Gommettes', photo: 'Photos' }
-      const items = onglet === 'animal' ? ANIMAUX.map(a => 'animal:' + a) : onglet === 'emoji' ? EMOJIS_COLLE.map(e => 'emoji:' + e)
-        : onglet === 'forme' ? FORMES : IMAGIER.filter(p => p.theme === theme).map(p => 'photo:' + p.id)
+      const T = { animal: portraits.chick ? `<img src="${portraits.chick}" alt="">` : '', emoji: '<span class="co-g-emo">😀</span>', forme: gommeHTML('forme:coeur:#E8414F'), photo: `<img class="co-g-photo" src="${photoUrl('cat')}" alt="">`, crea: CREA_ICON }
+      const N = { animal: 'Animaux', emoji: 'Émojis', forme: 'Gommettes', photo: 'Photos', crea: 'Créations' }
+      const bande = onglet === 'crea'
+        ? (mesCreas.length
+          ? mesCreas.map((cr, idx) => `<button class="co-collant co-collant-crea" data-crea="${idx}" aria-label="${esc(cr.label)}"><img class="co-g-photo" src="${cr.url}" alt="" draggable="false"><i>${esc(cr.label)}</i></button>`).join('')
+          : `<span class="co-crea-vide">${creasChargees ? '✨ Tes créations (Atelier, Ferme, Coiffure…) apparaîtront ici' : '…'}</span>`)
+        : (onglet === 'animal' ? ANIMAUX.map(a => 'animal:' + a) : onglet === 'emoji' ? EMOJIS_COLLE.map(e => 'emoji:' + e)
+          : onglet === 'forme' ? FORMES : IMAGIER.filter(p => p.theme === theme).map(p => 'photo:' + p.id))
+          .map(s => `<button class="co-collant" data-src="${s}" aria-label="Autocollant">${gommeHTML(s)}</button>`).join('')
       tray.innerHTML = `<div class="co-rang">${(Object.keys(T) as (keyof typeof T)[]).map(k => `<span class="tool-item"><button class="sn-tool co-mini ${onglet === k ? 'sel' : ''}" data-tab="${k}" aria-label="${N[k]}">${T[k]}</button><i class="tool-cap">${N[k]}</i></span>`).join('')}
         ${onglet === 'photo' ? `<div class="co-themes">${THEMES.map(([t, n]) => `<button class="${t === theme ? 'sel' : ''}" data-th="${t}">${n}</button>`).join('')}</div>` : ''}</div>
-        <div class="co-bande">${items.map(s => `<button class="co-collant" data-src="${s}" aria-label="Autocollant">${gommeHTML(s)}</button>`).join('')}</div>`
+        <div class="co-bande">${bande}</div>`
     }
   }
   tray.addEventListener('click', e => {
@@ -443,19 +471,38 @@ export function ecrire(hote: HTMLElement, x: Contexte, l0: Lettre, o: { envoyer(
     if (d.th) theme = d.th as Theme
     plateau()
   })
-  // Un autocollant : touché, il se pose au milieu ; tiré vers la feuille, il suit le doigt
+  // Un autocollant (ou une création) : touché, il se pose au milieu ; tiré vers la feuille, il suit le doigt
   tray.addEventListener('pointerdown', e => {
     const b = (e.target as HTMLElement).closest<HTMLElement>('.co-collant')
     if (!b) return
-    const x0 = e.clientX, y0 = e.clientY, src = b.dataset.src!, id = e.pointerId
+    const x0 = e.clientX, y0 = e.clientY, id = e.pointerId
+    const creaIdx = b.dataset.crea !== undefined ? +b.dataset.crea : -1
+    const crea = creaIdx >= 0 ? mesCreas[creaIdx] : null
+    const src = b.dataset.src ?? ''
+    if (!crea && !src) return
     let fantome: HTMLElement | null = null
+    const refuser = () => { sfx('error', { vol: 0.3 }); b.classList.add('non'); c.after(450, () => b.classList.remove('non')) }
     const coller = (p: XY) => {
+      if (crea) {
+        if (nPhotos() >= MAX_PHOTOS) { refuser(); return }
+        void crea.blob().then(image => {
+          if (!vivant || !image || !image.size) return
+          const ob: Photo = borner({ k: 'photo', image, legende: crea.label, x: p.x, y: p.y, s: 1, r: (Math.random() - 0.5) * 0.16 })
+          if (ajouter(ob)) { sfx('pluck', { vol: 0.5 }); o.geste('coller') } else refuser()
+        })
+        return
+      }
       const ob: Gomme = borner({ k: 'gomme', src, x: p.x, y: p.y, s: 1, r: (Math.random() - 0.5) * 0.24 })
-      if (ajouter(ob)) { sfx('pluck', { vol: 0.5 }); o.geste('coller') } else { sfx('error', { vol: 0.3 }); b.classList.add('non'); c.after(450, () => b.classList.remove('non')) }
+      if (ajouter(ob)) { sfx('pluck', { vol: 0.5 }); o.geste('coller') } else refuser()
     }
     const mv = (ev: PointerEvent) => {
       if (ev.pointerId !== id) return
-      if (!fantome && y0 - ev.clientY > 14) { fantome = document.createElement('div'); fantome.className = 'co-fantome'; fantome.innerHTML = gommeHTML(src); document.body.append(fantome) }
+      if (!fantome && y0 - ev.clientY > 14) {
+        fantome = document.createElement('div')
+        fantome.className = 'co-fantome'
+        fantome.innerHTML = crea ? polaroidHTML(crea.url, crea.label) : gommeHTML(src)
+        document.body.append(fantome)
+      }
       if (fantome) { fantome.style.left = ev.clientX + 'px'; fantome.style.top = ev.clientY + 'px' }
     }
     const fin = (ev: PointerEvent) => {
@@ -537,6 +584,8 @@ export function ecrire(hote: HTMLElement, x: Contexte, l0: Lettre, o: { envoyer(
     // ligne pendant la cérémonie, et sa réponse tardive remettrait un brouillon dans la liste
     void suivre((async () => { await finirPrise(); if (!parti) enAttente = true; await garder(true) })())
     effacer.disarm()
+    mesCreas.forEach(cr => cr.liberer?.())
+    mesCreas = []
     kb.detruire()
     taire()
     offSon()
@@ -603,6 +652,27 @@ export async function aplatir(l: Lettre, largeur = 1080): Promise<string> {
       g.shadowColor = 'transparent'
       g.fillStyle = whoOf(l.de).color; g.beginPath(); g.arc(-148, 0, 46, 0, 6.3); g.fill()
       ob.pics.forEach((p, i) => { const hh = p * 74; g.beginPath(); g.roundRect(-84 + i * 250 / ob.pics.length, -hh / 2, 6, hh, 3); g.fill() })
+    } else if (ob.k === 'photo') {
+      g.shadowColor = 'rgba(69,54,42,.28)'; g.shadowBlur = 16 * k; g.shadowOffsetY = 5 * k
+      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-165, -135, 330, 278, 18); g.fill()
+      g.shadowColor = 'transparent'
+      if (ob.image.size) {
+        try {
+          const b = await createImageBitmap(ob.image)
+          g.save()
+          g.beginPath(); g.roundRect(-150, -120, 300, 214, 10); g.clip()
+          const r = Math.max(300 / b.width, 214 / b.height)
+          const dw = b.width * r, dh = b.height * r
+          g.drawImage(b, -dw / 2, -13 - dh / 2, dw, dh)
+          g.restore()
+          b.close()
+        } catch { /* image illisible */ }
+      }
+      if (ob.legende) {
+        g.fillStyle = '#5C4A3B'
+        g.font = '700 24px "Baloo 2",system-ui,sans-serif'
+        g.fillText(ob.legende, 0, 118)
+      }
     } else if (ob.k === 'gomme') {
       const [kind, v, col] = ob.src.split(':')
       if (kind === 'emoji') { g.font = '170px system-ui,sans-serif'; g.fillText(v, 0, 10) }
diff --git a/src/games/differences.ts b/src/games/differences.ts
index 13f3ac1..54941d7 100644
--- a/src/games/differences.ts
+++ b/src/games/differences.ts
@@ -341,9 +341,12 @@ function newRound(me: State) {
   const keep = me.lives.flatMap(l => [...l.a, ...l.b])
   for (const root of [me.A, me.B]) {
     for (const m of bake(T, me.U, root, m => keep.some(k => isIn(m, k)))) me.trash.push(m.geometry)
+    // Les petites instances (piquets, roseaux, pommes) ne projettent pas d'ombre vues de loin
+    root.traverse(o => { if ((o as import('three').InstancedMesh).isInstancedMesh) o.castShadow = false })
   }
   me.phase = 'look'
   me.draw = true
+  me.stage.renderer.shadowMap.needsUpdate = true
   paintPips(me)
 }
 
@@ -478,7 +481,11 @@ function step(me: State, dt: number) {
       o.rotation.z = (o.userData.z0 as number) + k
     }
   }
-  if (me.drag || me.vRot !== 0 || me.lives.some(l => l.shake > 0) || me.phase !== 'look') me.busy = me.t + 0.3
+  const moving = me.drag || me.vRot !== 0 || me.lives.some(l => l.shake > 0) || me.phase !== 'look'
+  if (moving) {
+    me.busy = me.t + 0.3
+    me.stage.renderer.shadowMap.needsUpdate = true
+  }
   // L'outro : les deux fermes se rejoignent, n'en font plus qu'une, et font la fête
   if (me.phase === 'outro' && me.round >= ROUNDS) {
     me.outroT += dt
@@ -552,7 +559,10 @@ export const differences: GameDef = {
         import('three/examples/jsm/utils/BufferGeometryUtils.js')
       ])
       if (dead || !stage.alive) { stage.dispose(); return }
-      if (stage.sun) stage.sun.shadow.mapSize.set(2048, 2048)
+      // 1024×1024 + ombres à la demande + micro-détails masqués : 4× moins de pixels d'ombre sur tablette
+      if (stage.sun) stage.sun.shadow.mapSize.set(1024, 1024)
+      stage.renderer.shadowMap.autoUpdate = false
+      farm.detail(false)
       // Le modèle reste dans la scène (il sera libéré avec elle), mais ne se dessine pas
       farm.root.visible = false
       const kit = critterKit(T)
diff --git a/src/games/dominos.ts b/src/games/dominos.ts
new file mode 100644
index 0000000..29240aa
--- /dev/null
+++ b/src/games/dominos.ts
@@ -0,0 +1,628 @@
+/* @version 2026-12-03 18:36 */
+import type { GameContext, GameDef } from '../core/types'
+import { createStage, fixedStep, loadPhysics, loader, woodTex, type Cannon, type Stage, type T3 } from '../core/three3d'
+import { particles, type Particles } from '../core/scene3d'
+import { sfx, preloadSfx } from '../core/sfx'
+import { tone } from '../core/audio'
+import { confetti } from '../core/fx'
+import { visible, handNow } from '../core/hand'
+import { BADGE } from '../core/badges'
+import {
+  calm, meButton, mine, paintCards, paintMe, snapScene, trashButton, twoTaps, whoCards, type Who
+} from '../core/mine'
+import {
+  BOARD_R, DOMINO_COLORS, DOM_H, DOM_T, DOM_W, MAX_DOMINOS, SPACING,
+  createDominoWorld, packDominos, presetHeart, presetSpiral, presetWave, readDominos,
+  type DominoSpec, type XZ
+} from '../core/dominos'
+
+/* 🁢 LA CASCADE DE DOMINOS (Créer, 3D physique `cannon-es`) — on trace des
+   chemins de dominos colorés au doigt sur le grand plancher de bois, on pose
+   des dominos clochettes dorés ou un grand motif (spirale, cœur, vague), puis
+   on pousse le premier domino : la chute en chaîne joue en vraie physique 3D
+   avec bruitages bois, carillon pentatonique et bouquet final !
+   - Tous les dominos sont rendus en UN SEUL `InstancedMesh` (fluide à 60 FPS
+     sur Galaxy Tab A9+ même avec 140 dominos).
+   - Une création par fille (`core/mine.ts`, `ferme:dominos:<qui>`), photo pour
+     sa carte et pour le Courrier ! Créer : aucune note. */
+
+const box = mine('dominos', { delay: 400 })
+const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98]
+
+interface State {
+  ctx: GameContext
+  root: HTMLElement
+  running: boolean
+  who: Who | null
+  phase: 'who' | 'build' | 'fall'
+  stage: Stage
+  T: T3
+  C: Cannon
+  fx: Particles
+  ray: import('three').Raycaster
+  mesh: import('three').InstancedMesh
+  chimeTops: import('three').InstancedMesh
+  startPin: import('three').Group
+  dummy: import('three').Object3D
+  specs: DominoSpec[]
+  undoStack: DominoSpec[][]
+  /** Palette active : -1 = arc-en-ciel, 0..7 = couleur, ou mode clochette. */
+  color: number
+  rainbow: boolean
+  chime: boolean
+  /** Monde physique actif pendant la chute. */
+  world: import('cannon-es').World | null
+  bodies: import('cannon-es').Body[]
+  fallen: boolean[]
+  fallenCount: number
+  chimeIdx: number
+  lastWoodAt: number
+  settledT: number
+  finishedFall: boolean
+  /** Tracé en cours au doigt : `anchor` avance exactement par pas de `SPACING`. */
+  stroke: { pid: number; anchor: XZ; placedFirst: boolean; startCount: number; moved: boolean } | null
+  camAngle: number
+  camTarget: import('three').Vector3
+}
+
+let me_: State | null = null
+
+const ICON_PLAY = '<svg viewBox="0 0 48 48" width="32" height="32"><path d="M15 10l24 14-24 14z" fill="#fff"/></svg>'
+const ICON_RESET = '<svg viewBox="0 0 48 48" width="32" height="32"><path d="M36 24a12 12 0 1 1-3.5-8.5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/><path d="M36 9v9h-9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
+const ICON_UNDO = '<svg viewBox="0 0 48 48" width="30" height="30"><path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c7 0 12 4.5 12 10s-4.5 9-11 9h-5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/></svg>'
+const ICON_CHIME = '<svg viewBox="0 0 48 48" width="30" height="30"><circle cx="24" cy="24" r="17" fill="#FFD43B" stroke="#D99B16" stroke-width="3"/><path d="M21 30V16l10-3v14" fill="none" stroke="#7A4F00" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="30" r="3.6" fill="#7A4F00"/><circle cx="28" cy="27" r="3.6" fill="#7A4F00"/></svg>'
+const ICON_RAINBOW = '<svg viewBox="0 0 48 48" width="30" height="30"><path d="M7 34a17 17 0 0 1 34 0" fill="none" stroke="#FF6B81" stroke-width="5"/><path d="M12 34a12 12 0 0 1 24 0" fill="none" stroke="#FFD43B" stroke-width="5"/><path d="M17 34a7 7 0 0 1 14 0" fill="none" stroke="#4FB8E7" stroke-width="5"/></svg>'
+
+function syncStanding(me: State) {
+  const { T, mesh, chimeTops, startPin, dummy, specs } = me
+  const col = new T.Color()
+  mesh.count = specs.length
+  let chimes = 0
+  for (let i = 0; i < specs.length; i++) {
+    const d = specs[i]
+    dummy.position.set(d.x, DOM_H / 2, d.z)
+    // Axe local X = épaisseur (sens de chute `d.ang`), Z = largeur
+    dummy.rotation.set(0, -d.ang, 0)
+    dummy.scale.set(1, 1, 1)
+    dummy.updateMatrix()
+    mesh.setMatrixAt(i, dummy.matrix)
+    col.set(d.chime ? '#F5BE32' : DOMINO_COLORS[d.color] ?? '#FF6B81')
+    mesh.setColorAt(i, col)
+    if (d.chime) {
+      dummy.position.set(d.x, DOM_H + 0.14, d.z)
+      dummy.rotation.set(0, -d.ang, 0)
+      dummy.scale.set(1, 1, 1)
+      dummy.updateMatrix()
+      chimeTops.setMatrixAt(chimes++, dummy.matrix)
+    }
+  }
+  chimeTops.count = chimes
+  chimeTops.instanceMatrix.needsUpdate = true
+  mesh.instanceMatrix.needsUpdate = true
+  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
+  startPin.visible = me.phase === 'build' && specs.length >= 2
+  if (specs.length) {
+    startPin.position.set(specs[0].x, DOM_H + 0.36, specs[0].z)
+    startPin.rotation.y = -specs[0].ang
+  }
+}
+
+function updateButtons(me: State) {
+  const play = me.root.querySelector<HTMLButtonElement>('#dmPlay')
+  const reset = me.root.querySelector<HTMLButtonElement>('#dmReset')
+  const undo = me.root.querySelector<HTMLButtonElement>('#dmUndo')
+  const count = me.root.querySelector<HTMLElement>('#dmCount')
+  if (play) {
+    play.disabled = me.specs.length < 2 || me.phase === 'fall'
+    if (play.parentElement) play.parentElement.hidden = me.phase === 'fall'
+  }
+  if (reset && reset.parentElement) reset.parentElement.hidden = me.phase !== 'fall'
+  if (undo) undo.disabled = me.undoStack.length === 0 || me.phase === 'fall'
+  if (count) count.textContent = `${me.specs.length}/${MAX_DOMINOS}`
+  me.root.querySelectorAll<HTMLElement>('.dm-col').forEach(b => {
+    const idx = Number(b.dataset.c)
+    b.classList.toggle('sel', !me.rainbow && !me.chime && me.color === idx)
+  })
+  me.root.querySelector<HTMLElement>('#dmRainbow')?.classList.toggle('sel', me.rainbow && !me.chime)
+  me.root.querySelector<HTMLElement>('#dmChime')?.classList.toggle('sel', me.chime)
+}
+
+function saveNow(me: State) {
+  if (!me.who) return
+  box.save(me.who, () => packDominos(me.specs))
+}
+
+function pushUndo(me: State, snap: DominoSpec[]) {
+  me.undoStack.push(snap)
+  if (me.undoStack.length > 15) me.undoStack.shift()
+}
+
+function startFall(me: State) {
+  if (me.specs.length < 2 || me.phase === 'fall') return
+  const { world, bodies } = createDominoWorld(me.C, me.specs)
+
+  me.world = world
+  me.bodies = bodies
+  me.fallen = new Array<boolean>(me.specs.length).fill(false)
+  me.fallenCount = 0
+  me.chimeIdx = 0
+  me.settledT = 0
+  me.finishedFall = false
+  me.phase = 'fall'
+  me.startPin.visible = false
+  sfx('drop', { vol: 0.6, rate: 0.95 })
+  updateButtons(me)
+}
+
+function resetStanding(me: State) {
+  me.world = null
+  me.bodies = []
+  me.fallen = []
+  me.fallenCount = 0
+  me.phase = 'build'
+  me.camTarget.set(0, 0, 0)
+  syncStanding(me)
+  updateButtons(me)
+  sfx('whoosh', { vol: 0.35, rate: 1.25 })
+}
+
+function loadPreset(me: State, kind: 'spiral' | 'heart' | 'wave') {
+  if (me.phase === 'fall') resetStanding(me)
+  pushUndo(me, me.specs.slice())
+  me.specs = kind === 'spiral' ? presetSpiral() : kind === 'heart' ? presetHeart() : presetWave()
+  syncStanding(me)
+  updateButtons(me)
+  saveNow(me)
+  sfx('pluck', { vol: 0.6, rate: 1.1 })
+}
+
+export const dominos: GameDef = {
+  id: 'dominos', name: 'Cascade de Dominos', icon: '🁢', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
+  subtitle: 'Trace un chemin de dominos et lance la cascade !',
+  hand: root => {
+    const me = me_
+    if (!me) return null
+    if (me.phase === 'who') {
+      const cards = [...root.querySelectorAll<HTMLElement>('.dm-card')]
+      return cards.length ? { choose: cards } : null
+    }
+    if (me.phase === 'build' && me.specs.length < 4) {
+      return { trace: [{ fx: 0.28, fy: 0.52 }, { fx: 0.45, fy: 0.44 }, { fx: 0.62, fy: 0.56 }, { fx: 0.72, fy: 0.48 }] }
+    }
+    if (me.phase === 'build') {
+      const play = visible(root, '#dmPlay')[0]
+      return play ? { tap: play } : null
+    }
+    return null
+  },
+  mount(c) {
+    c.root.innerHTML = `
+      <div class="arena g3-arena dm-arena" data-who="">
+        <div class="dm-scene"></div>
+        <div class="dm-hud" hidden>
+          <div class="dm-top">
+            ${meButton('dmMe', 'dm-me', 'Changer')}
+            <div class="dm-presets">
+              <button class="dm-pre" data-pre="spiral" aria-label="Spirale">🌀 Spirale</button>
+              <button class="dm-pre" data-pre="heart" aria-label="Cœur">❤️ Cœur</button>
+              <button class="dm-pre" data-pre="wave" aria-label="Vague">〰️ Vague</button>
+            </div>
+            <span class="dm-count" id="dmCount">0/${MAX_DOMINOS}</span>
+          </div>
+          <div class="dm-right">
+            <span class="tool-item"><button class="sn-tool dm-go" id="dmPlay" aria-label="Pousser">${ICON_PLAY}</button><i class="tool-cap">Pousser</i></span>
+            <span class="tool-item" hidden><button class="sn-tool dm-reset" id="dmReset" aria-label="Relever">${ICON_RESET}</button><i class="tool-cap">Relever</i></span>
+            <span class="tool-item"><button class="sn-tool" id="dmUndo" aria-label="Annuler">${ICON_UNDO}</button><i class="tool-cap">Annuler</i></span>
+            ${trashButton('dmTrash', 'dm-trash', 'Tout effacer')}
+          </div>
+          <div class="dm-palette">
+            <button class="dm-tool" id="dmRainbow" aria-label="Arc-en-ciel">${ICON_RAINBOW}</button>
+            <button class="dm-tool" id="dmChime" aria-label="Clochette">${ICON_CHIME}</button>
+            ${DOMINO_COLORS.map((col, i) => `<button class="dm-col" data-c="${i}" style="background:${col}" aria-label="Couleur"></button>`).join('')}
+          </div>
+        </div>
+        ${whoCards('dm')}
+      </div>`
+
+    preloadSfx(['drop', 'pluck', 'select', 'switch', 'whoosh', 'confirm'])
+    const arenaEl = c.root.querySelector<HTMLElement>('.dm-arena')!
+    const sceneEl = c.root.querySelector<HTMLElement>('.dm-scene')!
+    const hudEl = c.root.querySelector<HTMLElement>('.dm-hud')!
+    const hideLoader = loader(sceneEl, 'dominos')
+    paintCards(c.root, box, BADGE.dominos)
+    const gate = calm(450)
+    let dead = false
+    const cleanups: (() => void)[] = []
+
+    const savePhoto = (me: State) => {
+      if (!me.who || !me.specs.length) return
+      const url = snapScene(me.stage, 420, true)
+      if (url) box.setPhoto(me.who, url)
+    }
+
+    ;(async () => {
+      const [[T, C], RB] = await Promise.all([
+        loadPhysics(),
+        import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
+      ])
+      if (dead) return
+      const stage = await createStage(sceneEl, {
+        sky: '#F4EAE0', fov: 38, cam: [0, 12.2, 11.4], target: [0, 0, 0],
+        hemi: ['#FFF9EE', '#9E7D58', 1.05],
+        sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 },
+        fill: 0.45, exposure: 1.04
+      })
+      if (dead || !stage.alive) { stage.dispose(); return }
+
+      // Sol doux de la salle de jeu + grand plateau circulaire en bois verni et rebord mouluré
+      const rug = new T.Mesh(
+        new T.PlaneGeometry(54, 54),
+        new T.MeshStandardMaterial({ color: 0xE6EFEA, roughness: 0.94 })
+      )
+      rug.rotation.x = -Math.PI / 2
+      rug.position.y = -0.32
+      rug.receiveShadow = true
+      stage.scene.add(rug)
+
+      const tableTop = new T.Mesh(
+        new T.CylinderGeometry(BOARD_R + 1.15, BOARD_R + 1.25, 0.34, 64),
+        new T.MeshStandardMaterial({ map: woodTex(T, '#D8AE76', 3), roughness: 0.64 })
+      )
+      tableTop.position.y = -0.17
+      tableTop.receiveShadow = true
+      stage.scene.add(tableTop)
+
+      const rim = new T.Mesh(
+        new T.TorusGeometry(BOARD_R + 0.42, 0.14, 12, 64),
+        new T.MeshStandardMaterial({ color: 0xFFF3D9, roughness: 0.5 })
+      )
+      rim.rotation.x = Math.PI / 2
+      rim.position.y = 0.06
+      rim.receiveShadow = true
+      rim.castShadow = true
+      stage.scene.add(rim)
+
+      // Texture de vrai domino en bois laqué (liseré subtil + trait central + deux points clairs)
+      const domTex = (() => {
+        const cv = document.createElement('canvas')
+        cv.width = 128; cv.height = 256
+        const g = cv.getContext('2d')!
+        g.fillStyle = '#FFFFFF'
+        g.fillRect(0, 0, 128, 256)
+        g.strokeStyle = 'rgba(69,54,42,0.14)'
+        g.lineWidth = 6
+        g.strokeRect(8, 8, 112, 240)
+        g.fillStyle = 'rgba(69,54,42,0.22)'
+        g.fillRect(18, 125, 92, 6)
+        for (const [x, y] of [[64, 62], [64, 194]]) {
+          g.beginPath()
+          g.arc(x, y, 16, 0, Math.PI * 2)
+          g.fillStyle = 'rgba(255,255,255,0.62)'
+          g.fill()
+          g.lineWidth = 3
+          g.strokeStyle = 'rgba(69,54,42,0.18)'
+          g.stroke()
+        }
+        const t = new T.CanvasTexture(cv)
+        t.colorSpace = T.SRGBColorSpace
+        return stage.keep(t)
+      })()
+
+      // UN SEUL InstancedMesh aux bords arrondis pour tous les dominos (pré-initialisé avant le 1er rendu !)
+      const geo = new RB.RoundedBoxGeometry(DOM_T, DOM_H, DOM_W, 2, 0.026)
+      const mat = new T.MeshStandardMaterial({ color: 0xFFFFFF, map: domTex, roughness: 0.34, metalness: 0.05 })
+      const mesh = new T.InstancedMesh(geo, mat, MAX_DOMINOS)
+      mesh.castShadow = true
+      mesh.receiveShadow = true
+      mesh.frustumCulled = false
+      const zeroM = new T.Matrix4().makeScale(0, 0, 0)
+      const white = new T.Color(0xFFFFFF)
+      for (let i = 0; i < MAX_DOMINOS; i++) {
+        mesh.setMatrixAt(i, zeroM)
+        mesh.setColorAt(i, white)
+      }
+      mesh.instanceMatrix.needsUpdate = true
+      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
+      mesh.count = 0
+      stage.scene.add(mesh)
+      stage.keep({ dispose: () => mesh.dispose() })
+
+      // Petits grelots dorés au sommet des dominos clochettes (1 seul InstancedMesh)
+      const bellGeo = new T.SphereGeometry(0.11, 12, 10)
+      const bellMat = new T.MeshStandardMaterial({ color: 0xFFD95A, metalness: 0.72, roughness: 0.22 })
+      const chimeTops = new T.InstancedMesh(bellGeo, bellMat, MAX_DOMINOS)
+      chimeTops.castShadow = true
+      chimeTops.frustumCulled = false
+      chimeTops.count = 0
+      stage.scene.add(chimeTops)
+      stage.keep({ dispose: () => chimeTops.dispose() })
+
+      // Flèche verte animée au-dessus du 1er domino pour indiquer où pousser
+      const startPin = new T.Group()
+      const pinMat = new T.MeshStandardMaterial({ color: 0x45C96B, emissive: 0x1E7B3A, emissiveIntensity: 0.25, roughness: 0.35 })
+      const pinHead = new T.Mesh(new T.ConeGeometry(0.16, 0.3, 12), pinMat)
+      pinHead.rotation.x = Math.PI
+      pinHead.position.y = 0.08
+      const pinCap = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), pinMat)
+      pinCap.position.y = 0.3
+      startPin.add(pinHead, pinCap)
+      startPin.visible = false
+      stage.scene.add(startPin)
+
+      const me: State = {
+        ctx: c, root: c.root, running: true, who: null, phase: 'who',
+        stage, T, C, fx: particles(stage, 420), ray: new T.Raycaster(),
+        mesh, chimeTops, startPin, dummy: new T.Object3D(), specs: [], undoStack: [],
+        color: 0, rainbow: true, chime: false,
+        world: null, bodies: [], fallen: [], fallenCount: 0, chimeIdx: 0, lastWoodAt: 0,
+        settledT: 0, finishedFall: false, stroke: null,
+        camAngle: 0, camTarget: new T.Vector3(0, 0, 0)
+      }
+      me_ = me
+
+      const openGirl = (w: Who) => {
+        if (gate.quiet()) return
+        gate.mark()
+        me.who = w
+        box.setLast(w)
+        paintMe(c.root, 'dmMe', w)
+        const saved = readDominos(box.read(w))
+        me.specs = saved.length ? saved : presetWave()
+        me.undoStack = []
+        me.phase = 'build'
+        arenaEl.dataset.who = w
+        hudEl.hidden = false
+        syncStanding(me)
+        updateButtons(me)
+        sfx('select', { vol: 0.5 })
+        handNow()
+      }
+      c.root.querySelectorAll<HTMLElement>('.dm-card').forEach(b => {
+        b.onclick = () => openGirl(b.dataset.who as Who)
+      })
+      c.root.querySelector<HTMLElement>('#dmMe')!.onclick = () => {
+        if (me.phase === 'fall') resetStanding(me)
+        savePhoto(me)
+        box.flush()
+        paintCards(c.root, box, BADGE.dominos)
+        me.who = null
+        me.phase = 'who'
+        hudEl.hidden = true
+        arenaEl.dataset.who = ''
+        gate.mark()
+        sfx('switch', { vol: 0.45 })
+      }
+      c.root.querySelector<HTMLElement>('#dmPlay')!.onclick = () => startFall(me)
+      c.root.querySelector<HTMLElement>('#dmReset')!.onclick = () => resetStanding(me)
+      c.root.querySelector<HTMLElement>('#dmUndo')!.onclick = () => {
+        if (me.phase === 'fall' || !me.undoStack.length) return
+        me.specs = me.undoStack.pop()!
+        syncStanding(me)
+        updateButtons(me)
+        saveNow(me)
+        sfx('switch', { vol: 0.45 })
+      }
+      const trash = twoTaps(c.root.querySelector<HTMLElement>('#dmTrash')!, c, () => {
+        if (me.phase === 'fall') resetStanding(me)
+        if (me.specs.length) pushUndo(me, me.specs.slice())
+        me.specs = []
+        syncStanding(me)
+        updateButtons(me)
+        saveNow(me)
+        sfx('whoosh', { vol: 0.5, rate: 0.8 })
+      })
+      c.root.querySelector<HTMLElement>('#dmTrash')!.onclick = () => trash.tap()
+      c.root.querySelectorAll<HTMLElement>('.dm-pre').forEach(b => {
+        b.onclick = () => loadPreset(me, b.dataset.pre as 'spiral' | 'heart' | 'wave')
+      })
+      c.root.querySelector<HTMLElement>('#dmRainbow')!.onclick = () => { me.rainbow = true; me.chime = false; updateButtons(me); sfx('click', { vol: 0.4 }) }
+      c.root.querySelector<HTMLElement>('#dmChime')!.onclick = () => { me.chime = !me.chime; updateButtons(me); sfx('click', { vol: 0.4 }) }
+      c.root.querySelectorAll<HTMLElement>('.dm-col').forEach(b => {
+        b.onclick = () => { me.color = +b.dataset.c!; me.rainbow = false; me.chime = false; updateButtons(me); sfx('click', { vol: 0.4 }) }
+      })
+
+      // Projection doigt → plan du sol (y = 0)
+      const hitFloor = (e: PointerEvent): XZ | null => {
+        const r = stage.renderer.domElement.getBoundingClientRect()
+        const ndc = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
+        me.ray.setFromCamera(ndc, stage.camera)
+        const out = new T.Vector3()
+        return me.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), out) ? { x: out.x, z: out.z } : null
+      }
+
+      const placeOne = (x: number, z: number, ang: number): boolean => {
+        if (me.specs.length >= MAX_DOMINOS || Math.hypot(x, z) > BOARD_R) return false
+        if (me.specs.some(d => Math.hypot(d.x - x, d.z - z) < SPACING * 0.65)) return false
+        const prev = me.specs[me.specs.length - 1]
+        if (prev && Math.hypot(x - prev.x, z - prev.z) < SPACING * 1.45) {
+          prev.ang = +Math.atan2(z - prev.z, x - prev.x).toFixed(3)
+        }
+        const color = me.rainbow ? me.specs.length % (DOMINO_COLORS.length - 1) : me.color
+        me.specs.push({ x: +x.toFixed(3), z: +z.toFixed(3), ang: +ang.toFixed(3), color, ...(me.chime ? { chime: true } : {}) })
+        return true
+      }
+
+      const canvas = stage.renderer.domElement
+      const onDown = (e: PointerEvent) => {
+        if (me.phase !== 'build' || me.stroke) return
+        trash.disarm()
+        const p = hitFloor(e)
+        if (!p || Math.hypot(p.x, p.z) > BOARD_R) return
+        // Taper pile sur le premier domino lance la cascade directement !
+        if (me.specs.length >= 2 && Math.hypot(me.specs[0].x - p.x, me.specs[0].z - p.z) < 0.72) {
+          startFall(me)
+          return
+        }
+        me.stroke = { pid: e.pointerId, anchor: p, placedFirst: false, startCount: me.specs.length, moved: false }
+        pushUndo(me, me.specs.slice())
+      }
+      const onMove = (e: PointerEvent) => {
+        const s = me.stroke
+        if (!s || s.pid !== e.pointerId || me.phase !== 'build') return
+        const p = hitFloor(e)
+        if (!p) return
+        let added = 0
+        for (let guard = 0; guard < 24 && me.specs.length < MAX_DOMINOS; guard++) {
+          const dx = p.x - s.anchor.x, dz = p.z - s.anchor.z
+          const dist = Math.hypot(dx, dz)
+          if (dist < SPACING) break
+          s.moved = true
+          const ux = dx / dist, uz = dz / dist
+          const ang = Math.atan2(uz, ux)
+          if (!s.placedFirst) {
+            if (placeOne(s.anchor.x, s.anchor.z, ang)) added++
+            s.placedFirst = true
+          }
+          const nx = s.anchor.x + ux * SPACING
+          const nz = s.anchor.z + uz * SPACING
+          if (placeOne(nx, nz, ang)) added++
+          s.anchor = { x: nx, z: nz }
+        }
+        if (added > 0) {
+          syncStanding(me)
+          updateButtons(me)
+          sfx('drop', { vol: 0.32, rate: 1.1 + Math.min(0.45, me.specs.length * 0.005) })
+        }
+      }
+      const onUp = (e: PointerEvent) => {
+        const s = me.stroke
+        if (!s || s.pid !== e.pointerId) return
+        me.stroke = null
+        // Simple tap sur un endroit libre : pose 1 domino orienté vers le précédent
+        if (!s.moved && me.specs.length < MAX_DOMINOS) {
+          const p = s.anchor
+          const prev = me.specs[me.specs.length - 1]
+          const ang = prev ? Math.atan2(p.z - prev.z, p.x - prev.x) : 0
+          if (placeOne(p.x, p.z, ang)) {
+            syncStanding(me)
+            sfx('drop', { vol: 0.35, rate: 1.15 })
+          }
+        }
+        if (me.specs.length === s.startCount) me.undoStack.pop()
+        else saveNow(me)
+        updateButtons(me)
+      }
+      canvas.addEventListener('pointerdown', onDown)
+      window.addEventListener('pointermove', onMove)
+      window.addEventListener('pointerup', onUp)
+      window.addEventListener('pointercancel', onUp)
+      cleanups.push(() => {
+        canvas.removeEventListener('pointerdown', onDown)
+        window.removeEventListener('pointermove', onMove)
+        window.removeEventListener('pointerup', onUp)
+        window.removeEventListener('pointercancel', onUp)
+      })
+
+      const stepPhys = fixedStep(1 / 120, 6)
+      const upVec = new T.Vector3(0, 1, 0)
+      const topOff = new T.Vector3()
+      const qTmp = new T.Quaternion()
+      const focus = new T.Vector3()
+      const camGoal = new T.Vector3()
+
+      stage.start((dt, now) => {
+        if (!me.running) return
+        if (me.phase === 'fall' && me.world) {
+          stepPhys(dt, () => { me.world?.step(1 / 120) })
+          let active = 0
+          let fxX = 0, fxZ = 0, fxN = 0
+          let chimes = 0
+          for (let i = 0; i < me.bodies.length; i++) {
+            const b = me.bodies[i]
+            me.dummy.position.set(b.position.x, b.position.y, b.position.z)
+            me.dummy.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
+            me.dummy.scale.set(1, 1, 1)
+            me.dummy.updateMatrix()
+            me.mesh.setMatrixAt(i, me.dummy.matrix)
+            qTmp.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
+            if (me.specs[i].chime) {
+              topOff.set(0, DOM_H / 2 + 0.14, 0).applyQuaternion(qTmp)
+              me.dummy.position.set(b.position.x + topOff.x, b.position.y + topOff.y, b.position.z + topOff.z)
+              me.dummy.updateMatrix()
+              me.chimeTops.setMatrixAt(chimes++, me.dummy.matrix)
+            }
+
+            const spd = b.velocity.length() + b.angularVelocity.length()
+            if (spd > 0.35) active++
+            if (!me.fallen[i]) {
+              topOff.copy(upVec).applyQuaternion(qTmp)
+              if (topOff.y < 0.72) {
+                me.fallen[i] = true
+                me.fallenCount++
+                fxX += b.position.x; fxZ += b.position.z; fxN++
+                const sp = me.specs[i]
+                if (sp.chime) {
+                  const note = PENTATONIC[me.chimeIdx++ % PENTATONIC.length]
+                  tone(note, 0.35, 'triangle', 0.11)
+                  tone(note * 2, 0.18, 'sine', 0.04)
+                  me.fx.burst({ x: b.position.x, y: 0.7, z: b.position.z }, { count: 16, color: [0xFFD43B, 0xFFFFFF, 0xFF9E7A], speed: 3.4, spread: 1, life: 0.8, size: 0.11, gravity: 4 })
+                } else if (now - me.lastWoodAt > 42) {
+                  me.lastWoodAt = now
+                  sfx('drop', { vol: 0.34, rate: 0.95 + Math.min(0.45, me.fallenCount * 0.008) })
+                  me.fx.burst({ x: b.position.x, y: 0.4, z: b.position.z }, { count: 4, color: [0xFFFFFF, 0xFFE6A7], speed: 1.8, spread: 0.8, life: 0.45, size: 0.07, gravity: 5 })
+                }
+              }
+            }
+          }
+          me.mesh.instanceMatrix.needsUpdate = true
+          if (chimes > 0) me.chimeTops.instanceMatrix.needsUpdate = true
+          if (fxN > 0) {
+            focus.set(fxX / fxN, 0, fxZ / fxN)
+            me.camTarget.lerp(focus, Math.min(1, dt * 2.5))
+          }
+          if (active === 0) me.settledT += dt
+          else me.settledT = 0
+          if (!me.finishedFall && me.fallenCount >= 2 && (me.fallenCount === me.bodies.length || me.settledT > 1.1)) {
+            me.finishedFall = true
+            sfx('confirm', { vol: 0.65 })
+            confetti()
+            me.fx.burst({ x: me.camTarget.x, y: 1.4, z: me.camTarget.z }, { count: 60, color: [0xFF6B81, 0xFFD43B, 0x5EC97B, 0x4FB8E7, 0xB197FC], speed: 5.5, spread: 1, life: 1.3, size: 0.12, gravity: 5 })
+          }
+        }
+        // Animation douce de la flèche de départ au-dessus du 1er domino
+        if (me.startPin.visible && me.specs.length) {
+          me.startPin.position.y = DOM_H + 0.36 + Math.sin(now * 0.005) * 0.12
+        }
+        // Caméra ample et stable : tout le circuit reste visible (léger suivi doux pendant la chute, 0 allocation)
+        const follow = me.phase === 'fall' ? 0.24 : 0
+        camGoal.set(me.camTarget.x * follow, me.phase === 'fall' ? 11.2 : 12.2, me.camTarget.z * follow + (me.phase === 'fall' ? 12.2 : 11.4))
+        stage.camera.position.lerp(camGoal, Math.min(1, dt * 3))
+        stage.camera.lookAt(me.camTarget.x * follow * 0.8, 0.15, me.camTarget.z * follow * 0.8)
+        me.fx.update(dt)
+      })
+
+      hideLoader()
+
+      if ((window as unknown as { __BOT?: boolean }).__BOT) {
+        ;(window as unknown as { __dm: unknown }).__dm = {
+          get phase() { return me.phase },
+          get count() { return me.specs.length },
+          get fallen() { return me.fallenCount },
+          get finished() { return me.finishedFall },
+          open: (w: Who) => openGirl(w),
+          preset: (k: 'spiral' | 'heart' | 'wave') => loadPreset(me, k),
+          push: () => startFall(me),
+          reset: () => resetStanding(me)
+        }
+        cleanups.push(() => { delete (window as { __dm?: unknown }).__dm })
+      }
+    })().catch(err => {
+      hideLoader()
+      console.error(err)
+      if (!dead) throw err
+    })
+
+    return () => {
+      if (dead) return
+      dead = true
+      if (me_) {
+        me_.running = false
+        if (me_.phase === 'build') savePhoto(me_)
+        box.flush()
+        try { me_.stage.dispose() } catch { /* déjà démonté */ }
+        me_ = null
+      }
+      cleanups.forEach(f => f())
+    }
+  }
+}
diff --git a/src/games/echecs.ts b/src/games/echecs.ts
index 0477a93..63ef291 100644
--- a/src/games/echecs.ts
+++ b/src/games/echecs.ts
@@ -5,8 +5,9 @@ import { particles, toScreen, type Particles } from '../core/scene3d'
 import { comeBack, recall, type Item, type Recall } from '../core/facts'
 import { chessSet, HEIGHT, squareAt, squareXZ, type ChessSet } from '../core/chess3d'
 import {
-  NAME, allLegal, attackers, build, clone, inCheck, isHome, isLegal, kingSq, lessonRank, pawnStuck, plan, play,
-  pseudo, rankOf, reply, starsFor, type Exo, type Kind, type Move, type Piece, type Pos, type Round
+  NAME, allLegal, attackers, build, clone, hanging, inCheck, isHome, isInsufficient, isLegal, isMate, isStale, kingSq,
+  legal, lessonRank, other, pawnStuck, plan, play, pseudo, rankOf, reply, startPos, starsFor,
+  type Exo, type Kind, type Move, type Piece, type Pos, type Round, type Side
 } from '../core/chess'
 
 /* ♟️ LES ÉCHECS (21/11, Apprendre) — pas une partie : huit petits exercices
@@ -88,6 +89,16 @@ interface State {
   clock: number
   cam: { pos: import('three').Vector3; tg: import('three').Vector3 } | null
   goal: { pos: import('three').Vector3; tg: import('three').Vector3 } | null
+  /** Mode vraie partie à deux sur la tablette (`ctx.duo`). */
+  match: boolean
+  /** Caméra retournée côté noirs (bouton « Tourner » en mode partie à deux). */
+  flipped: boolean
+  /** Historique des positions pour le bouton « Annuler » en partie à deux. */
+  history: Snap[]
+  /** Camp vainqueur (ou 'draw') en fin de partie à deux. */
+  winner: Side | 'draw' | null
+  /** Anneaux doux sur les pièces en prise (aide fleur en partie à deux). */
+  warnRings: Mesh[]
 }
 
 let me_: State | null = null
@@ -109,9 +120,11 @@ const miss = (me: State) => { me.rmiss++; me.misses++ }
 /* ---------- Le cadrage ---------- */
 function frame(me: State, snap = false) {
   const st = me.stage!, T = me.T!, cam = st.camera
-  const wide = me.rd.goal === 'place'
+  const wide = !me.match && me.rd.goal === 'place'
+  const tilt = me.match ? 0.52 : TILT
+  const side = me.match && me.flipped ? -1 : 1
   const box = { x0: -4.7, x1: wide ? SIDE_X + 1.9 : 4.7, z0: -4.7, z1: 4.7 }
-  const dir = new T.Vector3(0, Math.cos(TILT), Math.sin(TILT))
+  const dir = new T.Vector3(0, Math.cos(tilt), Math.sin(tilt) * side)
   const tg = new T.Vector3((box.x0 + box.x1) / 2, 0, 0)
   let dist = 30
   const corners = [box.x0, box.x1].flatMap(x => [box.z0, box.z1].flatMap(z => [0, 1.5].map(y => new T.Vector3(x, y, z))))
@@ -131,8 +144,8 @@ function frame(me: State, snap = false) {
     const s = Math.max((x1 - x0) / want.w, (y1 - y0) / want.h)
     dist *= 0.35 + 0.65 * s
     const half = Math.tan(cam.fov * Math.PI / 360) * dist
-    tg.x += ((x0 + x1) / 2 - want.cx) * half * cam.aspect * 0.8
-    tg.z -= ((y0 + y1) / 2 - want.cy) * half / Math.cos(TILT) * 0.8
+    tg.x += ((x0 + x1) / 2 - want.cx) * half * cam.aspect * 0.8 * side
+    tg.z -= ((y0 + y1) / 2 - want.cy) * half / Math.cos(tilt) * 0.8 * side
   }
   me.goal = { pos: tg.clone().addScaledVector(dir, dist), tg }
   if (snap || !me.cam) me.cam = { pos: me.goal.pos.clone(), tg: me.goal.tg.clone() }
@@ -149,6 +162,20 @@ function aimCam(me: State) {
 }
 
 function paintDots(me: State) {
+  if (me.match) {
+    const turn = me.pos.turn
+    const hud = me.root.querySelector<HTMLElement>('.ec-matchbar')
+    if (hud) {
+      const badge = hud.querySelector<HTMLElement>('.ec-turn')
+      if (badge) {
+        badge.className = 'ec-turn ' + (turn === 'w' ? 'w' : 'b')
+        badge.textContent = turn === 'w' ? 'Blancs' : 'Noirs'
+      }
+      const undo = hud.querySelector<HTMLButtonElement>('#ecUndo')
+      if (undo) undo.disabled = me.history.length === 0 || me.phase !== 'play'
+    }
+    return
+  }
   $(me, '.ec-dots').innerHTML = me.queue.map((_, i) =>
     `<i class="sn-dot${i < me.round ? ' on' : ''}${i === me.round ? ' cur' : ''}"></i>`).join('')
 }
@@ -236,6 +263,7 @@ function marks(me: State) {
   const rd = me.rd, pos = me.pos
   me.dots.forEach(d => { d.visible = false })
   me.rings.forEach(r => { r.visible = false; r.userData.hot = false })
+  me.warnRings.forEach(r => { r.visible = false })
   let nd = 0, nr = 0
   const ring = (s: number, hot: boolean) => {
     let r = me.rings.find(x => x.visible && x.userData.sq === s)
@@ -246,14 +274,26 @@ function marks(me: State) {
     r.userData.hot = hot || r.userData.hot
     r.visible = true
   }
-  if (rd.goal === 'takes') pos.board.forEach((p, s) => { if (p?.s === 'b') ring(s, false) })
+  if (!me.match && rd.goal === 'takes') pos.board.forEach((p, s) => { if (p?.s === 'b') ring(s, false) })
+  // En partie à deux à la fleur : halo doux sur les pièces en prise (aide anti-gaffe)
+  if (me.match && me.ctx.tier === 'easy' && me.phase === 'play') {
+    let nw = 0
+    for (const s of hanging(pos)) {
+      const r = me.warnRings[nw++]
+      if (!r) break
+      const p = squareXZ(s)
+      r.position.set(p.x, 0.018, p.z)
+      r.visible = true
+    }
+  }
   const sel = me.sel
   me.selTint!.visible = !!sel && sel.sq >= 0
   if (sel && sel.sq >= 0) {
     const p = squareXZ(sel.sq)
     me.selTint!.position.set(p.x, 0.012, p.z)
-    if (me.dotsOn && rd.goal !== 'place') {
-      for (const m of pseudo(pos, sel.sq)) {
+    if (me.dotsOn && (me.match || rd.goal !== 'place')) {
+      const moves = me.match ? legal(pos, sel.sq) : pseudo(pos, sel.sq)
+      for (const m of moves) {
         if (m.take !== undefined) { ring(m.to, true); continue }
         const d = me.dots[nd++]
         if (!d) break
@@ -263,13 +303,14 @@ function marks(me: State) {
       }
     }
   }
-  const wk = kingSq(pos.board, 'w')
-  const check = wk >= 0 && inCheck(pos, 'w')
+  const sideCheck = me.match ? pos.turn : 'w'
+  const wk = kingSq(pos.board, sideCheck)
+  const check = wk >= 0 && inCheck(pos, sideCheck)
   me.checkTint!.visible = check
   if (check) { const p = squareXZ(wk); me.checkTint!.position.set(p.x, 0.014, p.z) }
-  // Le mat : une couronne d'or sous le roi à prendre au piège
+  // Le mat : une couronne d'or sous le roi à prendre au piège (en leçon)
   const bk = kingSq(pos.board, 'b')
-  me.crown!.visible = rd.exo.lesson === 'mat' && bk >= 0
+  me.crown!.visible = !me.match && rd.exo.lesson === 'mat' && bk >= 0
   if (me.crown!.visible) { const p = squareXZ(bk); me.crown!.position.set(p.x, 0.02, p.z) }
 }
 
@@ -307,6 +348,23 @@ function sidePlace(i: number, n: number) {
 function startRound(me: State) {
   const st = me.stage!
   clearRound(me)
+  if (me.match) {
+    me.pos = startPos()
+    me.history = []
+    me.winner = null
+    me.moves = 0
+    me.dotsOn = me.ctx.tier !== 'exp'
+    me.lastSaid = null
+    let i = 0
+    me.pos.board.forEach((p, s) => { if (p) addMan(me, p, s, null, Math.min(0.45, i++ * 0.015)) })
+    frame(me, !me.cam)
+    marks(me)
+    paintDots(me)
+    me.phase = 'play'
+    me.pt = 0
+    st.settle()
+    return
+  }
   const rd = me.rd = build(me.queue[me.round].fact, me.ctx.tier)
   me.pos = clone(rd.pos)
   me.rmiss = 0
@@ -414,24 +472,48 @@ function refuse(me: State, man: Man, m: Move | null) {
   if (m) {
     // Pourquoi : la pièce qui menacerait encore le roi
     const after = play(me.pos, m)
-    const k = kingSq(after.board, 'w')
-    const by = k >= 0 ? attackers(after.board, k, 'b') : []
+    const side = me.match ? me.pos.turn : 'w'
+    const k = kingSq(after.board, side)
+    const by = k >= 0 ? attackers(after.board, k, other(side)) : []
     if (by.length) showLine(me, by[0], k)
   }
   marks(me)
 }
 
-interface Snap { pos: Pos; men: { m: Man; sq: number; gone: boolean }[] }
-const snapOf = (me: State): Snap => ({ pos: clone(me.pos), men: me.men.map(m => ({ m, sq: m.sq, gone: m.gone })) })
+interface Snap { pos: Pos; men: { m: Man; sq: number; gone: boolean; k: Kind }[] }
+const snapOf = (me: State): Snap => ({ pos: clone(me.pos), men: me.men.map(m => ({ m, sq: m.sq, gone: m.gone, k: m.p.k })) })
 
 function restore(me: State, s: Snap, then: () => void) {
   me.pos = s.pos
-  for (const { m, sq, gone } of s.men) {
+  for (const { m, sq, gone, k } of s.men) {
+    if (m.p.k !== k) {
+      // Annulation d'une promotion : retrouve sa pièce d'origine
+      const mesh = me.set!.make({ k, s: m.p.s })
+      mesh.position.copy(m.mesh.position)
+      me.stage!.scene.remove(m.mesh)
+      me.stage!.scene.add(mesh)
+      m.mesh = mesh
+      m.p = { k, s: m.p.s }
+    }
     m.gone = gone
     m.mesh.visible = !gone
     if (m.sq !== sq) { m.sq = sq; glide(me, m, false) }
   }
-  tween(me, 0.6, undefined, then)
+  tween(me, 0.4, undefined, then)
+}
+
+function undoMatch(me: State) {
+  if (!me.match || me.phase !== 'play' || !me.history.length) return
+  const snap = me.history.pop()!
+  me.sel = null
+  me.phase = 'busy'
+  sfx('whoosh', { vol: 0.3 })
+  marks(me)
+  restore(me, snap, () => {
+    me.phase = 'play'
+    marks(me)
+    paintDots(me)
+  })
 }
 
 /** Un coup permis qui ne fait pas mat : le roi noir s'en sort, puis tout revient. */
@@ -453,6 +535,43 @@ function notMate(me: State, m: Move) {
 }
 
 function afterMove(me: State, man: Man, m: Move) {
+  if (me.match) {
+    me.moves++
+    if (isMate(me.pos)) {
+      me.winner = other(me.pos.turn)
+      me.phase = 'done'
+      marks(me)
+      paintDots(me)
+      me.ctx.say('Échec et mat !')
+      sfx('confirm', { vol: 0.8 })
+      me.fx?.burst({ x: 0, y: 1.2, z: 0 }, { count: 90, color: [0xFF4F86, 0xFFB627, 0x41C26A, 0x3D9BF0, 0xFFFFFF], speed: 9, spread: 0.7, life: 1.5, size: 1.3, gravity: 10 })
+      const k = me.men.find(x => !x.gone && x.p.k === 'K' && x.p.s === me.pos.turn)
+      if (k) tween(me, 0.55, u => { k.mesh.rotation.z = ease(u) * Math.PI / 2; k.mesh.position.y = ease(u) * 0.3 })
+      const camp = me.winner === 'w' ? 'Les Blancs' : 'Les Noirs'
+      me.ctx.finish({ title: 'Échec et mat !', msg: `${camp} gagnent la partie en ${me.moves} coups !`, stars: 3, outroMs: 1900 })
+      return
+    }
+    if (isStale(me.pos) || isInsufficient(me.pos.board)) {
+      me.winner = 'draw'
+      me.phase = 'done'
+      marks(me)
+      paintDots(me)
+      sfx('confirm', { vol: 0.7 })
+      me.ctx.finish({ title: 'Match nul !', msg: 'Belle partie très serrée à toutes les deux !', stars: 3, outroMs: 1400 })
+      return
+    }
+    if (inCheck(me.pos, me.pos.turn)) {
+      me.ctx.say('Échec !')
+      const k = kingSq(me.pos.board, me.pos.turn)
+      const by = attackers(me.pos.board, k, other(me.pos.turn))
+      if (by.length) showLine(me, by[0], k)
+    }
+    me.phase = 'play'
+    me.dotsOn = me.ctx.tier !== 'exp'
+    marks(me)
+    paintDots(me)
+    return
+  }
   const rd = me.rd
   me.moves++
   const a = me.apples.get(m.to)
@@ -481,6 +600,16 @@ function tryMove(me: State, man: Man, to: number) {
     shakeMan(me, man)
     return
   }
+  if (me.match) {
+    if (!isLegal(me.pos, m)) { refuse(me, man, m); return }
+    me.history.push(snapOf(me))
+    if (me.history.length > 40) me.history.shift()
+    me.sel = null
+    marks(me)
+    paintDots(me)
+    apply(me, m, () => afterMove(me, man, m))
+    return
+  }
   if (rd.goal === 'legal' || rd.goal === 'moves') {
     if (!isLegal(me.pos, m)) { refuse(me, man, m); return }
     if (rd.goal === 'moves' && !rd.want.some(w => w.from === m.from && w.to === m.to)) {
@@ -518,7 +647,7 @@ function tryPlace(me: State, man: Man, s: number) {
 }
 
 const selectable = (me: State, man: Man) =>
-  !man.gone && (me.rd.goal === 'place' ? man.sq < 0 : man.sq >= 0 && man.p.s === 'w')
+  !man.gone && (me.match ? man.sq >= 0 && man.p.s === me.pos.turn : me.rd.goal === 'place' ? man.sq < 0 : man.sq >= 0 && man.p.s === 'w')
 
 function select(me: State, man: Man) {
   if (me.sel !== man) {
@@ -583,6 +712,7 @@ function step(me: State, dt: number) {
     a.rotation.y = t * 1.2 + s
   })
   for (const r of me.rings) if (r.visible) r.scale.setScalar(1 + Math.sin(t * (r.userData.hot ? 7 : 3.2)) * (r.userData.hot ? 0.09 : 0.05))
+  for (const r of me.warnRings) if (r.visible) r.scale.setScalar(1 + Math.sin(t * 4) * 0.06)
   if (me.checkTint?.visible) (me.checkTint.material as import('three').MeshBasicMaterial).opacity = 0.5 + Math.sin(t * 6) * 0.22
   if (me.crown?.visible) me.crown.scale.setScalar(1 + Math.sin(t * 3.4) * 0.07)
   if (me.sel && !me.drag && me.phase === 'play') me.sel.mesh.position.y = 0.06 + Math.abs(Math.sin(t * 3.2)) * 0.07
@@ -642,7 +772,7 @@ function nextMove(me: State): { from: number; to: number } | null {
 }
 
 export const echecs: GameDef = {
-  id: 'echecs', name: 'Les Échecs', icon: '♟️', sq: 'sq-peach', cat: 'reflexion',
+  id: 'echecs', name: 'Les Échecs', icon: '♟️', sq: 'sq-peach', cat: 'reflexion', duo: true,
   subtitle: 'Apprends où vont les pièces et comment elles bougent',
   // La main : toucher une pièce, puis l'une des cases où elle va — jamais la bonne
   hand: () => {
@@ -652,7 +782,7 @@ export const echecs: GameDef = {
     const spot = (m: Man) => toScreen(st, { x: m.mesh.position.x, y: HEIGHT[m.p.k] * 0.5, z: m.mesh.position.z })
     const cell = (s: number) => { const p = squareXZ(s); return toScreen(st, { x: p.x, y: 0, z: p.z }) }
     const mine = me.men.filter(m => selectable(me, m))
-    if (me.rd.goal === 'place') {
+    if (!me.match && me.rd.goal === 'place') {
       const sel = me.sel
       if (!sel) return mine.length ? { tap: spot(mine[Math.floor(Math.random() * mine.length)]) } : null
       // La fleur : la silhouette dit déjà où elle va
@@ -661,16 +791,23 @@ export const echecs: GameDef = {
     }
     if (!me.sel) return mine.length === 1 ? { tap: spot(mine[0]) } : mine.length ? { choose: mine.slice(0, 4).map(spot) } : null
     if (!me.dotsOn) return null
-    const tos = pseudo(me.pos, me.sel.sq).map(m => m.to)
+    const tos = (me.match ? legal(me.pos, me.sel.sq) : pseudo(me.pos, me.sel.sq)).map(m => m.to)
     if (!tos.length) return null
     const some = tos.sort(() => Math.random() - 0.5).slice(0, 3)
     return { choose: some.map(cell) }
   },
   mount(c) {
+    const match = c.duo
     c.root.innerHTML = `
       <div class="arena ec-arena">
         <div class="ec-scene"></div>
-        <div class="mem-dots ec-dots"></div>
+        ${match
+          ? `<div class="ec-matchbar">
+              <span class="ec-turn w">Blancs</span>
+              <span class="tool-item"><button class="sn-tool ec-btn" id="ecUndo" disabled aria-label="Annuler">↩</button><i class="tool-cap">Annuler</i></span>
+              <span class="tool-item"><button class="sn-tool ec-btn" id="ecFlip" aria-label="Tourner">↻</button><i class="tool-cap">Tourner</i></span>
+            </div>`
+          : '<div class="mem-dots ec-dots"></div>'}
       </div>`
     preloadSfx(['select', 'drop', 'chop', 'pluck', 'confirm', 'error', 'whoosh'])
     const memo = recall('echecs')
@@ -681,12 +818,21 @@ export const echecs: GameDef = {
       misses: 0, rmiss: 0, moves: 0, dotsOn: true, lastSaid: null,
       stage: null, T: null, set: null, fx: null, pick: null, ray: null,
       men: [], ghosts: new Map(), apples: new Map(), apple: null, sel: null, drag: null, tweens: [],
-      dots: [], rings: [], selTint: null, checkTint: null, crown: null, line: null, lineT: 0, clock: 0,
-      cam: null, goal: null
+      dots: [], rings: [], warnRings: [], selTint: null, checkTint: null, crown: null, line: null, lineT: 0, clock: 0,
+      cam: null, goal: null, match, flipped: false, history: [], winner: null
     }
-    me.pos = clone(me.rd.pos)
+    me.pos = clone(match ? startPos() : me.rd.pos)
     me_ = me
     paintDots(me)
+    if (match) {
+      c.root.querySelector<HTMLElement>('#ecUndo')!.onclick = () => undoMatch(me)
+      c.root.querySelector<HTMLElement>('#ecFlip')!.onclick = () => {
+        if (!me.stage) return
+        me.flipped = !me.flipped
+        sfx('whoosh', { vol: 0.25, rate: 1.15 })
+        frame(me)
+      }
+    }
     const holder = c.root.querySelector<HTMLElement>('.ec-scene')!
     const hideLoader = loader(holder, 'echecs')
 
@@ -703,7 +849,7 @@ export const echecs: GameDef = {
       const sel = me.sel
       if (!sel) return
       const s = hit && hit.sq >= 0 ? hit.sq : p ? squareAt(p.x, p.z) : -1
-      if (me.rd.goal === 'place') tryPlace(me, sel, s)
+      if (!me.match && me.rd.goal === 'place') tryPlace(me, sel, s)
       else if (s >= 0 && s !== sel.sq) tryMove(me, sel, s)
     }
     const onMove = (e: PointerEvent) => {
@@ -721,7 +867,7 @@ export const echecs: GameDef = {
       if (!d.moved || me.phase !== 'play') { if (d.moved) shakeMan(me, d.man); return }
       // Lâchée : la case sous la pièce (pas sous le doigt, qui la tient par le corps)
       const s = squareAt(d.man.mesh.position.x, d.man.mesh.position.z)
-      if (me.rd.goal === 'place') tryPlace(me, d.man, s)
+      if (!me.match && me.rd.goal === 'place') tryPlace(me, d.man, s)
       else if (s < 0 || s === d.man.sq) glide(me, d.man, false)
       else tryMove(me, d.man, s)
     }
@@ -767,6 +913,7 @@ export const echecs: GameDef = {
       const dotG = new T.CircleGeometry(0.17, 20), ringG = new T.RingGeometry(0.33, 0.45, 28), sqG = new T.PlaneGeometry(0.98, 0.98)
       for (let i = 0; i < 28; i++) me.dots.push(flat(dotG, 0x2E9E57, 0.85))
       for (let i = 0; i < 14; i++) me.rings.push(flat(ringG, 0xF0503C, 0.92))
+      for (let i = 0; i < 14; i++) me.warnRings.push(flat(ringG, 0xFF9F1C, 0.65))
       me.selTint = flat(sqG, 0xFFD34D, 0.55)
       me.checkTint = flat(sqG, 0xE5322D, 0.6)
       me.crown = flat(ringG, 0xFFC21F, 0.95)
diff --git a/src/games/gouter.ts b/src/games/gouter.ts
new file mode 100644
index 0000000..52824a9
--- /dev/null
+++ b/src/games/gouter.ts
@@ -0,0 +1,1235 @@
+/* @version 2026-12-03 23:22 */
+import type { GameContext, GameDef } from '../core/types'
+import { createStage, loader, woodTex, type Stage, type T3 } from '../core/three3d'
+import { particles, toScreen, type Particles } from '../core/scene3d'
+import { critterKit, type Critter, type CritterKind, type CritterKit } from '../core/critters'
+import { sfx, preloadSfx, cry, preloadCries, CRY, type AnimalVoice } from '../core/sfx'
+import { tone } from '../core/audio'
+import { confetti } from '../core/fx'
+import { recall, type Item, type Recall } from '../core/facts'
+import { visible, handNow, type HandMove } from '../core/hand'
+import {
+  ROUNDS, cutChoices, fractionSpeech, isEqualFraction, neededSlices, poolFor, starsFor,
+  type FractionQ
+} from '../core/fractions'
+
+/* 🍰 LE GOÛTER À PARTAGER (Apprendre, vraie 3D) — pique-nique dans le pré de la
+   ferme : une vraie table nappée vichy, les animaux 3D autour avec leurs
+   assiettes, et un vrai mets 3D (tarte aux fraises, pizza ou tablette de
+   chocolat) qu'on tranche au couteau 3D puis qu'on sert au doigt (tap ou
+   glissé) !
+   - Fleur (6 ans) : partage équitable (2 ou 4 amis) + premières fractions.
+   - Éclair (7–8 ans) : partages en 3, 4 ou 6 + fractions (tiers, quarts,
+     sixièmes, huitièmes).
+   - Flamme (8 ans+) : fractions équivalentes (servir 1/2 sur 6 ou 8 parts,
+     2/3 sur 6, 3/4 sur 8…).
+   - Apprendre : aucune sanction, suivi adaptatif `recall('gouter')`, voix
+     uniquement sur la fraction prononcée (« trois quarts »). */
+
+type Group = import('three').Group
+type Mesh = import('three').Mesh
+type V3 = import('three').Vector3
+type Mat = import('three').MeshStandardMaterial
+type Geo = import('three').BufferGeometry
+
+const GUESTS: CritterKind[] = ['rabbit', 'cat', 'sheep', 'chick', 'dog', 'pig', 'duck', 'cow']
+const PLATE_COLORS = [0xFF6B81, 0x4FB8E7, 0x5EC97B, 0xFFD43B, 0xB197FC, 0xFFA94D]
+
+interface FoodMats {
+  tarteCrust: Mat
+  pizzaCrust: Mat
+  tarteTop: Mat
+  pizzaTop: Mat
+  tarteRim: Mat
+  pizzaRim: Mat
+  berry: Mat
+  leaf: Mat
+  sauce: Mat
+  pep: Mat
+  basil: Mat
+  chocoBase: Mat
+  chocoTop: Mat
+  plateWhite: Mat
+  plateRims: Mat[]
+  ringGold: import('three').MeshBasicMaterial
+  berryGeo: Geo
+  leafGeo: Geo
+  pepGeo: Geo
+  basGeo: Geo
+}
+
+interface Slice3D {
+  idx: number
+  obj: Group
+  /** Position de repos sur le plat (dans le repère monde) et rotation. */
+  homePos: V3
+  homeRotY: number
+  /** Où se trouve la part : -1 = sur le plat, >= 0 = index d'assiette. */
+  plate: number
+  /** Position cible actuelle (animation lisse). */
+  curPos: V3
+  targetPos: V3
+  targetRotY: number
+  /** Échelle actuelle / cible (ajustée à la taille de l'assiette). */
+  curScale: number
+  targetScale: number
+  /** Vol en arc parabolique (0..1, 1 = arrivé). */
+  flyT: number
+  flyFrom: V3
+  flyArc: number
+  /** Écart d'ouverture après la coupe. */
+  popT: number
+}
+
+interface Guest3D {
+  critter: Critter
+  platePos: V3
+  plateMesh: Group
+  ring: Mesh
+  baseY: number
+  happyT: number
+  shakeT: number
+  phase: number
+}
+
+interface KnifeAnim {
+  t: number
+  ang: number
+  active: boolean
+}
+
+interface State {
+  ctx: GameContext
+  root: HTMLElement
+  stage: Stage
+  T: T3
+  RB: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
+  mats: FoodMats
+  fx: Particles
+  kit: CritterKit
+  mem: Recall
+  items: Item<FractionQ>[]
+  round: number
+  misses: number
+  q: FractionQ
+  phase: 'cut' | 'serve' | 'celebrate' | 'done'
+  cuts: number
+  platterPos: V3
+  platter: Group
+  foodGroup: Group
+  guestsGroup: Group
+  knife: Group
+  knifeAnim: KnifeAnim
+  slices: Slice3D[]
+  guests: Guest3D[]
+  roundTrash: { dispose(): void }[]
+  foodTrash: { dispose(): void }[]
+  ray: import('three').Raycaster
+  /** Glissé d'une part en cours ou tracé de couteau. */
+  drag:
+    | { kind: 'slice'; pid: number; slice: Slice3D; x0: number; y0: number; moved: number }
+    | { kind: 'cut'; pid: number; pts: { x: number; y: number }[] }
+    | null
+  trailEl: SVGPolylineElement
+  time: number
+  running: boolean
+  celebrateT: number
+}
+
+let me_: State | null = null
+
+/* ---------- Textures procédurales chaleureuses ---------- */
+
+function ginghamTex(T: T3) {
+  const c = document.createElement('canvas')
+  c.width = c.height = 512
+  const g = c.getContext('2d')!
+  g.fillStyle = '#FFF7EB'
+  g.fillRect(0, 0, 512, 512)
+  const step = 64
+  g.fillStyle = 'rgba(224, 92, 92, 0.34)'
+  for (let x = 0; x < 512; x += step * 2) g.fillRect(x, 0, step, 512)
+  for (let y = 0; y < 512; y += step * 2) g.fillRect(0, y, 512, step)
+  // Fines rayures tissées
+  g.strokeStyle = 'rgba(255,255,255,0.28)'
+  g.lineWidth = 2
+  for (let i = 0; i < 512; i += 16) {
+    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke()
+    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke()
+  }
+  const t = new T.CanvasTexture(c)
+  t.colorSpace = T.SRGBColorSpace
+  t.wrapS = t.wrapT = T.RepeatWrapping
+  t.repeat.set(2.4, 1.5)
+  return t
+}
+
+function meadowTex(T: T3) {
+  const c = document.createElement('canvas')
+  c.width = c.height = 512
+  const g = c.getContext('2d')!
+  const grad = g.createRadialGradient(256, 256, 40, 256, 256, 260)
+  grad.addColorStop(0, '#85C462')
+  grad.addColorStop(1, '#68A84B')
+  g.fillStyle = grad
+  g.fillRect(0, 0, 512, 512)
+  for (let i = 0; i < 320; i++) {
+    g.fillStyle = i % 2 ? 'rgba(92,150,62,0.22)' : 'rgba(170,222,120,0.2)'
+    g.beginPath()
+    g.arc(Math.random() * 512, Math.random() * 512, 6 + Math.random() * 18, 0, Math.PI * 2)
+    g.fill()
+  }
+  const t = new T.CanvasTexture(c)
+  t.colorSpace = T.SRGBColorSpace
+  return t
+}
+
+/* ---------- Matériaux & géométries partagés (créés 1 fois au montage, zéro recompilation WebGL) ---------- */
+
+function makeFoodMats(T: T3, stage: Stage): FoodMats {
+  const keep = <X extends { dispose(): void }>(x: X) => stage.keep(x)
+  return {
+    tarteCrust: keep(new T.MeshStandardMaterial({ color: 0xD99A4E, roughness: 0.68 })),
+    pizzaCrust: keep(new T.MeshStandardMaterial({ color: 0xD89E54, roughness: 0.68 })),
+    tarteTop: keep(new T.MeshStandardMaterial({ color: 0xFFF4D6, roughness: 0.36 })),
+    pizzaTop: keep(new T.MeshStandardMaterial({ color: 0xF5C242, roughness: 0.42 })),
+    tarteRim: keep(new T.MeshStandardMaterial({ color: 0xC6833A, roughness: 0.7 })),
+    pizzaRim: keep(new T.MeshStandardMaterial({ color: 0xCC8B3E, roughness: 0.7 })),
+    berry: keep(new T.MeshStandardMaterial({ color: 0xD62642, roughness: 0.22, metalness: 0.04 })),
+    leaf: keep(new T.MeshStandardMaterial({ color: 0x3A9C44, roughness: 0.6 })),
+    sauce: keep(new T.MeshStandardMaterial({ color: 0xC83226, roughness: 0.55 })),
+    pep: keep(new T.MeshStandardMaterial({ color: 0xB82D22, roughness: 0.48 })),
+    basil: keep(new T.MeshStandardMaterial({ color: 0x2F8A3A, roughness: 0.55 })),
+    chocoBase: keep(new T.MeshStandardMaterial({ color: 0x5C331C, roughness: 0.28, metalness: 0.06 })),
+    chocoTop: keep(new T.MeshStandardMaterial({ color: 0x6E3E22, roughness: 0.24, metalness: 0.08 })),
+    plateWhite: keep(new T.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.25, metalness: 0.04 })),
+    plateRims: PLATE_COLORS.map(c => keep(new T.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.2 }))),
+    ringGold: keep(new T.MeshBasicMaterial({ color: 0xFFD43B, transparent: true, opacity: 0.85 })),
+    berryGeo: keep(new T.SphereGeometry(0.185, 12, 10)),
+    leafGeo: keep(new T.SphereGeometry(0.08, 8, 6)),
+    pepGeo: keep(new T.CylinderGeometry(0.18, 0.18, 0.04, 12)),
+    basGeo: keep(new T.SphereGeometry(0.12, 8, 6))
+  }
+}
+
+/* ---------- Construction des objets 3D ---------- */
+
+function buildPlate3D(T: T3, mats: FoodMats, radius: number, colorIdx: number): { g: Group; ring: Mesh; trash: { dispose(): void }[] } {
+  const g = new T.Group()
+  const trash: { dispose(): void }[] = []
+  const prof = [
+    new T.Vector2(0, 0),
+    new T.Vector2(radius * 0.72, 0),
+    new T.Vector2(radius * 0.96, 0.09),
+    new T.Vector2(radius, 0.12),
+    new T.Vector2(radius * 0.92, 0.13),
+    new T.Vector2(radius * 0.68, 0.045),
+    new T.Vector2(0, 0.045)
+  ]
+  const geo = new T.LatheGeometry(prof, 28)
+  const dish = new T.Mesh(geo, mats.plateWhite)
+  dish.castShadow = true
+  dish.receiveShadow = true
+  g.add(dish)
+  const rimGeo = new T.TorusGeometry(radius * 0.94, 0.028, 8, 32)
+  rimGeo.rotateX(Math.PI / 2)
+  const rim = new T.Mesh(rimGeo, mats.plateRims[colorIdx % mats.plateRims.length])
+  rim.position.y = 0.12
+  g.add(rim)
+  // Anneau lumineux doré quand l'assiette appelle une part
+  const ringGeo = new T.TorusGeometry(radius + 0.14, 0.052, 8, 36)
+  ringGeo.rotateX(Math.PI / 2)
+  const ring = new T.Mesh(ringGeo, mats.ringGold)
+  ring.position.y = 0.04
+  g.add(ring)
+  trash.push(geo, rimGeo, ringGeo)
+  return { g, ring, trash }
+}
+
+function buildKnife3D(T: T3): Group {
+  const g = new T.Group()
+  const blade = new T.Mesh(
+    new T.BoxGeometry(0.05, 0.22, 1.55),
+    new T.MeshStandardMaterial({ color: 0xE6EEF5, metalness: 0.85, roughness: 0.18 })
+  )
+  blade.position.set(0, 0, 0.55)
+  blade.castShadow = true
+  const handle = new T.Mesh(
+    new T.CapsuleGeometry(0.085, 0.72, 6, 12),
+    new T.MeshStandardMaterial({ color: 0x8F4D28, roughness: 0.55 })
+  )
+  handle.rotation.x = Math.PI / 2
+  handle.position.set(0, 0.02, -0.58)
+  handle.castShadow = true
+  const guard = new T.Mesh(
+    new T.CylinderGeometry(0.11, 0.11, 0.09, 14),
+    new T.MeshStandardMaterial({ color: 0xE0B046, metalness: 0.75, roughness: 0.25 })
+  )
+  guard.rotation.x = Math.PI / 2
+  guard.position.set(0, 0.01, -0.18)
+  g.add(blade, handle, guard)
+  g.visible = false
+  return g
+}
+
+/** Crée une géométrie de secteur circulaire (part de tarte ou de pizza) centrée en (0,0,0),
+    l'angle partant de `-a/2` à `+a/2` autour de l'axe +X, posée sur `y = 0`. */
+function wedgeGeo(T: T3, r: number, h: number, angle: number, bevel = 0.025) {
+  const sh = new T.Shape()
+  const half = angle / 2
+  const segs = Math.max(8, Math.round((angle / (Math.PI * 2)) * 40))
+  if (angle >= Math.PI * 1.99) {
+    sh.absarc(0, 0, r, 0, Math.PI * 2, false)
+  } else {
+    sh.moveTo(0, 0)
+    for (let i = 0; i <= segs; i++) {
+      const a = -half + (angle * i) / segs
+      sh.lineTo(Math.cos(a) * r, Math.sin(a) * r)
+    }
+    sh.closePath()
+  }
+  const g = new T.ExtrudeGeometry(sh, {
+    depth: h,
+    bevelEnabled: bevel > 0,
+    bevelThickness: bevel,
+    bevelSize: bevel,
+    bevelSegments: 2,
+    curveSegments: 16
+  })
+  g.rotateX(-Math.PI / 2)
+  g.translate(0, bevel, 0)
+  return g
+}
+
+function buildRoundSlice(T: T3, mats: FoodMats, food: 'tarte' | 'pizza', angle: number, whole: boolean): { g: Group; trash: { dispose(): void }[] } {
+  const g = new T.Group()
+  const trash: { dispose(): void }[] = []
+  const R = 1.62
+  const isTarte = food === 'tarte'
+  const baseH = isTarte ? 0.24 : 0.14
+  const crustGeo = wedgeGeo(T, R, baseH, angle, 0.03)
+  const base = new T.Mesh(crustGeo, isTarte ? mats.tarteCrust : mats.pizzaCrust)
+  base.castShadow = true
+  base.receiveShadow = true
+  g.add(base)
+  trash.push(crustGeo)
+
+  // Garniture sur le dessus (crème vanille ou fromage doré)
+  const topGeo = wedgeGeo(T, R - 0.14, 0.06, angle, 0.015)
+  const top = new T.Mesh(topGeo, isTarte ? mats.tarteTop : mats.pizzaTop)
+  top.position.y = baseH + 0.02
+  top.receiveShadow = true
+  g.add(top)
+  trash.push(topGeo)
+
+  // Trottoir / bordure dorée le long de l'arc extérieur
+  const rimSegs = Math.max(8, Math.round((angle / (Math.PI * 2)) * 32))
+  const rimGeo = new T.TorusGeometry(R - 0.06, isTarte ? 0.11 : 0.125, 8, rimSegs, angle)
+  rimGeo.rotateX(Math.PI / 2)
+  rimGeo.rotateY(angle / 2)
+  const rim = new T.Mesh(rimGeo, isTarte ? mats.tarteRim : mats.pizzaRim)
+  rim.position.y = baseH + 0.02
+  rim.castShadow = true
+  g.add(rim)
+  trash.push(rimGeo)
+
+  if (isTarte) {
+    // Vraies fraises 3D dodues rouges lustrées avec collerette de feuilles vertes au sommet
+    const count = whole ? 8 : angle > 1.8 ? 3 : angle > 1.1 ? 2 : 1
+    for (let k = 0; k < count; k++) {
+      const a = whole
+        ? (k / count) * Math.PI * 2
+        : count === 1 ? 0 : (-0.28 + (0.56 * k) / (count - 1)) * angle
+      const rad = whole ? (k % 2 ? 1.04 : 0.62) : (count === 1 ? 0.92 : 0.72 + (k % 2) * 0.42)
+      const st = new T.Group()
+      const b = new T.Mesh(mats.berryGeo, mats.berry)
+      b.scale.set(1.05, 0.85, 0.95)
+      b.position.y = 0.11
+      b.castShadow = true
+      st.add(b)
+      for (let f = 0; f < 4; f++) {
+        const fa = (f / 4) * Math.PI * 2
+        const lf = new T.Mesh(mats.leafGeo, mats.leaf)
+        lf.scale.set(1.2, 0.28, 0.65)
+        lf.position.set(Math.cos(fa) * 0.09, 0.23, Math.sin(fa) * 0.09)
+        lf.rotation.y = -fa
+        st.add(lf)
+      }
+      st.position.set(Math.cos(a) * rad, baseH + 0.06, -Math.sin(a) * rad)
+      st.rotation.z = (k % 2 ? 1 : -1) * 0.16
+      g.add(st)
+    }
+  } else {
+    // Sauce tomate visible sous le fromage + rondelles de chorizo et feuilles de basilic
+    const sauceGeo = wedgeGeo(T, R - 0.11, 0.02, angle, 0.008)
+    const sauce = new T.Mesh(sauceGeo, mats.sauce)
+    sauce.position.y = baseH + 0.012
+    g.add(sauce)
+    trash.push(sauceGeo)
+    const count = whole ? 10 : angle > 1.8 ? 3 : angle > 1.1 ? 2 : 1
+    for (let k = 0; k < count; k++) {
+      const a = whole ? (k / count) * Math.PI * 2 : count === 1 ? 0 : (-0.26 + (0.52 * k) / (count - 1)) * angle
+      const rad = whole ? (k % 2 ? 1.04 : 0.58) : (count === 1 ? 0.9 : 0.68 + (k % 2) * 0.44)
+      const pep = new T.Mesh(mats.pepGeo, mats.pep)
+      pep.position.set(Math.cos(a) * rad, baseH + 0.1, -Math.sin(a) * rad)
+      pep.castShadow = true
+      g.add(pep)
+      const bas = new T.Mesh(mats.basGeo, mats.basil)
+      bas.scale.set(1.2, 0.24, 0.7)
+      bas.position.set(Math.cos(a + 0.16) * (rad * 0.72), baseH + 0.12, -Math.sin(a + 0.16) * (rad * 0.72))
+      bas.rotation.y = k * 1.1
+      g.add(bas)
+    }
+  }
+  return { g, trash }
+}
+
+function buildChocoTile(
+  T: T3,
+  RB: typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
+  mats: FoodMats,
+  w: number,
+  d: number
+): { g: Group; trash: { dispose(): void }[] } {
+  const g = new T.Group()
+  const trash: { dispose(): void }[] = []
+  const baseGeo = new RB.RoundedBoxGeometry(w, 0.22, d, 2, 0.04)
+  const base = new T.Mesh(baseGeo, mats.chocoBase)
+  base.position.y = 0.11
+  base.castShadow = true
+  base.receiveShadow = true
+  g.add(base)
+  const capGeo = new RB.RoundedBoxGeometry(w * 0.74, 0.09, d * 0.74, 2, 0.025)
+  const cap = new T.Mesh(capGeo, mats.chocoTop)
+  cap.position.y = 0.23
+  cap.castShadow = true
+  g.add(cap)
+  trash.push(baseGeo, capGeo)
+  return { g, trash }
+}
+
+/* ---------- Bouton visuel de découpe (camembert SVG) ---------- */
+function pieIcon(n: number): string {
+  const lines = Array.from({ length: n }, (_, i) => {
+    const a = (i / n) * Math.PI * 2 - Math.PI / 2
+    return `<line x1="24" y1="24" x2="${(24 + Math.cos(a) * 18).toFixed(1)}" y2="${(24 + Math.sin(a) * 18).toFixed(1)}" stroke="#FFFDF8" stroke-width="2.6"/>`
+  }).join('')
+  return `<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#F09A43" stroke="#9C5618" stroke-width="2.5"/>${lines}<circle cx="24" cy="24" r="2.6" fill="#FFFDF8"/></svg>`
+}
+
+const CHECK_ICON = '<svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true"><path d="m12 24.5 8 8L36 16" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
+const VOICE_ICON = '<svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true"><path d="M11 19h7l9-7v24l-9-7h-7z" fill="#45362A"/><path d="M32 18c2.6 2.6 2.6 9.4 0 12M36 13c5 5 5 17 0 22" fill="none" stroke="#45362A" stroke-width="3.2" stroke-linecap="round"/></svg>'
+
+/* ---------- Mise en place d'une manche ---------- */
+
+function clearFood(me: State) {
+  while (me.foodGroup.children.length) me.foodGroup.remove(me.foodGroup.children[0])
+  for (const d of me.foodTrash) d.dispose()
+  me.foodTrash = []
+  me.slices = []
+}
+
+function clearRound(me: State) {
+  clearFood(me)
+  while (me.guestsGroup.children.length) me.guestsGroup.remove(me.guestsGroup.children[0])
+  for (const d of me.roundTrash) d.dispose()
+  me.roundTrash = []
+  me.guests = []
+  me.drag = null
+  me.trailEl.setAttribute('points', '')
+}
+
+function buildFoodSlices(me: State, count: number, spread = false) {
+  const { T, RB, mats, q } = me
+  clearFood(me)
+
+  const cx = me.platterPos.x, cz = me.platterPos.z
+  const baseY = 0.14
+
+  if (q.food === 'chocolat') {
+    const cols = count <= 1 ? 1 : count <= 3 ? count : count === 4 ? 2 : count === 6 ? 3 : 4
+    const rows = count <= 3 ? 1 : 2
+    const totalW = 2.8, totalD = rows === 1 ? 1.55 : 1.95
+    const gap = count > 1 ? 0.11 : 0
+    const tileW = (totalW - gap * (cols - 1)) / cols
+    const tileD = (totalD - gap * (rows - 1)) / rows
+    let idx = 0
+    for (let r = 0; r < rows; r++) {
+      for (let c = 0; c < cols; c++) {
+        if (idx >= count) break
+        const { g, trash } = buildChocoTile(T, RB, mats, tileW, tileD)
+        me.foodTrash.push(...trash)
+        const ox = (c - (cols - 1) / 2) * (tileW + gap)
+        const oz = (r - (rows - 1) / 2) * (tileD + gap)
+        const home = new T.Vector3(cx + ox, baseY, cz + oz)
+        g.position.copy(home)
+        me.foodGroup.add(g)
+        me.slices.push({
+          idx, obj: g, homePos: home.clone(), homeRotY: 0, plate: -1,
+          curPos: home.clone(), targetPos: home.clone(), targetRotY: 0,
+          curScale: 1, targetScale: 1,
+          flyT: 1, flyFrom: home.clone(), flyArc: 0, popT: spread ? 1 : 0
+        })
+        idx++
+      }
+    }
+    return
+  }
+
+  const n = Math.max(1, count)
+  const step = (Math.PI * 2) / n
+  const explode = n > 1 ? 0.12 : 0
+  for (let i = 0; i < n; i++) {
+    const { g, trash } = buildRoundSlice(T, mats, q.food, step, n === 1)
+    me.foodTrash.push(...trash)
+    const ang = -Math.PI / 2 + step * (i + 0.5)
+    const dx = Math.cos(ang) * explode, dz = -Math.sin(ang) * explode
+    const home = new T.Vector3(cx + dx, baseY, cz + dz)
+    g.position.copy(home)
+    g.rotation.y = ang
+    me.foodGroup.add(g)
+    me.slices.push({
+      idx: i, obj: g, homePos: home.clone(), homeRotY: ang, plate: -1,
+      curPos: home.clone(), targetPos: home.clone(), targetRotY: ang,
+      curScale: 1, targetScale: 1,
+      flyT: 1, flyFrom: home.clone(), flyArc: 0, popT: spread ? 1 : 0
+    })
+  }
+}
+
+function updateHud(me: State) {
+  const { root, q } = me
+  const dots = root.querySelector<HTMLElement>('#gtDots')
+  if (dots) {
+    dots.innerHTML = Array.from({ length: ROUNDS }, (_, i) =>
+      `<i class="${i < me.round ? 'on' : i === me.round ? 'cur' : ''}"></i>`).join('')
+  }
+  const cutsBar = root.querySelector<HTMLElement>('#gtCuts')
+  const serveBtn = root.querySelector<HTMLButtonElement>('#gtServe')
+  const card = root.querySelector<HTMLElement>('#gtFracCard')
+  const eq = root.querySelector<HTMLElement>('#gtEq')
+  const picked = me.slices.filter(s => s.plate >= 0).length
+
+  if (cutsBar) {
+    cutsBar.hidden = me.phase !== 'cut'
+    if (me.phase === 'cut') {
+      const choices = cutChoices(q.den)
+      cutsBar.innerHTML = choices.map(n =>
+        `<button class="gt-cut3d${me.cuts === n ? ' sel' : ''}" data-n="${n}" aria-label="Couper en ${n}">${pieIcon(n)}<b>${n}</b></button>`
+      ).join('')
+    }
+  }
+  if (card) {
+    if (q.kind === 'partage') {
+      card.hidden = true
+    } else {
+      card.hidden = false
+      const numEl = card.querySelector<HTMLElement>('.gt-fnum')!
+      const denEl = card.querySelector<HTMLElement>('.gt-fden')!
+      const progEl = card.querySelector<HTMLElement>('.gt-fprog')!
+      numEl.textContent = String(q.num)
+      denEl.textContent = String(q.den)
+      progEl.textContent = `${picked}/${q.cuts}`
+    }
+  }
+  if (serveBtn) {
+    const show = q.kind !== 'partage' && me.phase === 'serve'
+    serveBtn.hidden = !show
+    serveBtn.disabled = picked === 0
+  }
+  if (eq && me.phase !== 'celebrate') eq.hidden = true
+  // Anneaux lumineux sur les assiettes qui attendent une part
+  me.guests.forEach((g, idx) => {
+    const has = me.slices.some(s => s.plate === idx)
+    g.ring.visible = me.phase === 'serve' && (q.kind === 'partage' ? !has : true)
+  })
+}
+
+function positionPlatterAndGuests(me: State) {
+  const { T, mats, q } = me
+  const isPartage = q.kind === 'partage'
+  me.platterPos.set(isPartage ? 0 : -1.95, 0, isPartage ? 1.24 : 0.62)
+  me.platter.position.set(me.platterPos.x, 0.02, me.platterPos.z)
+
+  const count = isPartage ? q.den : 1
+  const offset = (me.round * 3) % GUESTS.length
+
+  for (let i = 0; i < count; i++) {
+    const kind = GUESTS[(offset + i) % GUESTS.length]
+    let gx: number, gz: number, px: number, pz: number, plateR: number, cSize: number
+    if (isPartage) {
+      // Animaux installés proprement DERRIÈRE le bord arrière de la table (z <= -2.28, bord table = -1.75)
+      const rx = count >= 6 ? 4.35 : count >= 4 ? 3.85 : 2.95
+      const t = count === 1 ? 0.5 : i / (count - 1)
+      const arc = Math.sin(t * Math.PI)
+      gx = (t * 2 - 1) * rx
+      gz = -2.28 - arc * (count >= 6 ? 0.42 : 0.28)
+      px = gx * 0.88
+      pz = -0.96 - arc * 0.18
+      plateR = count >= 6 ? 0.6 : 0.78
+      cSize = count >= 6 ? 1.18 : 1.42
+    } else {
+      gx = 1.95
+      gz = -2.35
+      px = 1.95
+      pz = 0.62
+      plateR = 1.72
+      cSize = 1.62
+    }
+    const crit = me.kit.make(kind, cSize)
+    const baseY = -0.2
+    crit.obj.position.set(gx, baseY, gz)
+    crit.obj.lookAt(me.platterPos.x * 0.35, baseY, me.platterPos.z)
+    me.guestsGroup.add(crit.obj)
+
+    const { g: plateMesh, ring, trash } = buildPlate3D(T, mats, plateR, i)
+    me.roundTrash.push(...trash)
+    plateMesh.position.set(px, 0.01, pz)
+    me.guestsGroup.add(plateMesh)
+
+    me.guests.push({
+      critter: crit,
+      platePos: new T.Vector3(px, 0.14, pz),
+      plateMesh,
+      ring,
+      baseY,
+      happyT: 0,
+      shakeT: 0,
+      phase: i * 1.1
+    })
+  }
+}
+
+function startRound(me: State) {
+  clearRound(me)
+  me.q = me.items[me.round].fact
+  positionPlatterAndGuests(me)
+  if (me.q.kind === 'partage') {
+    me.phase = 'cut'
+    me.cuts = 1
+    buildFoodSlices(me, 1, false)
+  } else {
+    me.phase = 'serve'
+    me.cuts = me.q.cuts
+    buildFoodSlices(me, me.q.cuts, true)
+    me.ctx.after(300, () => {
+      if (me_ === me && me.running) me.ctx.say(fractionSpeech(me.q.num, me.q.den))
+    })
+  }
+  updateHud(me)
+  handNow()
+}
+
+/* ---------- Actions : découper, servir, valider ---------- */
+
+/** Prochaine étape naturelle quand l'enfant tranche au doigt : 1 → 2 → 4 → 6 (sans jamais dépasser `den`). */
+function nextSlashCuts(cur: number, den: number): number {
+  if (cur < 2) return Math.min(2, den)
+  if (cur * 2 <= den) return cur * 2
+  if (cur + 2 <= den) return cur + 2
+  return den
+}
+
+function applyCut(me: State, targetCuts: number, slashAngle = 0, fromSlash = false) {
+  if (me.phase !== 'cut') return
+  me.cuts = targetCuts
+  me.knifeAnim = { t: 0, ang: slashAngle, active: true }
+  me.knife.visible = true
+  buildFoodSlices(me, targetCuts, true)
+  sfx(me.q.food === 'chocolat' ? 'tick' : 'drop', { vol: 0.65, rate: 1.05 })
+  me.fx.burst(
+    { x: me.platterPos.x, y: 0.45, z: me.platterPos.z },
+    { count: 16, color: [0xFFF3C4, 0xFFD43B, 0xF5A962], speed: 2.6, spread: 1, life: 0.6, size: 0.09, gravity: 7 }
+  )
+
+  if (targetCuts === me.q.den) {
+    // Bon nombre de parts : les animaux sautillent et appellent !
+    me.phase = 'serve'
+    tone(587, 0.14, 'triangle', 0.1)
+    tone(784, 0.2, 'triangle', 0.1, 0.1)
+    me.guests.forEach(g => { g.happyT = 0.65 })
+    handNow()
+  } else if (fromSlash && targetCuts < me.q.den) {
+    // Coupe intermédiaire au doigt (ex. moitié avant quarts) : on encourage sans pénalité !
+    tone(440 + targetCuts * 45, 0.12, 'triangle', 0.08)
+  } else {
+    // Bouton au mauvais nombre de parts : les amis secouent gentiment la tête, on peut recouper tout de suite
+    if (!fromSlash) me.misses++
+    me.guests.forEach(g => { g.shakeT = 0.55 })
+    tone(330, 0.14, 'sine', 0.08)
+  }
+  updateHud(me)
+}
+
+function sendSliceToPlate(me: State, sl: Slice3D, plateIdx: number) {
+  const { q } = me
+  sl.plate = plateIdx
+  sl.flyFrom.copy(sl.curPos)
+  sl.flyT = 0
+  sl.flyArc = 1.25
+  if (plateIdx < 0) {
+    sl.targetPos.copy(sl.homePos)
+    sl.targetRotY = sl.homeRotY
+    sl.targetScale = 1
+    sfx('pluck', { vol: 0.45, rate: 0.9 })
+    updateHud(me)
+    return
+  }
+  const guest = me.guests[plateIdx]
+  if (q.kind === 'partage') {
+    // Part réduite à la taille de l'assiette et centrée dedans (ne déborde plus chez les voisins)
+    const sc = q.food === 'chocolat'
+      ? (me.guests.length >= 6 ? 0.66 : 0.78)
+      : (me.guests.length >= 6 ? 0.46 : 0.56)
+    sl.targetScale = sc
+    const back = q.food === 'chocolat' ? 0 : 1.62 * 0.52 * sc
+    const ang = sl.homeRotY
+    sl.targetPos.set(
+      guest.platePos.x - Math.cos(ang) * back,
+      guest.platePos.y + 0.03,
+      guest.platePos.z + Math.sin(ang) * back
+    )
+    sl.targetRotY = ang
+  } else {
+    // Mode fraction : les parts se rangent ensemble dans la grande assiette dorée (même rayon → fraction lisible !)
+    const inPlate = me.slices.filter(s => s.plate === plateIdx)
+    const slot = inPlate.indexOf(sl)
+    if (q.food === 'chocolat') {
+      const sc = 0.82
+      sl.targetScale = sc
+      const cols = q.cuts <= 3 ? q.cuts : q.cuts === 4 ? 2 : q.cuts === 6 ? 3 : 4
+      const rows = q.cuts <= 3 ? 1 : 2
+      const cellW = (2.8 / cols) * sc
+      const cellD = ((rows === 1 ? 1.55 : 1.95) / rows) * sc
+      const r = Math.floor(slot / cols), c = slot % cols
+      sl.targetPos.set(
+        guest.platePos.x + (c - (cols - 1) / 2) * cellW,
+        guest.platePos.y + 0.03,
+        guest.platePos.z + (r - (rows - 1) / 2) * cellD
+      )
+      sl.targetRotY = 0
+    } else {
+      const sc = 0.9
+      sl.targetScale = sc
+      const step = (Math.PI * 2) / q.cuts
+      const ang = -Math.PI / 2 + step * (slot + 0.5)
+      sl.targetPos.set(
+        guest.platePos.x + Math.cos(ang) * 0.06,
+        guest.platePos.y + 0.03,
+        guest.platePos.z - Math.sin(ang) * 0.06
+      )
+      sl.targetRotY = ang
+    }
+  }
+  guest.happyT = 0.55
+  sfx('pluck', { vol: 0.55, rate: 1.15 + Math.min(0.4, me.slices.filter(s => s.plate >= 0).length * 0.06) })
+  me.fx.burst(
+    { x: guest.platePos.x, y: 0.35, z: guest.platePos.z },
+    { count: 10, color: [0xFFD43B, 0xFFF7DA, 0xFF9E7A], speed: 2.0, spread: 0.9, life: 0.55, size: 0.08, gravity: 5 }
+  )
+  updateHud(me)
+
+  if (q.kind === 'partage' && me.guests.every((_, idx) => me.slices.some(s => s.plate === idx))) {
+    celebrateRound(me)
+  }
+}
+
+function validateServe(me: State) {
+  if (me.phase !== 'serve' || me.q.kind === 'partage') return
+  const picked = me.slices.filter(s => s.plate >= 0).length
+  if (isEqualFraction(picked, me.q.cuts, me.q.num, me.q.den)) {
+    celebrateRound(me)
+  } else {
+    me.misses++
+    me.mem.note(me.items[me.round], false)
+    me.guests[0].shakeT = 0.65
+    tone(310, 0.16, 'sine', 0.09)
+    const card = me.root.querySelector<HTMLElement>('#gtFracCard')
+    if (card) { card.classList.remove('gt-nudge'); void card.offsetWidth; card.classList.add('gt-nudge') }
+  }
+}
+
+function celebrateRound(me: State) {
+  me.phase = 'celebrate'
+  me.celebrateT = 0
+  me.mem.note(me.items[me.round], true)
+  sfx('confirm', { vol: 0.72 })
+  ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, i * 0.08))
+  me.guests.forEach((g, i) => {
+    g.happyT = 1.6
+    me.fx.burst(
+      { x: g.platePos.x, y: 0.5, z: g.platePos.z },
+      { count: 22, color: [0xFFD43B, 0xFF6B81, 0x5EC97B, 0x4FB8E7], speed: 3.4, spread: 1, life: 0.9, size: 0.1, gravity: 5 }
+    )
+    if (i < 2) {
+      const v = CRY[g.critter.kind]
+      if (v) me.ctx.after(i * 180, () => { if (me_ === me && me.running) cry(v, { vol: 0.55 }) })
+    }
+  })
+  if (me.q.kind === 'equiv') {
+    const eq = me.root.querySelector<HTMLElement>('#gtEq')
+    if (eq) {
+      eq.textContent = `${neededSlices(me.q)}/${me.q.cuts} = ${me.q.num}/${me.q.den} !`
+      eq.hidden = false
+    }
+  }
+  updateHud(me)
+  me.ctx.after(1550, () => {
+    if (me_ !== me || !me.running) return
+    me.round++
+    if (me.round >= ROUNDS) {
+      me.phase = 'done'
+      confetti()
+      me.ctx.finish({
+        title: 'Quel délicieux goûter !',
+        msg: 'Tout le monde a eu sa juste part !',
+        stars: starsFor(me.misses)
+      })
+    } else {
+      startRound(me)
+    }
+  })
+}
+
+/* ---------- Projection / Picking ultra tolérant ---------- */
+
+function floorHit(me: State, clientX: number, clientY: number, yPlane = 0.25): V3 | null {
+  const { T, stage } = me
+  const r = stage.renderer.domElement.getBoundingClientRect()
+  const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
+  me.ray.setFromCamera(ndc, stage.camera)
+  const out = new T.Vector3()
+  return me.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -yPlane), out) ? out : null
+}
+
+function pickSliceAt(me: State, clientX: number, clientY: number): Slice3D | null {
+  const { T, stage } = me
+  const r = stage.renderer.domElement.getBoundingClientRect()
+  const ndc = new T.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
+  me.ray.setFromCamera(ndc, stage.camera)
+  const hits = me.ray.intersectObjects(me.slices.map(s => s.obj), true)
+  if (hits.length) {
+    const hitObj = hits[0].object
+    const found = me.slices.find(s => {
+      for (let x: import('three').Object3D | null = hitObj; x; x = x.parent) if (x === s.obj) return true
+      return false
+    })
+    if (found) return found
+  }
+  // Filet tolérant : la part la plus proche du point touché sur la table
+  const p = floorHit(me, clientX, clientY, 0.25)
+  if (!p) return null
+  let best: Slice3D | null = null, bestD = 1.15
+  for (const s of me.slices) {
+    const center = s.obj.position.clone()
+    if (me.q.food !== 'chocolat') {
+      center.x += Math.cos(s.obj.rotation.y) * 0.78 * s.curScale
+      center.z -= Math.sin(s.obj.rotation.y) * 0.78 * s.curScale
+    }
+    const d = Math.hypot(center.x - p.x, center.z - p.z)
+    if (d < bestD) { bestD = d; best = s }
+  }
+  return best
+}
+
+/* ---------- Boucle d'animation ---------- */
+
+function step(me: State, dt: number) {
+  me.time += dt
+  if (me.phase === 'celebrate') me.celebrateT += dt
+
+  // Animaux : clignement des yeux, respiration, sauts de joie ou petit non de la tête
+  for (const g of me.guests) {
+    me.kit.blink(g.critter, dt)
+    const breathe = Math.sin(me.time * 2.4 + g.phase) * 0.025
+    let jump = 0
+    if (g.happyT > 0) {
+      g.happyT = Math.max(0, g.happyT - dt)
+      jump = Math.abs(Math.sin(g.happyT * Math.PI * 3.5)) * 0.34
+    }
+    g.critter.obj.position.y = g.baseY + breathe + jump
+    if (g.shakeT > 0) {
+      g.shakeT = Math.max(0, g.shakeT - dt)
+      g.critter.obj.rotation.z = Math.sin(g.shakeT * 26) * 0.16
+    } else {
+      g.critter.obj.rotation.z *= Math.max(0, 1 - dt * 12)
+    }
+    if (g.ring.visible) {
+      const pulse = 1 + Math.sin(me.time * 5.2 + g.phase) * 0.07
+      g.ring.scale.setScalar(pulse)
+    }
+  }
+
+  // Couteau 3D qui tranche
+  if (me.knifeAnim.active) {
+    me.knifeAnim.t += dt / 0.26
+    const u = Math.min(1, me.knifeAnim.t)
+    const swing = Math.sin(u * Math.PI)
+    me.knife.position.set(
+      me.platterPos.x + Math.cos(me.knifeAnim.ang) * (u - 0.5) * 1.4,
+      0.35 + (1 - swing) * 1.35,
+      me.platterPos.z + Math.sin(me.knifeAnim.ang) * (u - 0.5) * 1.4
+    )
+    me.knife.rotation.set(0.35 * (1 - swing), -me.knifeAnim.ang + Math.PI / 2, 0)
+    if (me.knifeAnim.t >= 1) { me.knifeAnim.active = false; me.knife.visible = false }
+  }
+
+  // Parts 3D : vol en parabole, écartement après découpe, échelle adaptée à l'assiette
+  const dragged = me.drag?.kind === 'slice' ? me.drag.slice : null
+  const eat = me.phase === 'celebrate' ? Math.max(0.28, 1 - Math.max(0, me.celebrateT - 0.25) * 0.62) : 1
+  for (const s of me.slices) {
+    if (s === dragged) {
+      s.curScale += (0.85 - s.curScale) * Math.min(1, dt * 14)
+      s.obj.scale.setScalar(s.curScale)
+      continue
+    }
+    if (s.flyT < 1) {
+      s.flyT = Math.min(1, s.flyT + dt / 0.36)
+      const e = s.flyT * s.flyT * (3 - 2 * s.flyT)
+      s.curPos.lerpVectors(s.flyFrom, s.targetPos, e)
+      s.curPos.y += Math.sin(s.flyT * Math.PI) * s.flyArc
+    } else {
+      s.curPos.lerp(s.targetPos, Math.min(1, dt * 14))
+    }
+    let popLift = 0
+    if (s.popT > 0) {
+      s.popT = Math.max(0, s.popT - dt * 3.2)
+      popLift = Math.sin(s.popT * Math.PI) * 0.22
+    }
+    s.obj.position.set(s.curPos.x, s.curPos.y + popLift, s.curPos.z)
+    const dy = Math.atan2(Math.sin(s.targetRotY - s.obj.rotation.y), Math.cos(s.targetRotY - s.obj.rotation.y))
+    s.obj.rotation.y += dy * Math.min(1, dt * 14)
+    s.curScale += (s.targetScale - s.curScale) * Math.min(1, dt * 14)
+    // Pendant la fête, les parts servies se font croquer doucement
+    s.obj.scale.setScalar(me.phase === 'celebrate' && s.plate >= 0 ? s.curScale * eat : s.curScale)
+  }
+
+  me.fx.update(dt)
+}
+
+/* ---------- Définition du jeu ---------- */
+
+export const gouter: GameDef = {
+  id: 'gouter',
+  name: 'Le Goûter',
+  icon: '🥧',
+  sq: 'sq-peach',
+  cat: 'reflexion',
+  music: 'meadow',
+  subtitle: 'Coupe en parts égales et sers la bonne fraction !',
+  hand: (root): HandMove | null => {
+    const me = me_
+    if (!me || me.phase === 'celebrate' || me.phase === 'done') return null
+    if (me.phase === 'cut') {
+      const btn = visible(root, `#gtCuts .gt-cut3d[data-n="${me.q.den}"]`)[0]
+      return btn ? { tap: btn } : { drag: [{ fx: 0.36, fy: 0.56 }, { fx: 0.64, fy: 0.56 }] }
+    }
+    const free = me.slices.find(s => s.plate < 0)
+    if (free && me.guests.length) {
+      const targetGuest = me.q.kind === 'partage'
+        ? me.guests.find((_, i) => !me.slices.some(s => s.plate === i))
+        : me.guests[0]
+      if (targetGuest) {
+        const pFrom = toScreen(me.stage, free.obj.position)
+        const pTo = toScreen(me.stage, targetGuest.platePos)
+        return { drag: [pFrom, pTo] }
+      }
+    }
+    const serve = visible(root, '#gtServe')[0]
+    return serve ? { tap: serve } : null
+  },
+  mount(c) {
+    c.root.innerHTML = `
+      <div class="arena g3-arena gt3-arena">
+        <div class="gt3-scene"></div>
+        <svg class="gt3-trail" aria-hidden="true"><polyline id="gtTrail" points="" fill="none" stroke="#FFF9E6" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>
+        <div class="gt3-dots" id="gtDots"></div>
+        <div class="gt3-card" id="gtFracCard" hidden>
+          <div class="gt3-frac"><span class="gt-fnum">3</span><i class="gt3-bar"></i><span class="gt-fden">4</span></div>
+          <button class="gt3-voice" id="gtVoice" aria-label="Écouter">${VOICE_ICON}</button>
+          <span class="gt-fprog">0/4</span>
+        </div>
+        <div class="gt3-eq" id="gtEq" hidden></div>
+        <div class="gt3-cuts" id="gtCuts" hidden></div>
+        <button class="gt3-serve" id="gtServe" hidden aria-label="Servir">${CHECK_ICON}<span>Servir</span></button>
+      </div>`
+
+    preloadSfx(['drop', 'pluck', 'tick', 'confirm', 'select'])
+    preloadCries(GUESTS.map(k => CRY[k]).filter((v): v is AnimalVoice => !!v))
+
+    const sceneEl = c.root.querySelector<HTMLElement>('.gt3-scene')!
+    const trailEl = c.root.querySelector<SVGPolylineElement>('#gtTrail')!
+    const hideLoader = loader(sceneEl, 'gouter')
+    let dead = false
+    const cleanups: (() => void)[] = []
+
+    ;(async () => {
+      const [stage, RB] = await Promise.all([
+        createStage(sceneEl, {
+          sky: '#9ED6F5', fov: 34, cam: [0, 7.6, 9.6], target: [0, 0.05, 0.05],
+          hemi: ['#FFF7E8', '#5E8E46', 1.0],
+          sun: { pos: [6, 13, 8], color: '#FFF0D0', intensity: 2.35, area: 9, far: 36 },
+          fill: 0.45, exposure: 1.04, iblIntensity: 0.55
+        }),
+        import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
+      ])
+      if (dead || !stage.alive) { stage.dispose(); return }
+      const T = stage.T
+      if (stage.sun) stage.sun.shadow.mapSize.set(1024, 1024)
+
+      // Grand pré fleuri autour de la table de pique-nique
+      const grass = new T.Mesh(
+        new T.CircleGeometry(28, 48),
+        new T.MeshStandardMaterial({ map: stage.keep(meadowTex(T)), roughness: 0.94 })
+      )
+      grass.rotation.x = -Math.PI / 2
+      grass.position.y = -1.25
+      grass.receiveShadow = true
+      stage.scene.add(grass)
+
+      // Petites fleurs du pré en un seul InstancedMesh
+      const flGeo = new T.SphereGeometry(0.14, 8, 6)
+      const flMat = new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.65 })
+      const flowers = new T.InstancedMesh(flGeo, flMat, 48)
+      const fm = new T.Matrix4(), fpos = new T.Vector3(), fq = new T.Quaternion(), fs = new T.Vector3(1, 0.45, 1)
+      const fcol = new T.Color(), flCols = [0xFFE066, 0xFF8FA3, 0xFFFFFF, 0xB8E0FF, 0xFFB870]
+      for (let i = 0; i < 48; i++) {
+        const a = (i / 48) * Math.PI * 2 + (i % 3) * 0.2
+        const r = 5.6 + (i % 7) * 1.5
+        fm.compose(fpos.set(Math.cos(a) * r, -1.2, Math.sin(a) * r - 1.5), fq, fs)
+        flowers.setMatrixAt(i, fm)
+        flowers.setColorAt(i, fcol.setHex(flCols[i % flCols.length]))
+      }
+      flowers.instanceMatrix.needsUpdate = true
+      if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true
+      stage.scene.add(flowers)
+      stage.keep({ dispose: () => flowers.dispose() })
+
+      // Table de pique-nique en bois + nappe vichy rouge & crème (bord arrière à z = -1.75 → animaux derrière, zéro clipping)
+      const woodMat = new T.MeshStandardMaterial({ map: stage.keep(woodTex(T, '#A66F3F', 2)), roughness: 0.72 })
+      const tableBase = new T.Mesh(new RB.RoundedBoxGeometry(10.6, 0.34, 4.6, 2, 0.08), woodMat)
+      tableBase.position.set(0, -0.22, 0.55)
+      tableBase.receiveShadow = true
+      tableBase.castShadow = true
+      stage.scene.add(tableBase)
+
+      const clothTex = stage.keep(ginghamTex(T))
+      const clothMat = new T.MeshStandardMaterial({ map: clothTex, roughness: 0.82 })
+      const clothTop = new T.Mesh(new RB.RoundedBoxGeometry(10.0, 0.1, 4.18, 2, 0.04), clothMat)
+      clothTop.position.set(0, -0.02, 0.55)
+      clothTop.receiveShadow = true
+      stage.scene.add(clothTop)
+      // Pans avant et arrière de la nappe qui retombent doucement
+      const skirtGeo = new T.BoxGeometry(9.96, 0.56, 0.08)
+      const skirt = new T.Mesh(skirtGeo, clothMat)
+      skirt.position.set(0, -0.32, 2.64)
+      skirt.receiveShadow = true
+      const skirtBack = new T.Mesh(skirtGeo, clothMat)
+      skirtBack.position.set(0, -0.32, -1.54)
+      skirtBack.receiveShadow = true
+      stage.scene.add(skirt, skirtBack)
+
+      // Plat à gâteau central en céramique blanche et or
+      const platter = new T.Group()
+      const plDish = new T.Mesh(
+        new T.CylinderGeometry(1.84, 1.72, 0.14, 48),
+        new T.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.24 })
+      )
+      plDish.position.y = 0.07
+      plDish.castShadow = true
+      plDish.receiveShadow = true
+      const plRim = new T.Mesh(
+        new T.TorusGeometry(1.82, 0.042, 8, 48),
+        new T.MeshStandardMaterial({ color: 0xE5B54A, metalness: 0.55, roughness: 0.28 })
+      )
+      plRim.rotation.x = Math.PI / 2
+      plRim.position.y = 0.13
+      platter.add(plDish, plRim)
+      stage.scene.add(platter)
+
+      const foodGroup = new T.Group()
+      const guestsGroup = new T.Group()
+      const knife = buildKnife3D(T)
+      stage.scene.add(foodGroup, guestsGroup, knife)
+      const mats = makeFoodMats(T, stage)
+
+      const mem = recall('gouter')
+      const items = mem.series(poolFor(c.tier), ROUNDS)
+      const me: State = {
+        ctx: c, root: c.root, stage, T, RB, mats,
+        fx: particles(stage, 360), kit: critterKit(T), mem, items,
+        round: 0, misses: 0, q: items[0].fact, phase: 'cut', cuts: 1,
+        platterPos: new T.Vector3(0, 0, 1.12), platter, foodGroup, guestsGroup,
+        knife, knifeAnim: { t: 0, ang: 0, active: false },
+        slices: [], guests: [], roundTrash: [], foodTrash: [], ray: new T.Raycaster(),
+        drag: null, trailEl, time: 0, running: true, celebrateT: 0
+      }
+      me_ = me
+
+      // Clics sur les boutons de coupe, voix et validation
+      const onClick = (e: MouseEvent) => {
+        const el = e.target as HTMLElement
+        const cutBtn = el.closest<HTMLElement>('.gt-cut3d')
+        if (cutBtn && me.phase === 'cut') {
+          applyCut(me, Number(cutBtn.dataset.n), 0)
+          return
+        }
+        if (el.closest('#gtVoice')) {
+          me.ctx.say(fractionSpeech(me.q.num, me.q.den))
+          return
+        }
+        if (el.closest('#gtServe')) {
+          validateServe(me)
+        }
+      }
+      c.root.addEventListener('click', onClick)
+      cleanups.push(() => c.root.removeEventListener('click', onClick))
+
+      // Gestes tactiles sur le canvas 3D : trancher au doigt (cut) OU taper/glisser une part (serve)
+      const canvas = stage.renderer.domElement
+      const onDown = (e: PointerEvent) => {
+        if (me.drag || me.phase === 'celebrate' || me.phase === 'done') return
+        if (me.phase === 'cut') {
+          const r = canvas.getBoundingClientRect()
+          me.drag = { kind: 'cut', pid: e.pointerId, pts: [{ x: e.clientX - r.left, y: e.clientY - r.top }] }
+          return
+        }
+        if (me.phase === 'serve') {
+          const sl = pickSliceAt(me, e.clientX, e.clientY)
+          if (!sl) return
+          // En mode partage, une part déjà servie reste chez son ami
+          if (me.q.kind === 'partage' && sl.plate >= 0) return
+          me.drag = { kind: 'slice', pid: e.pointerId, slice: sl, x0: e.clientX, y0: e.clientY, moved: 0 }
+          sfx('select', { vol: 0.32, rate: 1.2 })
+        }
+      }
+      const onMove = (e: PointerEvent) => {
+        const d = me.drag
+        if (!d || d.pid !== e.pointerId) return
+        if (d.kind === 'cut') {
+          const r = canvas.getBoundingClientRect()
+          d.pts.push({ x: e.clientX - r.left, y: e.clientY - r.top })
+          if (d.pts.length > 24) d.pts.shift()
+          me.trailEl.setAttribute('points', d.pts.map(p => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' '))
+          return
+        }
+        d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x0, e.clientY - d.y0))
+        if (d.moved > 14) {
+          const p = floorHit(me, e.clientX, e.clientY, 0.78)
+          if (p) {
+            if (me.q.food !== 'chocolat') {
+              p.x -= Math.cos(d.slice.obj.rotation.y) * 0.72 * d.slice.curScale
+              p.z += Math.sin(d.slice.obj.rotation.y) * 0.72 * d.slice.curScale
+            }
+            d.slice.curPos.copy(p)
+            d.slice.obj.position.copy(p)
+            d.slice.flyT = 1
+          }
+        }
+      }
+      const onUp = (e: PointerEvent) => {
+        const d = me.drag
+        if (!d || d.pid !== e.pointerId) return
+        me.drag = null
+        if (d.kind === 'cut') {
+          me.trailEl.setAttribute('points', '')
+          if (d.pts.length < 2) return
+          const first = d.pts[0], last = d.pts[d.pts.length - 1]
+          if (Math.hypot(last.x - first.x, last.y - first.y) < 55) return
+          // Tranche au doigt : progression fluide (1 → 2 → 4 → 6) vers le nombre d'amis, sans pénalité intermédiaire
+          const next = nextSlashCuts(me.cuts, me.q.den)
+          applyCut(me, next, Math.atan2(last.y - first.y, last.x - first.x), true)
+          return
+        }
+        // Part : tap rapide OU dépôt glissé
+        const sl = d.slice
+        if (d.moved <= 18) {
+          // Tap rapide : envoie directement dans l'assiette en attente (ou renvoie sur le plat si déjà servie)
+          if (sl.plate >= 0) {
+            sendSliceToPlate(me, sl, -1)
+          } else if (me.q.kind === 'partage') {
+            const nextEmpty = me.guests.findIndex((_, idx) => !me.slices.some(s => s.plate === idx))
+            if (nextEmpty >= 0) sendSliceToPlate(me, sl, nextEmpty)
+          } else {
+            sendSliceToPlate(me, sl, 0)
+          }
+          return
+        }
+        // Glissé : trouver l'assiette la plus proche du point de lâcher
+        const drop = floorHit(me, e.clientX, e.clientY, 0.14)
+        if (!drop) { sendSliceToPlate(me, sl, sl.plate); return }
+        // Si lâché près du plat → retour sur le plat
+        const dPlatter = Math.hypot(drop.x - me.platterPos.x, drop.z - me.platterPos.z)
+        let bestIdx = -1, bestD = 2.0
+        me.guests.forEach((g, idx) => {
+          if (me.q.kind === 'partage' && me.slices.some(s => s.plate === idx && s !== sl)) return
+          const dist = Math.hypot(drop.x - g.platePos.x, drop.z - g.platePos.z)
+          if (dist < bestD) { bestD = dist; bestIdx = idx }
+        })
+        if (bestIdx >= 0 && bestD < dPlatter) sendSliceToPlate(me, sl, bestIdx)
+        else if (me.q.kind !== 'partage' && drop.x > 0.45) sendSliceToPlate(me, sl, 0)
+        else sendSliceToPlate(me, sl, -1)
+      }
+      canvas.addEventListener('pointerdown', onDown)
+      window.addEventListener('pointermove', onMove)
+      window.addEventListener('pointerup', onUp)
+      window.addEventListener('pointercancel', onUp)
+      cleanups.push(() => {
+        canvas.removeEventListener('pointerdown', onDown)
+        window.removeEventListener('pointermove', onMove)
+        window.removeEventListener('pointerup', onUp)
+        window.removeEventListener('pointercancel', onUp)
+      })
+
+      startRound(me)
+      hideLoader()
+      stage.start(dt => { if (me_ === me && me.running) step(me, dt) })
+
+      if ((window as unknown as { __BOT?: boolean }).__BOT) {
+        ;(window as unknown as { __gt: unknown }).__gt = {
+          get round() { return me.round },
+          get phase() { return me.phase },
+          get busy() { return me.phase === 'celebrate' || me.phase === 'done' },
+          get q() { return me.q },
+          get slices() { return me.slices.length },
+          solve() {
+            if (me.phase === 'celebrate' || me.phase === 'done') return false
+            if (me.phase === 'cut') applyCut(me, me.q.den, 0)
+            if (me.q.kind === 'partage') {
+              me.guests.forEach((_, idx) => {
+                if (me.slices.some(s => s.plate === idx)) return
+                const free = me.slices.find(s => s.plate < 0)
+                if (free) sendSliceToPlate(me, free, idx)
+              })
+            } else {
+              const need = neededSlices(me.q)
+              for (const s of me.slices) if (s.plate >= 0) sendSliceToPlate(me, s, -1)
+              for (let i = 0; i < need && i < me.slices.length; i++) sendSliceToPlate(me, me.slices[i], 0)
+              validateServe(me)
+            }
+            return true
+          }
+        }
+        cleanups.push(() => { delete (window as { __gt?: unknown }).__gt })
+      }
+    })().catch(err => {
+      hideLoader()
+      console.error(err)
+      if (!dead) throw err
+    })
+
+    return () => {
+      if (dead) return
+      dead = true
+      if (me_) {
+        me_.running = false
+        clearRound(me_)
+        me_.fx.dispose()
+        me_.kit.dispose()
+        try { me_.stage.dispose() } catch { /* déjà démonté */ }
+        me_ = null
+      }
+      cleanups.forEach(f => f())
+    }
+  }
+}
diff --git a/src/games/hideseek.ts b/src/games/hideseek.ts
index 3b69036..8c4a5ae 100644
--- a/src/games/hideseek.ts
+++ b/src/games/hideseek.ts
@@ -189,8 +189,10 @@ interface State {
   pan: V3; tgtPan: V3; vPan: V3
   /** Vue de près : les petits détails et l'ombre du soleil sont allumés. */
   close: boolean
-  /** La prochaine ombre de la lampe, vue de loin ; son point sur l'écran (la carte ×4 : il le garde quand la vue bouge). */
-  torchT: number; torchAt: { x: number; y: number } | null
+  /** Mode à deux en équipe : deux lampes torches la nuit, deux touchers indépendants. */
+  duo: boolean
+  /** La prochaine ombre de la lampe, vue de loin ; ses points sur l'écran (la carte ×4). */
+  torchT: number; torchAt: { x: number; y: number } | null; torch2At: { x: number; y: number } | null
   /** Combien peuvent encore se cacher en entier. */
   cacheLeft: number
   fit: { key: string; d: number; ty: number }
@@ -202,6 +204,8 @@ interface State {
   ray: import('three').Raycaster
   glowMat: import('three').SpriteMaterial | null
   torch: { spot: import('three').SpotLight; beam: Mesh; beamMat: import('three').ShaderMaterial; aim: V3; want: V3 } | null
+  /** Seconde lampe torche (nuit + duo), sans ombre supplémentaire pour ménager la tablette. */
+  torch2: { spot: import('three').SpotLight; beam: Mesh; beamMat: import('three').ShaderMaterial; aim: V3; want: V3 } | null
   tray: HTMLElement
   veil: HTMLElement
   wrap: HTMLElement
@@ -782,7 +786,7 @@ function outro(me: State) {
   setMusicIntensity(3)
   ctx.finish({
     title: me.night ? 'Trouvés dans le noir !' : 'Tout le monde est trouvé !',
-    msg: `Tu as retrouvé les ${n} animaux de la ferme`,
+    msg: me.duo ? `Quelle équipe ! Vous avez retrouvé les ${n} animaux de la ferme` : `Tu as retrouvé les ${n} animaux de la ferme`,
     stars, score: n, scoreIcon: PAW, outroMs: 5600
   })
 }
@@ -996,16 +1000,21 @@ function recenter(me: State) {
   me.tgtPan.set(0, 0, 0); me.vPan.set(0, 0, 0); me.tgtZoom = 1; me.tgtElev = BASE_EL
 }
 
-function aimTorch(me: State, x: number, y: number) {
-  if (!me.torch) return
+function aimTorch(me: State, x: number, y: number, slot: 0 | 1 = 0) {
+  const tc = slot === 1 ? me.torch2 : me.torch
+  if (!tc) return
   const r = me.stage.renderer.domElement.getBoundingClientRect()
   const ndc = new me.T.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
-  if (me.big) { me.torchAt = { x: ndc.x, y: ndc.y }; return }
+  if (me.big) {
+    if (slot === 1) me.torch2At = { x: ndc.x, y: ndc.y }
+    else me.torchAt = { x: ndc.x, y: ndc.y }
+    return
+  }
   me.ray.setFromCamera(ndc, me.stage.camera)
   const hit = me.ray.intersectObjects(me.farm.occ, false)[0]
-  if (hit) { me.torch.want.copy(hit.point); return }
+  if (hit) { tc.want.copy(hit.point); return }
   const p = new me.T.Vector3()
-  if (me.ray.ray.intersectPlane(new me.T.Plane(new me.T.Vector3(0, 1, 0), -0.3), p)) me.torch.want.copy(p)
+  if (me.ray.ray.intersectPlane(new me.T.Plane(new me.T.Vector3(0, 1, 0), -0.3), p)) tc.want.copy(p)
 }
 
 function step(me: State, dt: number) {
@@ -1053,6 +1062,7 @@ function step(me: State, dt: number) {
       const k = Math.max(0, Math.min(1, u / 1.5))
       me.farm.party(k)
       if (me.torch) { me.torch.spot.intensity = 90 * (1 - k); me.torch.beamMat.uniforms.opacity.value = 0.2 * (1 - k) }
+      if (me.torch2) { me.torch2.spot.intensity = 75 * (1 - k); me.torch2.beamMat.uniforms.opacity.value = 0.18 * (1 - k) }
     }
   }
   // La ferme tourne : au doigt, avec son élan ; pendant la fête, toute seule
@@ -1076,37 +1086,36 @@ function step(me: State, dt: number) {
   }
   if (me.glowMat) me.glowMat.opacity = 0.7 + Math.sin(t * 2.6) * 0.25
   stepHint(me, dt)
-  const tc = me.torch
-  if (tc) {
+  const updateTorch = (tc: NonNullable<State['torch']>, side: number, at: { x: number; y: number } | null, defX: number, baseInt: number, shadow: boolean) => {
     const cam = me.stage.camera.position
     if (me.big) {
-      // Sur la carte ×4, la vue bouge sans le doigt : la lampe garde son point
-      // de l'écran (au départ, un peu sous le milieu), posé sur le sol
-      me.ray.setFromCamera(new me.T.Vector2(me.torchAt?.x ?? 0, me.torchAt?.y ?? -0.15), me.stage.camera)
+      me.ray.setFromCamera(new me.T.Vector2(at?.x ?? defX, at?.y ?? -0.15), me.stage.camera)
       me.ray.ray.intersectPlane(new me.T.Plane(new me.T.Vector3(0, 1, 0), 0), tc.want)
     }
-    tc.spot.position.set(cam.x + 0.8, cam.y - 3.4, cam.z - 2.2)
+    tc.spot.position.set(cam.x + side * 0.8, cam.y - 3.4, cam.z - 2.2)
     tc.aim.lerp(tc.want, Math.min(1, dt * 10))
     tc.spot.target.position.copy(tc.aim)
     tc.beam.position.copy(tc.spot.position)
     tc.beam.lookAt(tc.aim)
     const L = tc.aim.distanceTo(tc.spot.position)
     if (me.big && me.phase !== 'outro') {
-      // Sur la carte ×4, la lampe porte aussi loin que la vue ; de loin, son
-      // ombre n'est redessinée que trois fois par seconde (elle ne s'y voit pas)
-      tc.spot.intensity = 90 * Math.max(1, L / 13)
-      tc.spot.shadow.autoUpdate = me.close
-      if (!me.close && t > me.torchT) { me.torchT = t + 0.33; tc.spot.shadow.needsUpdate = true }
+      tc.spot.intensity = baseInt * Math.max(1, L / 13)
+      if (shadow) {
+        tc.spot.shadow.autoUpdate = me.close
+        if (!me.close && t > me.torchT) { me.torchT = t + 0.33; tc.spot.shadow.needsUpdate = true }
+      }
     }
     const rr = L * Math.tan(tc.spot.angle) * 0.62
     tc.beam.scale.set(rr, rr, L)
   }
+  if (me.torch) updateTorch(me.torch, 1, me.torchAt, me.torch2 ? 0.32 : 0, 90, true)
+  if (me.torch2) updateTorch(me.torch2, -1, me.torch2At, -0.32, 75, false)
   me.farm.step(dt, t)
   me.fx.update(dt)
 }
 
 export const hideseek: GameDef = {
-  id: 'hideseek', name: 'Cache-Cache', icon: '🙈', sq: 'sq-mint', cat: 'reflexion', music: 'meadow',
+  id: 'hideseek', name: 'Cache-Cache', icon: '🙈', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', duo: true,
   subtitle: 'Fais tourner la ferme et trouve les animaux cachés',
   // La main : faire tourner la ferme d'un glissé, puis toucher une cachette
   // (n'importe laquelle : jamais forcément la bonne)
@@ -1213,43 +1222,47 @@ export const hideseek: GameDef = {
         // La carte ×4 s'ouvre sur l'enclos, puis recule sur toute la ferme quand on cherche
         zoom: big ? 3.2 : 1, tgtZoom: big ? 3.2 : 1, elev: BASE_EL, tgtElev: BASE_EL, introK: 1, fit: { key: '', d: 20, ty: 1 },
         el: BASE_EL, big, maxZoom: big ? 16 : 1.4, pan: new T.Vector3(), tgtPan: new T.Vector3(), vPan: new T.Vector3(),
-        close: false, torchT: 0, torchAt: null,
+        close: false, duo: c.duo, torchT: 0, torchAt: null, torch2At: null,
         cacheLeft: c.byTier(0, 4, 6),
         lastFind: 0, streak: 0,
         penNext: 0, outroBurst: 0,
         fx: particles(stage, 500), shake: camShake(stage), ray: new T.Raycaster(),
-        glowMat, torch: null, tray, veil, wrap: arena, help: $('ccHelp'), hint: null, hintMat
+        glowMat, torch: null, torch2: null, tray, veil, wrap: arena, help: $('ccHelp'), hint: null, hintMat
       }
       // L'enclos se remplit dans l'ordre : chacun sa place
       hiders.forEach(h => { h.pen = h.i })
       me.penNext = 0
       if (night) {
-        // La lampe torche : un cône de lumière qui part du bas de l'écran et suit le doigt
-        const spot = new T.SpotLight(0xFFF0D2, 90, 0, 0.24, 0.55, 1.0)
-        spot.castShadow = true
-        spot.shadow.mapSize.set(1024, 1024)
-        spot.shadow.camera.near = 2; spot.shadow.camera.far = big ? 140 : 45
-        spot.shadow.bias = -0.0008
-        stage.scene.add(spot, spot.target)
-        // Le faisceau : plus dense au cœur qu'aux bords, fondu à ses deux bouts
-        const beamMat = new T.ShaderMaterial({
-          uniforms: { color: { value: new T.Color(0xFFE6B0) }, opacity: { value: 0.2 } },
-          vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ;
-            void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
-              vV = normalize(cameraPosition - wp.xyz); vZ = position.z; gl_Position = projectionMatrix * viewMatrix * wp; }`,
-          fragmentShader: `uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vZ;
-            void main(){ float f = abs(dot(normalize(vN), normalize(vV)));
-              float a = pow(f, 3.0) * smoothstep(0.05, 0.4, vZ) * (1.0 - smoothstep(0.45, 0.9, vZ)) * opacity;
-              gl_FragColor = vec4(color, a); }`,
-          transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
-        })
-        const cone = new T.ConeGeometry(1, 1, 28, 1, true)
-        cone.translate(0, -0.5, 0)
-        cone.rotateX(-Math.PI / 2)
-        const beam = new T.Mesh(cone, beamMat)
-        beam.renderOrder = 3
-        stage.scene.add(beam)
-        me.torch = { spot, beam, beamMat, aim: new T.Vector3(0, 0, 2), want: new T.Vector3(0, 0, 2) }
+        const makeTorch = (lightHex: number, beamHex: number, intensity: number, opacity: number, castShadow: boolean, aimX: number) => {
+          const spot = new T.SpotLight(lightHex, intensity, 0, 0.24, 0.55, 1.0)
+          spot.castShadow = castShadow
+          if (castShadow) {
+            spot.shadow.mapSize.set(1024, 1024)
+            spot.shadow.camera.near = 2; spot.shadow.camera.far = big ? 140 : 45
+            spot.shadow.bias = -0.0008
+          }
+          stage.scene.add(spot, spot.target)
+          const beamMat = new T.ShaderMaterial({
+            uniforms: { color: { value: new T.Color(beamHex) }, opacity: { value: opacity } },
+            vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ;
+              void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
+                vV = normalize(cameraPosition - wp.xyz); vZ = position.z; gl_Position = projectionMatrix * viewMatrix * wp; }`,
+            fragmentShader: `uniform vec3 color; uniform float opacity; varying vec3 vN; varying vec3 vV; varying float vZ;
+              void main(){ float f = abs(dot(normalize(vN), normalize(vV)));
+                float a = pow(f, 3.0) * smoothstep(0.05, 0.4, vZ) * (1.0 - smoothstep(0.45, 0.9, vZ)) * opacity;
+                gl_FragColor = vec4(color, a); }`,
+            transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
+          })
+          const cone = new T.ConeGeometry(1, 1, 28, 1, true)
+          cone.translate(0, -0.5, 0)
+          cone.rotateX(-Math.PI / 2)
+          const beam = new T.Mesh(cone, beamMat)
+          beam.renderOrder = 3
+          stage.scene.add(beam)
+          return { spot, beam, beamMat, aim: new T.Vector3(aimX, 0, 2), want: new T.Vector3(aimX, 0, 2) }
+        }
+        me.torch = makeTorch(0xFFF0D2, 0xFFE6B0, 90, 0.2, true, me.duo ? 2 : 0)
+        if (me.duo) me.torch2 = makeTorch(0xD8F2FF, 0xBFE8FF, 75, 0.18, false, -2)
       }
       cc = me
       hideLoader()
@@ -1266,6 +1279,17 @@ export const hideseek: GameDef = {
       const pts = new Fingers()
       const spin = new Spinner({ max: 3.2, perPx: perWidth(el, 120, 0.36) })
       let tap: { x: number; y: number; t: number; moved: number; multi: boolean } | null = null
+      // En mode duo : suivi individuel par doigt (tap indépendant + attribution des deux lampes torches)
+      const duoTaps = new Map<number, { x: number; y: number; t: number; moved: number }>()
+      const torchIds: [number | null, number | null] = [null, null]
+      const torchSlot = (pid: number): 0 | 1 => {
+        if (!me.torch2) return 0
+        if (torchIds[0] === pid) return 0
+        if (torchIds[1] === pid) return 1
+        if (torchIds[0] === null) { torchIds[0] = pid; return 0 }
+        if (torchIds[1] === null) { torchIds[1] = pid; return 1 }
+        return 0
+      }
       let mode: 'turn' | 'pan' | 'hold' = 'turn'
       /** Deux doigts : leur écart, leur angle, leur milieu et leurs hauteurs au départ du geste, et le geste choisi. */
       let two: { d0: number; a0: number; m: { x: number; y: number }; m0: { x: number; y: number }; ys: number[]; zoom0: number; rot0: number; el0: number; kind: 'pinch' | 'tilt' | null } | null = null
@@ -1283,9 +1307,10 @@ export const hideseek: GameDef = {
         // L'heure de l'événement, pas celle où on le traite : une image lente entre l'appui et le lever ne transforme pas un toucher en appui long
         if (pts.size === 1) { tap = { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, multi: false }; mode = me.big ? 'pan' : 'turn' }
         else if (tap) tap.multi = true
+        if (me.duo) duoTaps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 })
         if (pts.size === 2) startTwo(me.big ? null : 'pinch')
         me.drag = true
-        aimTorch(me, e.clientX, e.clientY)
+        aimTorch(me, e.clientX, e.clientY, torchSlot(e.pointerId))
       }
       const onMove = (e: PointerEvent) => {
         if (cc !== me) return
@@ -1293,7 +1318,9 @@ export const hideseek: GameDef = {
         if (!m) return
         const { dx, dy } = m
         if (tap) tap.moved += Math.abs(dx) + Math.abs(dy)
-        aimTorch(me, e.clientX, e.clientY)
+        const dtap = duoTaps.get(e.pointerId)
+        if (dtap) dtap.moved += Math.abs(dx) + Math.abs(dy)
+        aimTorch(me, e.clientX, e.clientY, torchSlot(e.pointerId))
         if (me.phase !== 'seek') return
         if (pts.size === 1) {
           if (mode === 'hold') return
@@ -1333,15 +1360,27 @@ export const hideseek: GameDef = {
       const onUp = (e: PointerEvent) => {
         if (!pts.has(e.pointerId) || cc !== me) return
         pts.up(e)
+        if (torchIds[0] === e.pointerId) torchIds[0] = null
+        if (torchIds[1] === e.pointerId) torchIds[1] = null
+        const dtap = duoTaps.get(e.pointerId)
+        duoTaps.delete(e.pointerId)
         if (pts.size < 2) two = null
         me.drag = pts.size > 0
-        // Le doigt qui reste après deux doigts ne fait rien (pas de tour ni de glissé surprise)
-        if (pts.size > 0) { spin.hold(me); me.vPan.set(0, 0, 0); mode = 'hold'; return }
+        // À deux : un toucher bref compte même si sa sœur a déjà un doigt sur l'écran
+        if (pts.size > 0) {
+          spin.hold(me); me.vPan.set(0, 0, 0); mode = 'hold'
+          if (me.duo && e.type !== 'pointercancel' && dtap && dtap.moved <= 14 && e.timeStamp - dtap.t <= 650) {
+            onTap(me, e.clientX, e.clientY)
+          }
+          return
+        }
         // Un doigt qui s'est arrêté avant de se lever ne lance rien
         if (spin.still()) { me.vRot = 0; me.vPan.set(0, 0, 0) }
         const t = tap
         tap = null
-        if (e.type === 'pointercancel' || !t || t.multi || t.moved > 14 || e.timeStamp - t.t > 650) return
+        const soloOk = !!(t && !t.multi && t.moved <= 14 && e.timeStamp - t.t <= 650)
+        const duoOk = !!(me.duo && dtap && dtap.moved <= 14 && e.timeStamp - dtap.t <= 650)
+        if (e.type === 'pointercancel' || (!soloOk && !duoOk)) return
         me.vRot = 0; me.vPan.set(0, 0, 0)
         onTap(me, e.clientX, e.clientY)
       }
diff --git a/src/games/index.ts b/src/games/index.ts
index 8241f9c..5a8f992 100644
--- a/src/games/index.ts
+++ b/src/games/index.ts
@@ -1,52 +1,243 @@
-/* @version 2026-11-26 11:23 */
-import type { GameDef } from '../core/types'
-import { memory } from './memory'
-import { intrus } from './intrus'
-import { simonGame } from './simon'
-import { ninja } from './ninja'
-import { letters } from './letters'
-import { coloring } from './coloring'
-import { dressup } from './dressup'
-import { piano } from './piano'
-import { patterns } from './patterns'
-import { clock } from './clock'
-import { potager } from './potager'
-import { mirror } from './mirror'
-import { market } from './market'
-import { maze } from './maze'
-import { taquin } from './taquin'
-import { connect4 } from './connect4'
-import { space } from './space'
-import { geoGame } from './geo'
-import { fireworks } from './fireworks'
-import { icetower } from './icetower'
-import { sentences } from './sentences'
-import { bijoux } from './bijoux'
-import { hideseek } from './hideseek'
-import { parrot } from './parrot'
-import { farmbuild } from './farmbuild'
-import { drawguess } from './drawguess'
-import { cartable } from './cartable'
-import { monuments } from './monuments'
-import { cuisine } from './cuisine'
-import { poterie } from './poterie'
-import { chateau } from './chateau'
-import { aquarium } from './aquarium'
-import { coiffure } from './coiffure'
-import { tracteur } from './tracteur'
-import { geoplan } from './geoplan'
-import { bille } from './bille'
-import { differences } from './differences'
-import { echecs } from './echecs'
-import { courrier } from './courrier'
+/* @version 2026-12-03 17:00 */
+import type { GameDef, GameEntry } from '../core/types'
 
-export const GAMES: GameDef[] = [
+/* Catalogue des jeux (chargés à la demande : seul le jeu ouvert charge son
+   module et son moteur 3D, le bundle d'accueil reste léger sur tablette).
+   Un test (`catalog.test.ts`) vérifie que chaque fiche ici correspond trait
+   pour trait au `GameDef` exporté par son module. */
+
+const BASE = import.meta.env.BASE_URL
+const photo = (id: string) => `${BASE}assets/photos/${id}.jpg`
+const affiche = (name: string) => `${BASE}assets/affiches/${name}.webp`
+
+const memory: GameEntry = {
+  id: 'memory', name: 'Memory', icon: '🃏', sq: 'sq-peach', cat: 'memoire',
+  subtitle: 'Mémorise pendant l\'aperçu, puis retrouve les paires',
+  variants: [
+    { id: 'espace', name: 'Espace', img: photo('nebula') },
+    { id: 'mer', name: 'Mer', img: photo('dolphin') },
+    { id: 'betes', name: 'Petites bêtes', img: photo('ladybug') },
+    { id: 'monde', name: 'Animaux', img: photo('panda') },
+    { id: 'oiseaux', name: 'Oiseaux', img: photo('flamingo') },
+    { id: 'nature', name: 'Nature', img: photo('aurora') },
+    { id: 'gourmand', name: 'Gourmandises', img: photo('macaron') },
+    { id: 'melange', name: 'Tout mélangé', img: affiche('memory-melange') }
+  ],
+  load: () => import('./memory').then(m => m.memory)
+}
+const intrus: GameEntry = {
+  id: 'intrus', name: "L'Intrus", icon: '🔍', sq: 'sq-sun', cat: 'reflexion',
+  subtitle: 'Trouve celui qui ne va pas avec les autres',
+  load: () => import('./intrus').then(m => m.intrus)
+}
+const simonGame: GameEntry = {
+  id: 'simon', name: 'Le Chœur', icon: '🎵', sq: 'sq-sky', cat: 'memoire',
+  subtitle: 'Répète la chanson des animaux de la ferme',
+  load: () => import('./simon').then(m => m.simonGame)
+}
+const ninja: GameEntry = {
+  id: 'ninja', name: 'Ninja Verger', icon: '🥷', sq: 'sq-mint', cat: 'action', music: 'fair', duo: true,
+  subtitle: 'Tranche les fruits d\'un trait de doigt… pas le cactus !',
+  load: () => import('./ninja').then(m => m.ninja)
+}
+const letters: GameEntry = {
+  id: 'letters', name: 'Chasse aux lettres', icon: '🔤', sq: 'sq-mint', cat: 'reflexion',
+  subtitle: 'Retrouve les lettres du mot, dans l\'ordre !',
+  load: () => import('./letters').then(m => m.letters)
+}
+const coloring: GameEntry = {
+  id: 'coloring', name: 'L\'Atelier', icon: '🎨', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
+  subtitle: 'Dessine au doigt, remplis, tamponne',
+  load: () => import('./coloring').then(m => m.coloring)
+}
+const dressup: GameEntry = {
+  id: 'dressup', name: 'Habille-toi', icon: '👗', sq: 'sq-lilac', cat: 'creatif', music: 'meadow', noTier: true,
+  subtitle: 'Compose ton look : robe, coiffure, chapeau…',
+  load: () => import('./dressup').then(m => m.dressup)
+}
+const piano: GameEntry = {
+  id: 'piano', name: 'Petit Piano', icon: '🎹', sq: 'sq-sky', cat: 'creatif', noTier: true,
+  subtitle: 'Joue librement, ou suis les lumières pour jouer une vraie chanson',
+  load: () => import('./piano').then(m => m.piano)
+}
+const patterns: GameEntry = {
+  id: 'patterns', name: 'Suites Logiques', icon: '🔷', sq: 'sq-lilac', cat: 'reflexion',
+  subtitle: 'Regarde le petit train : quel animal monte dans le dernier wagon ?',
+  load: () => import('./patterns').then(m => m.patterns)
+}
+const clock: GameEntry = {
+  id: 'clock', name: 'Quelle heure ?', icon: '🕐', sq: 'sq-sun', cat: 'reflexion',
+  subtitle: 'Découvre, apprends les aiguilles, puis règle l\'horloge toi-même',
+  load: () => import('./clock').then(m => m.clock)
+}
+const potager: GameEntry = {
+  id: 'potager', name: 'Le Potager', icon: '🥕', sq: 'sq-mint', cat: 'reflexion',
+  music: 'meadow', ops: true, who: true, tables: true,
+  subtitle: 'Les tables qui poussent : + − × ÷',
+  load: () => import('./potager').then(m => m.potager)
+}
+const mirror: GameEntry = {
+  id: 'mirror', name: 'Perles Miroir', icon: '🪞', sq: 'sq-lilac', cat: 'reflexion',
+  subtitle: 'Pose les perles pour compléter le reflet, puis le fer les fait fondre !',
+  load: () => import('./mirror').then(m => m.mirror)
+}
+const market: GameEntry = {
+  id: 'market', name: 'Le Marché', icon: '💶', sq: 'sq-peach', cat: 'reflexion',
+  subtitle: 'Découvre les pièces, paye et rends la monnaie !',
+  load: () => import('./market').then(m => m.market)
+}
+const maze: GameEntry = {
+  id: 'maze', name: 'Labyrinthe', icon: '🌀', sq: 'sq-peach', cat: 'reflexion',
+  subtitle: 'Classique, dans le noir… ou sur la glace !',
+  load: () => import('./maze').then(m => m.maze)
+}
+const taquin: GameEntry = {
+  id: 'taquin2', name: 'Puzzle', icon: '🧩', sq: 'sq-sky', cat: 'reflexion', duo: true,
+  subtitle: 'Attrape les pièces et reconstruis l\'image',
+  load: () => import('./taquin').then(m => m.taquin)
+}
+const connect4: GameEntry = {
+  id: 'connect4', name: 'Puissance 4', icon: '🔴', sq: 'sq-sun', cat: 'reflexion',
+  subtitle: 'À deux, chacune son tour, ou seule contre la poule : aligne 4 têtes !',
+  load: () => import('./connect4').then(m => m.connect4)
+}
+const space: GameEntry = {
+  id: 'space', name: 'Voyage dans l\'Espace', icon: '🚀', sq: 'sq-lilac', cat: 'reflexion', music: 'space',
+  subtitle: 'Pilote ta fusée jusqu\'aux vraies planètes du système solaire !',
+  load: () => import('./space').then(m => m.space)
+}
+const geoGame: GameEntry = {
+  id: 'geo', name: 'Le Tour du Monde', icon: '🌍', sq: 'sq-sky', cat: 'reflexion', music: 'space',
+  subtitle: 'Le vrai globe, les vrais pays, et la France avec ses régions et ses villes',
+  load: () => import('./geo').then(m => m.geoGame)
+}
+const fireworks: GameEntry = {
+  id: 'fireworks', name: "Feu d'Artifice", icon: '🎆', sq: 'sq-lilac', cat: 'creatif', music: 'night',
+  subtitle: 'Dessine dans le ciel : ta fusée éclate en forme !',
+  load: () => import('./fireworks').then(m => m.fireworks)
+}
+const icetower: GameEntry = {
+  id: 'icetower', name: 'La Tour de Glace', icon: '🏔', sq: 'sq-sky', cat: 'action', music: 'winter',
+  subtitle: 'Un tap pour lâcher le bloc. Monte le plus haut possible !',
+  load: () => import('./icetower').then(m => m.icetower)
+}
+const sentences: GameEntry = {
+  id: 'sentences', name: 'La Poste aux Phrases', icon: '📮', sq: 'sq-mint', cat: 'reflexion',
+  subtitle: 'Tamponne chaque phrase avec le bon signe !',
+  load: () => import('./sentences').then(m => m.sentences)
+}
+const bijoux: GameEntry = {
+  id: 'bijoux', name: 'Les Bijoux', icon: '📿', sq: 'sq-pink', cat: 'creatif', music: 'palace', noTier: true,
+  subtitle: 'Enfile des perles, ferme le collier, fais des perles à repasser',
+  load: () => import('./bijoux').then(m => m.bijoux)
+}
+const hideseek: GameEntry = {
+  id: 'hideseek', name: 'Cache-Cache', icon: '🙈', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', duo: true,
+  subtitle: 'Fais tourner la ferme et trouve les animaux cachés',
+  load: () => import('./hideseek').then(m => m.hideseek)
+}
+const parrot: GameEntry = {
+  id: 'parrot', name: "L'Animal qui répète", icon: '🦜', sq: 'sq-peach', cat: 'creatif', noTier: true,
+  subtitle: 'Parle-lui : il répète avec sa voix rigolote',
+  load: () => import('./parrot').then(m => m.parrot)
+}
+const farmbuild: GameEntry = {
+  id: 'farmbuild', name: 'La Ferme à construire', icon: '🏡', sq: 'sq-mint', cat: 'creatif', noTier: true,
+  subtitle: 'Construis ta ferme et fais-y vivre les animaux',
+  load: () => import('./farmbuild').then(m => m.farmbuild)
+}
+const drawguess: GameEntry = {
+  id: 'drawguess', name: 'Devine mon dessin', icon: '🖍️', sq: 'sq-sun', cat: 'reflexion', music: 'meadow',
+  subtitle: 'Dessine, et le chat de la ferme devine ce que c\'est',
+  load: () => import('./drawguess').then(m => m.drawguess)
+}
+const cartable: GameEntry = {
+  id: 'cartable', name: 'Mon cartable', icon: '🎒', sq: 'sq-sky', cat: 'creatif', noTier: true,
+  subtitle: 'Fais-toi le plus beau cartable de l’école',
+  load: () => import('./cartable').then(m => m.cartable)
+}
+const monuments: GameEntry = {
+  id: 'monuments', name: 'Les Monuments', icon: '🗼', sq: 'sq-sky', cat: 'creatif', noTier: true,
+  subtitle: 'Construis les monuments du monde, et fais-les briller',
+  load: () => import('./monuments').then(m => m.monuments)
+}
+const cuisine: GameEntry = {
+  id: 'cuisine', name: 'La Cuisine', icon: '🍳', sq: 'sq-peach', cat: 'creatif', music: 'kitchen', noTier: true,
+  subtitle: 'Une pizza ou un gâteau : prépare-le, décore-le… et mange-le !',
+  variants: [
+    { id: 'pizza', name: 'Pizza', img: affiche('cuisine-pizza') },
+    { id: 'gateau', name: 'Gâteau', img: affiche('cuisine-gateau') }
+  ],
+  load: () => import('./cuisine').then(m => m.cuisine)
+}
+const poterie: GameEntry = {
+  id: 'poterie', name: 'La Poterie', icon: '🏺', sq: 'sq-peach', cat: 'creatif', noTier: true,
+  subtitle: 'Tourne, peins et cuis ton pot',
+  load: () => import('./poterie').then(m => m.poterie)
+}
+const chateau: GameEntry = {
+  id: 'chateau', name: 'Le Château de sable', icon: '🏰', sq: 'sq-sun', cat: 'creatif', noTier: true,
+  subtitle: 'Moules, pelle et douves : à toi la plage',
+  load: () => import('./chateau').then(m => m.chateau)
+}
+const aquarium: GameEntry = {
+  id: 'aquarium', name: 'L’Aquarium', icon: '🐠', sq: 'sq-sky', cat: 'creatif', noTier: true,
+  subtitle: 'Dessine un poisson : il nage dans ton aquarium',
+  load: () => import('./aquarium').then(m => m.aquarium)
+}
+const coiffure: GameEntry = {
+  id: 'coiffure', name: 'Le Salon de coiffure', icon: '💇', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
+  subtitle: 'Coiffe-la : queue de cheval, couettes ou tresse',
+  load: () => import('./coiffure').then(m => m.coiffure)
+}
+const tracteur: GameEntry = {
+  id: 'tracteur', name: 'Le Tracteur', icon: '🚜', sq: 'sq-mint', cat: 'reflexion', music: 'meadow',
+  subtitle: 'Programme le tracteur pour aller chercher les animaux',
+  load: () => import('./tracteur').then(m => m.tracteur)
+}
+const geoplan: GameEntry = {
+  id: 'geoplan', name: 'Le Géoplan', icon: '📐', sq: 'sq-lilac', cat: 'reflexion',
+  subtitle: 'Tends les élastiques pour refaire la figure',
+  load: () => import('./geoplan').then(m => m.geoplan)
+}
+const bille: GameEntry = {
+  id: 'bille', name: 'Le Labyrinthe à bille', icon: '🎱', sq: 'sq-peach', cat: 'action',
+  subtitle: 'Penche la tablette pour mener la bille au trou doré',
+  load: () => import('./bille').then(m => m.bille)
+}
+const differences: GameEntry = {
+  id: 'differences', name: 'Le Jeu des différences', icon: '🔍', sq: 'sq-mint', cat: 'reflexion', music: 'meadow',
+  subtitle: 'Trouve ce qui change d\'une ferme à l\'autre',
+  load: () => import('./differences').then(m => m.differences)
+}
+const echecs: GameEntry = {
+  id: 'echecs', name: 'Les Échecs', icon: '♟️', sq: 'sq-peach', cat: 'reflexion', duo: true,
+  subtitle: 'Apprends où vont les pièces et comment elles bougent',
+  load: () => import('./echecs').then(m => m.echecs)
+}
+const courrier: GameEntry = {
+  id: 'courrier', name: 'Le Courrier', icon: '✉️', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
+  subtitle: 'Écris une lettre à ta sœur et poste-la dans sa boîte',
+  load: () => import('./courrier').then(m => m.courrier)
+}
+const gouter: GameEntry = {
+  id: 'gouter', name: 'Le Goûter', icon: '🥧', sq: 'sq-peach', cat: 'reflexion', music: 'meadow',
+  subtitle: 'Coupe en parts égales et sers la bonne fraction !',
+  load: () => import('./gouter').then(m => m.gouter)
+}
+const dominos: GameEntry = {
+  id: 'dominos', name: 'Cascade de Dominos', icon: '🁢', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
+  subtitle: 'Trace un chemin de dominos et lance la cascade !',
+  load: () => import('./dominos').then(m => m.dominos)
+}
+
+export const GAMES: GameEntry[] = [
   icetower, ninja, hideseek, drawguess, maze, taquin, memory, simonGame,
   connect4,
   clock, potager, market, intrus, geoGame, space, patterns, mirror, letters, sentences,
   dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
   poterie, chateau, aquarium, coiffure, tracteur, geoplan, echecs, courrier,
-  bille, differences
+  bille, differences, gouter, dominos
 ]
 
 /* L'accueil est découpé en trois univers. Chaque jeu vit dans
@@ -69,9 +260,9 @@ export const GAMES: GameDef[] = [
    ARCHIVÉS (« archive, ne supprime pas », 25/11 : les filles n'aiment pas) :
    le Flipper (`pinball`) et 1, 2, 3… Soleil ! (`soleil`). Tout est gardé
    (jeu, physique, tests, vignette, affiche, bot) et toujours compilé ; seuls
-   l'import et leurs deux lignes ici (GAMES et WORLDS) manquent. Pour en
+   leur fiche et leurs deux lignes ici (GAMES et WORLDS) manquent. Pour en
    ressortir un : les remettre, et l'ôter d'`ARCHIVED` dans scripts/play.mjs. */
-export const WORLDS: { id: string; label: string; icon: string; games: GameDef[] }[] = [
+export const WORLDS: { id: string; label: string; icon: string; games: GameEntry[] }[] = [
   {
     id: 'jouer', label: 'Jouer', icon: '⚡',
     games: [
@@ -82,21 +273,38 @@ export const WORLDS: { id: string; label: string; icon: string; games: GameDef[]
   },
   {
     id: 'apprendre', label: 'Apprendre', icon: '📚',
-    games: [clock, potager, market, intrus, geoGame, space, patterns, letters, sentences, tracteur, geoplan, echecs]
+    games: [clock, potager, gouter, market, intrus, geoGame, space, patterns, letters, sentences, tracteur, geoplan, echecs]
   },
   {
     id: 'creer', label: 'Créer', icon: '🎨',
     games: [
       dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
-      poterie, chateau, aquarium, coiffure, courrier
+      poterie, chateau, aquarium, coiffure, courrier, dominos
     ]
   }
 ]
 
-export function gameById(id: string): GameDef | undefined {
+export function gameById(id: string): GameEntry | undefined {
   return GAMES.find(g => g.id === id)
 }
 
+/** Cache des modules déjà chargés (évide en cas d'échec pour permettre Réessayer). */
+const loaded = new Map<string, Promise<GameDef>>()
+export function loadGame(entry: GameEntry): Promise<GameDef> {
+  let p = loaded.get(entry.id)
+  if (!p) {
+    p = entry.load().catch(err => { loaded.delete(entry.id); throw err })
+    loaded.set(entry.id, p)
+  }
+  return p
+}
+
+/** Précharge le module dès le tap sur la tuile (pendant l'animation d'ouverture). */
+export function preloadGame(id: string) {
+  const g = gameById(id)
+  if (g) void loadGame(g).catch(() => { /* sera retenté par GameHost */ })
+}
+
 // Garde-fou (dev) : chaque jeu doit vivre dans exactement un univers
 if (import.meta.env.DEV) {
   const seen = new Map<string, number>()
diff --git a/src/games/jigsaw.ts b/src/games/jigsaw.ts
index 7755052..2cca282 100644
--- a/src/games/jigsaw.ts
+++ b/src/games/jigsaw.ts
@@ -317,15 +317,21 @@ export function mountJigsaw(ctx: GameContext, holder: HTMLElement, first: Promis
     const vw = m.view
     const put: { x: number; z: number }[] = []
     const order = m.pieces.slice().sort(() => Math.random() - 0.5)
-    for (const p of order) {
+    for (let idx = 0; idx < order.length; idx++) {
+      const p = order[idx]
+      // À deux : moitié des pièces à gauche, moitié à droite pour que les deux sœurs piochent sans se gêner
+      const side = ctx.duo ? (idx % 2 === 0 ? -1 : 1) : 0
+      const xMin = side < 0 ? vw.minX : side > 0 ? exX : vw.minX
+      const xMax = side < 0 ? -exX : side > 0 ? vw.maxX : vw.maxX
       let at: { x: number; z: number } | null = null
       for (let sep = 1.4; sep >= 0.6 && !at; sep -= 0.1) {
         for (let t = 0; t < 140 && !at; t++) {
-          const x = vw.minX + Math.random() * (vw.maxX - vw.minX), z = vw.minZ + Math.random() * (vw.maxZ - vw.minZ)
+          const x = xMin < xMax ? xMin + Math.random() * (xMax - xMin) : vw.minX + Math.random() * (vw.maxX - vw.minX)
+          const z = vw.minZ + Math.random() * (vw.maxZ - vw.minZ)
           if (ok(x, z) && put.every(q => Math.hypot(q.x - x, q.z - z) >= sep * m.s)) at = { x, z }
         }
       }
-      at ??= { x: (Math.random() < 0.5 ? -1 : 1) * (exX + m.s * 0.2), z: (Math.random() - 0.5) * BH }
+      at ??= { x: (side || (Math.random() < 0.5 ? -1 : 1)) * (exX + m.s * 0.2), z: (Math.random() - 0.5) * BH }
       put.push(at)
       p.goal.x = p.x = at.x
       p.goal.z = p.z = at.z
@@ -474,7 +480,7 @@ export function mountJigsaw(ctx: GameContext, holder: HTMLElement, first: Promis
     ;[523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone(f, 0.28, 'sine', 0.09, 0.35 + k * 0.12))
     ctx.finish({
       title: 'Puzzle terminé !',
-      msg: `Tu as posé les ${m.n} pièces`,
+      msg: ctx.duo ? `Bravo à toutes les deux : les ${m.n} pièces sont posées !` : `Tu as posé les ${m.n} pièces`,
       stars: 3,
       score: m.n,
       scoreIcon: ICON.piece,
diff --git a/src/games/mirror.ts b/src/games/mirror.ts
index 57fb743..eccfbea 100644
--- a/src/games/mirror.ts
+++ b/src/games/mirror.ts
@@ -73,6 +73,9 @@ interface State {
   hard: boolean
   /** Les perles montrées fausses par la dernière validation (elles clignotent). */
   flagged: Set<number>
+  /** Rendu à la demande : on redessine plein régime tant que quelque chose bouge. */
+  draw: boolean
+  shadowDirty: boolean
 }
 
 let me_: State | null = null
@@ -181,6 +184,8 @@ function selectColor(me: State, id: ColorId, sound = true) {
     p.btn.classList.toggle('sel', on)
   }
   if (sound) sfx('click', { vol: 0.4 })
+  me.draw = true
+  me.shadowDirty = true
 }
 
 /* ---------- Une manche ---------- */
@@ -239,7 +244,10 @@ function startRound(me: State) {
   const spots = potSpots(rd.pots.length)
   rd.pots.forEach((id, k) => {
     const [x, z] = spots[k]
-    const pot = beadPot(T, hex(id), { radius: POT_R, bead: me.pitch * 0.92 })
+    const pot = beadPot(T, hex(id), {
+      radius: POT_R, bead: me.pitch * 0.92,
+      count: rd.pots.length > 3 ? 38 : 48, calm: true, detail: rd.pots.length > 3 ? 'tiny' : 'lite'
+    })
     pot.group.position.set(x, 0, z)
     pot.group.rotation.y = Math.random() * 6.28
     st.scene.add(pot.group)
@@ -260,6 +268,8 @@ function startRound(me: State) {
   paintDots(me)
   me.phase = 'intro'
   me.pt = 0
+  me.draw = true
+  me.shadowDirty = true
 }
 
 /** Pose ou retire la perle d'une case du côté à compléter. */
@@ -271,12 +281,14 @@ function touchCell(me: State, c: number, r: number, erase: boolean) {
     me.state[i] = null
     me.flagged.delete(i)
     board.take(c, r)
+    me.draw = me.shadowDirty = true
     sfx('pluck', { vol: 0.35, rate: 1.5 })
     return
   }
   if (me.state[i]) return
   me.state[i] = me.color
   board.put(c, r, hex(me.color), { drop: 2.4 })
+  me.draw = me.shadowDirty = true
   // À la flamme, rien ne trahit une perle fausse avant la validation
   if (me.color !== wantAt(me.rd, c, r) && !me.hard) {
     // Pas de sanction : elle se pose, elle clignote, on la retire d'un toucher
@@ -481,7 +493,7 @@ export const mirror: GameDef = {
       root: c.root, running: true, rounds, round: 0, rd: rounds[0], mistakes: 0, phase: 'load', pt: 0,
       state: [], color: rounds[0].pots[0], stage: null, T: null, fx: null, board: null, threads: [], pots: [],
       iron: null, strokes: new Map(), ray: null, pitch: 1, fly: null,
-      hard: c.tier === 'exp', flagged: new Set()
+      hard: c.tier === 'exp', flagged: new Set(), draw: true, shadowDirty: true
     }
     me_ = me
     paintDots(me)
@@ -550,7 +562,22 @@ export const mirror: GameDef = {
           me.board?.dispose()
         }
       })
-      stage.onResize = () => { frame(me); placePots(me) }
+      stage.onResize = () => { frame(me); placePots(me); me.draw = true }
+      // Ombres et rendu à la demande : au repos (réflexion), ~10 FPS sans passe d'ombre
+      stage.renderer.shadowMap.autoUpdate = false
+      let lastDraw = 0
+      stage.render = () => {
+        const now = performance.now()
+        const active = me.phase !== 'play' || !!me.board?.busy || me.pots.some(p => p.pot.moving)
+        if (active || me.shadowDirty) {
+          stage.renderer.shadowMap.needsUpdate = true
+          me.shadowDirty = false
+        }
+        if (!me.draw && !active && now - lastDraw < 100) return
+        stage.renderer.render(stage.scene, stage.camera)
+        lastDraw = now
+        me.draw = false
+      }
       hideLoader()
       startRound(me)
       stage.start(dt => { if (me_ === me && me.running) step(me, dt) })
diff --git a/src/games/taquin.ts b/src/games/taquin.ts
index 89c9f97..df0588d 100644
--- a/src/games/taquin.ts
+++ b/src/games/taquin.ts
@@ -287,7 +287,9 @@ function finish(me: State) {
   const stars = me.moves <= me.par * 1.8 ? 3 : me.moves <= me.par * 3.2 ? 2 : 1
   ctx.finish({
     title: kind === 'image' ? 'Image reconstituée !' : 'Nombres remis en ordre !',
-    msg: `Tu as réussi en ${me.moves} coup${me.moves > 1 ? 's' : ''}`,
+    msg: ctx.duo
+      ? `Bravo à toutes les deux : réussi en ${me.moves} coup${me.moves > 1 ? 's' : ''} !`
+      : `Tu as réussi en ${me.moves} coup${me.moves > 1 ? 's' : ''}`,
     stars
   })
 }
@@ -363,7 +365,7 @@ function build(img: string) {
    Le jeu
    ===================================================================== */
 export const taquin: GameDef = {
-  id: 'taquin2', name: 'Puzzle', icon: '🧩', sq: 'sq-sky', cat: 'reflexion',
+  id: 'taquin2', name: 'Puzzle', icon: '🧩', sq: 'sq-sky', cat: 'reflexion', duo: true,
   subtitle: 'Attrape les pièces et reconstruis l\'image',
   hand: () => {
     const shell = sh
diff --git a/src/main.tsx b/src/main.tsx
index 8491c3d..1ca3261 100644
--- a/src/main.tsx
+++ b/src/main.tsx
@@ -29,5 +29,8 @@ updateSW = registerSW({
 new MutationObserver(applyUpdate).observe(document.body, { attributes: true, attributeFilter: ['class'] })
 
 ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
+// Protège IndexedDB (dessins de l'Atelier, brouillons du Courrier) et le cache
+// d'images contre l'éviction automatique d'Android lorsque le disque se remplit.
+void navigator.storage?.persist?.().catch(() => { /* refusé : sans incidence */ })
 // `?fps` dans l'adresse : compteur d'images pour régler la 3D sur la tablette
 startFpsProbe()
diff --git a/src/styles/global.css b/src/styles/global.css
index 2064840..f0dac7a 100644
--- a/src/styles/global.css
+++ b/src/styles/global.css
@@ -145,17 +145,20 @@ body.ingame .hm-meadow{display:none;}
 .hm-grid.n9:has(.gc-poster),.hm-grid.n10:has(.gc-poster){grid-template-columns:repeat(5,minmax(0,clamp(130px,16.3vw,210px)));gap:clamp(10px,1.3vw,16px);}
 /* Onze ou douze jeux (Jouer, 11/10) : six colonnes, toujours deux rangées sans défilement */
 .hm-grid.n11:has(.gc-poster),.hm-grid.n12:has(.gc-poster){grid-template-columns:repeat(6,minmax(0,clamp(112px,14vw,185px)));gap:clamp(8px,1.1vw,14px);}
+/* Treize à seize jeux (Créer : 15 jeux) : cinq ou six colonnes compactes, trois rangées sur un écran tablette */
+.hm-grid.n13:has(.gc-poster),.hm-grid.n14:has(.gc-poster),.hm-grid.n15:has(.gc-poster){grid-template-columns:repeat(5,minmax(0,clamp(112px,14.2vw,185px)));gap:clamp(6px,.9vw,12px);}
+.hm-grid.n16:has(.gc-poster){grid-template-columns:repeat(6,minmax(0,clamp(104px,13vw,175px)));gap:clamp(6px,.85vw,11px);}
+.hm-grid.n13 .gc.gc-poster .nm,.hm-grid.n14 .gc.gc-poster .nm,.hm-grid.n15 .gc.gc-poster .nm,.hm-grid.n16 .gc.gc-poster .nm{font-size:clamp(12px,2vmin,16px);}
 .hm-grid.n5:has(.gc-poster),.hm-grid.n6:has(.gc-poster){grid-template-columns:repeat(3,minmax(0,clamp(180px,23.5vw,300px)));gap:clamp(10px,1.3vw,16px);}
 @media(max-width:640px){.hm-grid:has(.gc-poster){grid-template-columns:repeat(2,1fr) !important;}}
-/* La vignette touchée grandit jusqu'à remplir l'écran (23/09) */
-.gc-zoom{position:fixed;z-index:50;border-radius:18px;display:grid;place-items:center;pointer-events:none;
-  transition:left .38s cubic-bezier(.6,0,.3,1),top .38s cubic-bezier(.6,0,.3,1),width .38s cubic-bezier(.6,0,.3,1),
-  height .38s cubic-bezier(.6,0,.3,1),border-radius .38s ease,opacity .45s ease;}
-.gc-zoom.go{left:0 !important;top:0 !important;width:100vw !important;height:100vh !important;border-radius:0;}
-.gc-zoom.out{opacity:0;}
-.gc-zoom-badge{display:grid;place-items:center;width:44px;height:44px;transition:transform .38s cubic-bezier(.6,0,.3,1);}
+/* La vignette touchée grandit jusqu'à remplir l'écran (échelle uniforme 100 % GPU : 0 déformation, 0 reflow) */
+.gc-zoom{position:fixed;inset:0;z-index:50;display:grid;place-items:center;pointer-events:none;
+  transform-origin:50% 50%;will-change:transform,opacity;
+  transition:transform .28s cubic-bezier(.22,1,.36,1),opacity .26s ease;}
+.gc-zoom.go{transform:translate3d(0,0,0) scale(1) !important;opacity:1 !important;}
+.gc-zoom.out{opacity:0 !important;}
+.gc-zoom-badge{display:grid;place-items:center;width:160px;height:160px;}
 .gc-zoom-badge svg{width:100%;height:100%;}
-.gc-zoom.go .gc-zoom-badge{transform:scale(4);}
 .sq-pink{background:#FFE3E0;}.sq-mint{background:#DDF5E4;}.sq-sky{background:#DDEFFC;}
 .sq-sun{background:#FFF0CC;}.sq-lilac{background:#EDE3FD;}.sq-peach{background:#FFE8D6;}
 
@@ -1288,13 +1291,13 @@ body.playing #cpCanvas{max-height:calc(100vh - 160px);}
    ============================================================ */
 
 /* ============================================================
-   JUICE — transition en iris
+   JUICE — transition d'entrée 100 % GPU (opacité + échelle, sans box-shadow géant)
    ============================================================ */
-.jc-iris{position:fixed;left:50%;top:44%;width:0;height:0;border-radius:50%;z-index:30;
-  pointer-events:none;transform:translate(-50%,-50%);
-  box-shadow:0 0 0 260vmax var(--paper);
-  transition-property:width,height;transition-timing-function:cubic-bezier(.4,0,.2,1);}
-.jc-iris.open{width:280vmax;height:280vmax;}
+.jc-iris{position:fixed;inset:0;z-index:30;pointer-events:none;
+  background:radial-gradient(circle at 50% 44%,rgba(255,249,240,.65) 0%,var(--paper) 62%);
+  opacity:1;transform:scale(1);will-change:opacity,transform;
+  transition-property:opacity,transform;transition-timing-function:cubic-bezier(.22,1,.36,1);}
+.jc-iris.open{opacity:0;transform:scale(1.08);}
 
 /* ============================================================
    MINUTEUR PARENTAL (⏳ + écran de pause + question de grand)
@@ -1336,6 +1339,49 @@ body.playing #cpCanvas{max-height:calc(100vh - 160px);}
 .pt-parentbtn:active{transform:scale(.93);}
 .pt-lock-modal{animation:enter .3s var(--spring);}
 
+/* Coin parent (derrière question de grand) */
+.modal.pc-modal{width:min(820px,94vw);max-width:none;max-height:88vh;padding:18px 20px;text-align:left;display:flex;flex-direction:column;overflow:hidden;}
+.pc-wrap{display:flex;flex-direction:column;gap:12px;min-height:0;overflow:hidden;}
+.pc-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
+.pc-head h2{margin:0;font-size:20px;margin-right:auto;}
+.pc-tabs{display:flex;gap:6px;}
+.pc-tabs button,.pc-pills button{border:2px solid #E8DFD3;background:#FFF9F0;color:var(--ink);border-radius:999px;padding:6px 14px;font:700 13px 'Baloo 2';cursor:pointer;}
+.pc-tabs button.sel,.pc-pills button.sel{background:var(--c,#FF7B6B);border-color:var(--c,#FF7B6B);color:#fff;}
+.pc-close{border:none;background:#F3ECE2;color:var(--ink);width:34px;height:34px;border-radius:50%;font-weight:700;cursor:pointer;}
+.pc-body{overflow-y:auto;display:flex;flex-direction:column;gap:14px;padding-right:4px;}
+.pc-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
+.pc-pills{display:flex;gap:5px;}
+.pc-meta{font-size:13px;color:var(--muted);margin-left:auto;}
+.pc-potager{display:grid;grid-template-columns:minmax(0,1fr) 210px;gap:14px;align-items:start;}
+.pc-grid{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));gap:3px;font:700 11px/1 'Baloo 2';}
+.pc-row-frag{display:contents;}
+.pc-hdr{display:grid;place-items:center;height:24px;color:var(--muted);}
+.pc-cell{display:grid;place-items:center;height:24px;border-radius:6px;font-size:11px;}
+.pc-cell.s-unseen,.pc-legend i.s-unseen{background:#F1EAE0;color:#A69788;}
+.pc-cell.s-hard,.pc-legend i.s-hard{background:#FFD6D2;color:#A12722;}
+.pc-cell.s-work,.pc-legend i.s-work{background:#FFF0B8;color:#8A6200;}
+.pc-cell.s-known,.pc-legend i.s-known{background:#CBEFD3;color:#1D6A35;}
+.pc-cell.s-heart,.pc-legend i.s-heart{background:#4FB86D;color:#fff;}
+.pc-side{display:flex;flex-direction:column;gap:12px;}
+.pc-legend{display:flex;flex-wrap:wrap;gap:6px 10px;font-size:12px;color:var(--muted);}
+.pc-legend span{display:inline-flex;align-items:center;gap:4px;}
+.pc-legend i{display:inline-block;width:12px;height:12px;border-radius:4px;}
+.pc-hard b,.pc-others b,.pc-col b{display:block;font-size:13px;margin-bottom:6px;}
+.pc-chips{display:flex;flex-wrap:wrap;gap:5px;}
+.pc-chip{background:#FFE3E0;color:#A12722;padding:3px 9px;border-radius:999px;font:700 12px 'Baloo 2';}
+.pc-empty{margin:0;font-size:13px;color:var(--muted);}
+.pc-olist{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:6px;}
+.pc-oitem,.pc-uitem{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:#FAF4EB;font-size:13px;}
+.pc-oitem b,.pc-uitem b{margin:0;font-size:12px;color:#5C4A3B;}
+.pc-uitem i{font-style:normal;font-weight:500;color:var(--muted);margin-left:4px;}
+.pc-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
+.pc-ulist,.pc-never{display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto;}
+.pc-ngrp{padding:8px 10px;border-radius:10px;background:#FAF4EB;font-size:12px;line-height:1.45;}
+.pc-ngrp em{display:block;font-style:normal;font-weight:700;color:var(--ink);margin-bottom:2px;}
+.pc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:6px;border-top:1px solid #EFE6DA;}
+.pc-reset{padding:8px 14px;font-size:13px;}
+@media(max-width:680px){.pc-potager,.pc-cols{grid-template-columns:1fr;}}
+
 /* ============================================================
    LA CHENILLE / FEU D'ARTIFICE
    ============================================================ */
@@ -2312,6 +2358,12 @@ body.playing .po-card{max-width:880px;}
 .ec-scene{position:absolute;inset:0;}
 .ec-scene canvas{display:block;width:100%;height:100%;}
 .ec-dots{position:absolute;top:18px;left:50%;transform:translateX(-50%);z-index:3;}
+.ec-matchbar{position:absolute;top:14px;left:50%;transform:translateX(-50%);z-index:4;display:flex;align-items:center;gap:14px;}
+.ec-turn{padding:8px 20px;border-radius:999px;font:800 17px/1 'Baloo 2';box-shadow:var(--e1);border:3px solid #fff;transition:background .25s,color .25s;}
+.ec-turn.w{background:#FFFDF7;color:#45362A;}
+.ec-turn.b{background:#3A2618;color:#FFF5E6;}
+.ec-btn{font-size:22px;font-weight:800;color:#45362A;}
+.ec-btn:disabled{opacity:.38;pointer-events:none;}
 .gp-arena{position:relative;padding:0;overflow:hidden;background:#E6D5BE;touch-action:none;}
 .gp-arena [hidden]{display:none !important;}
 .gp-scene{position:absolute;inset:0;}
@@ -2394,8 +2446,8 @@ body.playing .po-card{max-width:880px;}
 .cf-wrap [hidden]{display:none !important;}
 .cf-me{right:18px;top:84px;}
 /* Les trois coiffures, en vraies images, sous la barre de jeu */
-.cf-coifs{position:absolute;left:16px;top:84px;z-index:6;display:flex;flex-direction:column;gap:10px;transition:opacity .3s;}
-.cf-coif{width:clamp(70px,7.4vw,104px);height:clamp(70px,7.4vw,104px);border-radius:50%;border:4px solid #fff;padding:0;overflow:hidden;
+.cf-coifs{position:absolute;left:16px;top:84px;z-index:6;display:flex;flex-direction:column;gap:8px;transition:opacity .3s;}
+.cf-coif{width:clamp(64px,6.8vw,92px);height:clamp(64px,6.8vw,92px);border-radius:50%;border:4px solid #fff;padding:0;overflow:hidden;
   background:#F6E7DA;box-shadow:var(--e2);cursor:pointer;transition:transform .2s var(--spring);touch-action:manipulation;}
 .cf-coif img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;}
 .cf-coif:active{transform:scale(.92);}
@@ -2420,21 +2472,39 @@ body.playing .po-card{max-width:880px;}
 .cf-pas i{width:15px;height:15px;border-radius:50%;background:rgba(69,54,42,.15);border:2px solid rgba(69,54,42,.25);}
 .cf-pas i.on{background:var(--lagoon);border-color:var(--lagoon);}
 .cf-pas i.cur{border-color:#F0A03C;background:#fff;transform:scale(1.25);}
-/* L'élastique à faire glisser ; « Fini », à la même place, une fois coiffée */
-.cf-tray,.cf-fin{position:absolute;right:clamp(24px,4vw,64px);top:46%;z-index:6;}
+/* L'élastique à faire glisser ; « Fini », à la même place, une fois coiffée ou en salon libre */
+.cf-tray,.cf-fin{position:absolute;right:clamp(24px,4vw,64px);top:46%;z-index:6;transition:top .25s ease;}
+.cf-wrap[data-mirror="1"] .cf-tray,.cf-wrap[data-mirror="1"] .cf-fin{top:60%;}
 .cf-wrap:not([data-k="elastique"]) .cf-tray{display:none;}
-.cf-wrap:not([data-phase="finie"]) .cf-fin{display:none;}
+.cf-wrap:not([data-phase="finie"]):not([data-free-done="1"]) .cf-fin{display:none;}
 .cf-noeud{width:clamp(96px,10vw,140px);height:clamp(96px,10vw,140px);border-radius:50%;border:none;padding:12px;background:#FFFDF6;box-shadow:var(--e2);
   cursor:grab;touch-action:none;animation:cfAppel 1.2s ease-in-out infinite;}
 .cf-noeud img,.cf-vol img{display:block;width:100%;height:100%;pointer-events:none;}
-.cf-noeud.pris{animation:none;}
-.cf-noeud.pris img{opacity:.25;}
-.cf-vol{position:absolute;z-index:7;width:clamp(96px,10vw,140px);height:clamp(96px,10vw,140px);transform:translate(-50%,-50%);pointer-events:none;}
+.cf-noeud.pris,.cf-pin.pris{animation:none;}
+.cf-noeud.pris img,.cf-pin.pris svg{opacity:.25;}
+.cf-vol{position:absolute;z-index:7;width:clamp(96px,10vw,140px);height:clamp(96px,10vw,140px);transform:translate(-50%,-50%);pointer-events:none;display:grid;place-items:center;}
+.cf-vol.cf-vol-pin{width:64px;height:64px;}
+.cf-vol.cf-vol-pin svg{width:54px;height:54px;filter:drop-shadow(0 4px 8px rgba(69,54,42,.3));}
+/* Bouton Miroir (retourne la tête sans double rendu GPU) */
+.cf-mirror-btn{position:absolute;right:98px;top:84px;z-index:6;}
+.cf-mirror-btn .sn-tool{width:56px;height:56px;background:rgba(255,253,246,.92);border:3px solid #fff;}
+.cf-mirror-btn .sn-tool.sel{border-color:var(--mango);background:#FFF4E0;}
+/* Bouton Salon libre + réglette des 4 barrettes (tap ou glissé) */
+.cf-libre-btn{display:grid;place-items:center;background:#FFFDF6;}
+.cf-libre-btn svg{width:82%;height:82%;pointer-events:none;}
+.cf-pins{position:absolute;left:16px;bottom:16px;z-index:6;display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:24px;
+  background:rgba(255,253,246,.8);backdrop-filter:blur(6px);box-shadow:var(--e1);transition:opacity .25s;}
+.cf-wrap[data-phase="fait"] .cf-pins,.cf-wrap[data-phase="fin"] .cf-pins{opacity:0;pointer-events:none;}
+.cf-pin,.cf-pin-undo{width:clamp(46px,4.8vw,58px);height:clamp(46px,4.8vw,58px);border-radius:50%;border:3px solid #fff;background:#FFFDF6;
+  display:grid;place-items:center;padding:0;box-shadow:var(--e1);cursor:grab;touch-action:none;transition:transform .18s var(--spring);}
+.cf-pin:active,.cf-pin-undo:active{transform:scale(.9);}
+.cf-pin:disabled{opacity:.4;cursor:default;}
+.cf-pin-undo{background:#FFF2D6;cursor:pointer;touch-action:manipulation;}
 .cf-fin .sn-tool{width:clamp(84px,8.600vw,118px);height:clamp(84px,8.600vw,118px);background:#FFF4E0;animation:cfAppel 1.4s ease-in-out infinite;}
 .cf-fin .sn-tool svg{width:72%;height:72%;}
 .cf-fin .tool-cap{font-size:16px;padding:4px 14px;}
 .cf-wrap[data-who=""]>:not(.mine-who):not(canvas){display:none;}
-.cf-wrap[data-phase="fin"] .cf-coifs,.cf-wrap[data-phase="fin"] .cf-teintes,.cf-wrap[data-phase="fin"] .cf-me{opacity:0;pointer-events:none;}
+.cf-wrap[data-phase="fin"] .cf-coifs,.cf-wrap[data-phase="fin"] .cf-teintes,.cf-wrap[data-phase="fin"] .cf-me,.cf-wrap[data-phase="fin"] .cf-mirror-btn{opacity:0;pointer-events:none;}
 @media(prefers-reduced-motion:reduce){.cf-coif,.cf-noeud,.cf-fin .sn-tool{animation:none !important;}}
 
 /* ============================================================
@@ -2501,6 +2571,16 @@ body.playing .po-card{max-width:880px;}
 .co-obj .co-g-emo{display:block;font-size:11.3cqw;line-height:1.1;font-family:system-ui,sans-serif;}
 .co-obj .co-g-animal{display:block;width:16cqw;height:16cqw;pointer-events:none;}
 .co-obj .co-g-photo{display:block;width:15cqw;height:15cqw;border-radius:2.2cqw;border:.8cqw solid #fff;box-shadow:0 2px 8px rgba(69,54,42,.25);pointer-events:none;object-fit:cover;}
+.co-obj .co-polaroid{display:flex;flex-direction:column;align-items:center;width:22cqw;padding:.9cqw .9cqw 1.3cqw;border-radius:1.4cqw;background:#fff;box-shadow:0 3px 12px rgba(69,54,42,.26);pointer-events:none;}
+.co-obj .co-polaroid img,.co-obj .co-polaroid-vide{display:block;width:100%;aspect-ratio:4/3;border-radius:.7cqw;object-fit:cover;background:#EFE6DA;}
+.co-obj .co-polaroid i{margin-top:.5cqw;font:700 1.65cqw/1.1 'Baloo 2',system-ui,sans-serif;font-style:normal;color:#5C4A3B;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
+.co-fantome .co-polaroid{display:flex;flex-direction:column;align-items:center;width:146px;padding:6px 6px 8px;border-radius:12px;background:#fff;box-shadow:0 8px 18px rgba(69,54,42,.3);}
+.co-fantome .co-polaroid img{width:100%;height:auto;aspect-ratio:4/3;border-radius:6px;object-fit:cover;}
+.co-fantome .co-polaroid i{margin-top:4px;font:700 12px/1 'Baloo 2',system-ui,sans-serif;font-style:normal;color:#5C4A3B;}
+.co-collant-crea{width:auto;min-width:86px;padding:5px 6px 4px;display:flex;flex-direction:column;gap:2px;}
+.co-collant-crea img{width:72px;height:54px;border-radius:10px;}
+.co-collant-crea i{font:700 10px/1 'Baloo 2',system-ui,sans-serif;font-style:normal;color:#5C4A3B;max-width:82px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
+.co-crea-vide{display:inline-flex;align-items:center;height:78px;padding:0 16px;font:600 14px/1.2 'Fredoka',system-ui,sans-serif;color:#8A7766;white-space:nowrap;}
 .co-obj .co-g-forme{display:block;width:13.5cqw;height:13.5cqw;overflow:visible;filter:drop-shadow(0 2px 2px rgba(69,54,42,.2));}
 .co-bin{position:absolute;right:10px;bottom:10px;width:84px;height:84px;border-radius:50%;background:rgba(255,255,255,.95);display:grid;place-items:center;box-shadow:var(--e2);z-index:5;transition:transform .2s var(--spring);}
 .co-bin[hidden]{display:none;}
@@ -2690,3 +2770,61 @@ body.playing .po-card{max-width:880px;}
 /* « Écouter » quand le son est coupé : barré */
 .co-lec .sn-tool.barre{opacity:.5;position:relative;}
 .co-lec .sn-tool.barre::after{content:"";position:absolute;left:16%;top:47%;width:68%;height:7px;border-radius:9px;background:#45362A;transform:rotate(-40deg);}
+
+/* ============================================================
+   LE GOÛTER À PARTAGER (Apprendre, vraie 3D pique-nique)
+   ============================================================ */
+.gt3-arena{position:relative;padding:0;overflow:hidden;touch-action:none;background:#9ED6F5;}
+.gt3-arena [hidden]{display:none !important;}
+.gt3-scene{position:absolute;inset:0;}
+.gt3-scene canvas{display:block;width:100%;height:100%;}
+.gt3-trail{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;filter:drop-shadow(0 0 8px rgba(255,212,59,.85));}
+.gt3-dots{position:absolute;top:18px;left:50%;transform:translateX(-50%);z-index:4;display:flex;gap:8px;padding:7px 14px;border-radius:999px;background:rgba(255,253,248,.86);box-shadow:var(--e1);}
+.gt3-dots i{width:12px;height:12px;border-radius:50%;background:rgba(69,54,42,.18);transition:transform .2s,background .2s;}
+.gt3-dots i.on{background:#5EC97B;}
+.gt3-dots i.cur{background:#F59A1B;transform:scale(1.25);}
+.gt3-card{position:absolute;top:70px;right:clamp(22px,4vw,52px);z-index:5;display:flex;align-items:center;gap:14px;padding:12px 20px;border-radius:26px;
+  background:rgba(255,253,248,.95);border:4px solid #fff;box-shadow:var(--e2);}
+.gt3-card.gt-nudge{animation:coNon .45s;}
+.gt3-frac{display:flex;flex-direction:column;align-items:center;min-width:56px;color:#45362A;font:800 clamp(30px,4.5vmin,44px)/1 'Baloo 2';}
+.gt3-bar{display:block;width:44px;height:5px;border-radius:9px;background:#FF6B81;margin:4px 0;}
+.gt3-voice{width:44px;height:44px;border-radius:50%;border:2.5px solid #E8DFD3;background:#FFF7E8;display:grid;place-items:center;cursor:pointer;box-shadow:var(--e1);}
+.gt3-voice:active{transform:scale(.92);}
+.gt-fprog{padding:6px 12px;border-radius:999px;background:#F3EBDD;font:800 18px/1 'Baloo 2';color:#5C4A3B;}
+.gt3-eq{position:absolute;top:72px;left:50%;transform:translateX(-50%);z-index:6;padding:10px 24px;border-radius:999px;
+  background:#5EC97B;color:#fff;font:800 clamp(22px,3.6vmin,34px)/1 'Baloo 2';box-shadow:var(--e2);border:3px solid #fff;}
+.gt3-cuts{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:5;display:flex;gap:12px;padding:10px 16px;border-radius:999px;
+  background:rgba(255,253,248,.92);border:3px solid #fff;box-shadow:var(--e2);}
+.gt-cut3d{display:flex;align-items:center;gap:8px;padding:8px 16px 8px 10px;border-radius:999px;border:3px solid #EADCC8;background:#FFF9F0;
+  color:#45362A;font:800 24px/1 'Baloo 2';cursor:pointer;box-shadow:var(--e1);transition:transform .16s var(--spring),border-color .16s;}
+.gt-cut3d:active{transform:scale(.93);}
+.gt-cut3d.sel{border-color:#F59A1B;background:#FFF0D0;}
+.gt3-serve{position:absolute;right:clamp(22px,3.5vw,44px);bottom:22px;z-index:5;display:flex;align-items:center;gap:10px;padding:14px 26px;
+  border-radius:999px;border:4px solid #fff;background:linear-gradient(140deg,#5EC97B,#38A85B);color:#fff;
+  font:800 24px/1 'Baloo 2';box-shadow:var(--e2);cursor:pointer;transition:transform .16s var(--spring),opacity .2s;}
+.gt3-serve:active{transform:scale(.94);}
+.gt3-serve:disabled{opacity:.42;pointer-events:none;}
+
+/* ============================================================
+   LA CASCADE DE DOMINOS (Créer, 3D physique)
+   ============================================================ */
+.dm-arena{--mine-bg:linear-gradient(180deg,#FAF0E4 0%,#E8D3BA 100%);--mine-card:#FFF9F0;position:relative;padding:0;overflow:hidden;touch-action:none;background:#F4EAE0;}
+.dm-scene{position:absolute;inset:0;}
+.dm-scene canvas{display:block;width:100%;height:100%;}
+.dm-hud[hidden]{display:none;}
+.dm-top{position:absolute;top:14px;left:84px;right:210px;display:flex;align-items:center;gap:12px;z-index:4;pointer-events:none;}
+.dm-top > *{pointer-events:auto;}
+.dm-top .mine-me{position:static;}
+.dm-presets{display:flex;gap:8px;flex-wrap:wrap;}
+.dm-pre{border:2.5px solid #fff;background:rgba(255,253,248,.94);color:#45362A;border-radius:999px;padding:7px 14px;font:700 14px/1 'Baloo 2';box-shadow:var(--e1);cursor:pointer;}
+.dm-pre:active{transform:scale(.94);}
+.dm-count{padding:6px 12px;border-radius:999px;background:rgba(255,253,248,.9);font:700 13px/1 'Baloo 2';color:#6E5C4B;box-shadow:var(--e1);}
+.dm-right{position:absolute;right:16px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:12px;z-index:4;}
+.dm-right .mine-trash{position:static;}
+.dm-go{background:linear-gradient(140deg,#5EC97B,#38A85B) !important;border-color:#fff !important;}
+.dm-go:disabled{opacity:.42;pointer-events:none;}
+.dm-right .sn-tool:disabled{opacity:.38;pointer-events:none;}
+.dm-palette{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:999px;background:rgba(255,253,248,.94);box-shadow:var(--e2);z-index:4;}
+.dm-tool,.dm-col{width:40px;height:40px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 5px rgba(69,54,42,.2);cursor:pointer;display:grid;place-items:center;background:#FFF9F0;transition:transform .15s;}
+.dm-tool.sel,.dm-col.sel{transform:scale(1.16);border-color:#45362A;}
+.dm-tool svg{width:28px;height:28px;}
diff --git a/worker/courrier.test.ts b/worker/courrier.test.ts
index 04a9662..9529381 100644
--- a/worker/courrier.test.ts
+++ b/worker/courrier.test.ts
@@ -38,7 +38,9 @@ const lettre = (id: string, plus: Partial<LettreFil> = {}): LettreFil => ({
   env: null, objets: [], peinture: null, version: 1, ...plus
 })
 const ecrire = (l: LettreFil, en: Record<string, string> = {}) => req('PUT', `/api/courrier/lettres/${l.id}`, JSON.stringify(l), { 'content-type': 'application/json', ...en })
-const fichier = (id: string, nom: string, octets = new Uint8Array([1, 2, 3]), type = nom.endsWith('.png') ? 'image/png' : 'audio/webm', en: Record<string, string> = {}) =>
+const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])
+const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0])
+const fichier = (id: string, nom: string, octets = nom.endsWith('.png') ? PNG : nom.endsWith('.webp') ? WEBP : new Uint8Array([1, 2, 3]), type = nom.endsWith('.png') ? 'image/png' : nom.endsWith('.webp') ? 'image/webp' : 'audio/webm', en: Record<string, string> = {}) =>
   req('PUT', `/api/courrier/fichiers/lettres/${id}/${nom}`, octets, { 'content-type': type, ...en })
 const liste = async () => ((await (await req('GET', '/api/courrier/lettres')).json()) as { lettres: LettreFil[] }).lettres
 const pose = { x: 10, s: 1, r: 0 }
@@ -63,6 +65,10 @@ describe('le Courrier en ligne : la porte', () => {
     expect((await req('GET', '/api/courrier/ailleurs')).status).toBe(404)
     expect((await req('GET', '/api/courrier/lettres')).headers.get('cache-control')).toBe('no-store')
   })
+  it('limiteur dépassé : 429', async () => {
+    const bloque = { limit: async () => ({ success: false }) }
+    expect((await req('GET', '/api/courrier/lettres', undefined, {}, env({ COURRIER_LIMITER: bloque }))).status).toBe(429)
+  })
 })
 
 describe('le Courrier en ligne : les lettres', () => {
@@ -152,6 +158,12 @@ describe('le Courrier en ligne : les fichiers', () => {
     expect((await fichier('gros-1', 'peinture.png', undefined, undefined, { 'content-length': String(MAX_PEINTURE + 1) })).status).toBe(413)
     expect((await fichier('gros-1', 'voix-a.webm', undefined, 'image/png')).status).toBe(415)
     expect((await fichier('gros-1', 'peinture.png', undefined, 'image/jpeg')).status).toBe(415)
+    expect((await fichier('gros-1', 'peinture.png', new Uint8Array([1, 2, 3]), 'image/png')).status).toBe(415)
+    expect((await fichier('gros-1', 'photo-a1.webp', new Uint8Array([1, 2, 3]), 'image/webp')).status).toBe(415)
+    expect((await fichier('gros-1', 'photo-a1.webp')).status).toBe(200)
+    const lp = lettre('gros-1', { objets: [{ k: 'photo', cle: 'lettres/gros-1/photo-a1.webp', legende: 'Ma ferme', x: 500, y: 400, s: 1, r: 0 }] })
+    expect((await ecrire(lp)).status).toBe(200)
+    expect((await liste()).find(x => x.id === 'gros-1')).toEqual(lp)
     expect((await fichier('gros-1', 'voix-1.mp3')).status).toBe(400)
     expect((await fichier('GROS', 'peinture.png')).status).toBe(400)
     expect((await req('GET', '/api/courrier/fichiers/lettres/gros-1/voix-zz.webm')).status).toBe(404)
diff --git a/worker/courrier.ts b/worker/courrier.ts
index 2e00f80..e510b14 100644
--- a/worker/courrier.ts
+++ b/worker/courrier.ts
@@ -19,12 +19,35 @@
 //   « Nouveau message de… », src/core/facteur.ts). Un index (migration 0002)
 //   leur fait lire ces quelques lignes, jamais toute la table.
 import {
-  cleDe, fichiersDe, ID, lireArrivee, lireLettre, lirePrefs, MAX_LETTRE_OCTETS, MAX_PEINTURE, MAX_VOIX_OCTETS, nomFichier,
+  cleDe, fichiersDe, ID, lireArrivee, lireLettre, lirePrefs, MAX_LETTRE_OCTETS, MAX_PEINTURE, MAX_PHOTO_OCTETS, MAX_VOIX_OCTETS, nomFichier,
   rang, texteDe, type EtatFil
 } from '../src/core/courrierfil'
+import { allowed, type RateLimiterLike } from './access'
 
 /** Les liaisons de wrangler.jsonc ; sans elles (pas encore branchées), 503. */
-export type CourrierEnv = { DB?: D1Database; COURRIER?: R2Bucket }
+export type CourrierEnv = { DB?: D1Database; COURRIER?: R2Bucket; COURRIER_LIMITER?: RateLimiterLike }
+
+const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
+function estPng(buf: ArrayBuffer): boolean {
+  if (buf.byteLength < PNG_SIG.length) return false
+  const b = new Uint8Array(buf, 0, PNG_SIG.length)
+  return PNG_SIG.every((v, i) => b[i] === v)
+}
+function estImage(buf: ArrayBuffer, type: string): boolean {
+  if (type === 'image/png') return estPng(buf)
+  if (type === 'image/webp') {
+    if (buf.byteLength < 12) return false
+    const b = new Uint8Array(buf, 0, 12)
+    return b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
+      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
+  }
+  if (type === 'image/jpeg') {
+    if (buf.byteLength < 3) return false
+    const b = new Uint8Array(buf, 0, 3)
+    return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
+  }
+  return false
+}
 
 const MAX_PREFS_OCTETS = 8 * 1024
 
@@ -125,11 +148,18 @@ async function poserFichier(request: Request, db: D1Database, r2: R2Bucket, id:
   const genre = nomFichier(nom)
   if (!ID.test(id) || !genre) return vide(400)
   const type = request.headers.get('content-type') ?? ''
-  if (genre === 'peinture' ? type !== 'image/png' : !type.startsWith('audio/')) return vide(415)
+  const okType = genre === 'peinture'
+    ? type === 'image/png'
+    : genre === 'photo'
+      ? (type === 'image/webp' || type === 'image/png' || type === 'image/jpeg')
+      : type.startsWith('audio/')
+  if (!okType) return vide(415)
   const avant = await db.prepare('SELECT etat, jetee FROM lettres WHERE id = ?1').bind(id).first<{ etat: string; jetee: number }>()
   if (avant && (avant.jetee || avant.etat !== 'brouillon')) return refus('fige')
-  const corps = await lireCorps(request, genre === 'peinture' ? MAX_PEINTURE : MAX_VOIX_OCTETS)
+  const max = genre === 'peinture' ? MAX_PEINTURE : genre === 'photo' ? MAX_PHOTO_OCTETS : MAX_VOIX_OCTETS
+  const corps = await lireCorps(request, max)
   if (corps instanceof Response) return corps
+  if ((genre === 'peinture' || genre === 'photo') && !estImage(corps, type)) return vide(415)
   await r2.put(cleDe(id, nom), corps, { httpMetadata: { contentType: type } })
   return json({ ok: true })
 }
@@ -138,7 +168,7 @@ async function lireFichier(r2: R2Bucket, id: string, nom: string): Promise<Respo
   if (!ID.test(id) || !nomFichier(nom)) return vide(400)
   const o = await r2.get(cleDe(id, nom))
   if (!o) return vide(404)
-  return new Response(await o.arrayBuffer(), { headers: { 'content-type': o.httpMetadata?.contentType ?? 'application/octet-stream' } })
+  return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType ?? 'application/octet-stream' } })
 }
 
 async function reglages(request: Request, db: D1Database, qui: string): Promise<Response> {
@@ -163,6 +193,7 @@ async function reglages(request: Request, db: D1Database, qui: string): Promise<
 export async function courrier(request: Request, url: URL, env: CourrierEnv): Promise<Response> {
   const { DB: db, COURRIER: r2 } = env
   if (!db || !r2) return vide(503)
+  if (!(await allowed(request, env.COURRIER_LIMITER))) return vide(429)
   const m = request.method
   // Seule l'app elle-même écrit (le navigateur envoie Origin sur un PUT ou un POST)
   const origin = request.headers.get('Origin')
diff --git a/worker/headers.ts b/worker/headers.ts
index 4f32952..bb93401 100644
--- a/worker/headers.ts
+++ b/worker/headers.ts
@@ -6,8 +6,8 @@
 // requêtes du compte.
 //
 // Pas de Content-Security-Policy ni de Permissions-Policy (contrairement à
-// food-coach) : l'app se sert du micro (l'Animal qui répète, les bougies de la
-// Pâtisserie), d'images en `data:` et `blob:`, de sons en `blob:` — et le smoke
+// food-coach) : l'app se sert du micro (l'Animal qui répète, le Courrier),
+// d'images en `data:` et `blob:`, de sons en `blob:` — et le smoke
 // et les bots tournent sous `vite preview`, sans ces en-têtes : une règle trop
 // stricte casserait un jeu sans qu'aucun test ne le voie.
 export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
diff --git a/wrangler.jsonc b/wrangler.jsonc
index 576dbc0..93a29bd 100644
--- a/wrangler.jsonc
+++ b/wrangler.jsonc
@@ -37,7 +37,10 @@
     { "name": "ACCES_LIMITER", "namespace_id": "8303", "simple": { "limit": 10, "period": 60 } },
     // Les dessins montrés à Claude : 12 par minute (trois essais par dessin,
     // c'est déjà beaucoup pour une enfant ; un robot, lui, est freiné)
-    { "name": "DEVINE_LIMITER", "namespace_id": "8304", "simple": { "limit": 12, "period": 60 } }
+    { "name": "DEVINE_LIMITER", "namespace_id": "8304", "simple": { "limit": 12, "period": 60 } },
+    // Le Courrier (D1 + R2 + facteur) : 120 requêtes par minute par IP
+    // (très large pour deux appareils, bloque une boucle folle)
+    { "name": "COURRIER_LIMITER", "namespace_id": "8305", "simple": { "limit": 120, "period": 60 } }
   ],
   // Les lettres du Courrier (26/11, troisième exception de la règle 3) : le
   // texte dans D1, les dessins et les voix dans R2 (privé), lus seulement par
````
