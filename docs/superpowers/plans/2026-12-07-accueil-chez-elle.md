# L'accueil « Chez elle » — plan d'exécution

> Exécution en ligne (superpowers:executing-plans), tâche par tâche, cases à cocher.

**But :** une fille touche son portrait au démarrage, voit SES jeux, entre dans n'importe quel jeu sans qu'on lui redemande qui elle est.

**Architecture :** la fille choisie vit dans la sauvegarde de la famille (`save.ts`, champ `qui`) ; `joueuse()` la donne à tout le monde (coquille, créations, Courrier). L'accueil (`Home.tsx`) a trois écrans : « Qui joue ? », « Chez elle », un univers (carrousel natif `scroll-snap`). Les créations ouvrent directement chez elle.

**Spec :** `docs/superpowers/specs/2026-12-07-accueil-chez-elle-design.md`

## Contraintes globales
- Aucune lecture requise ; aucune comparaison entre les sœurs ; rien ne bouge tout seul (le carrousel se cale au lâcher, rien d'autre).
- Clés `ferme:<jeu>:<qui>` et `owner` inchangées.
- Tablette d'abord : pas de 3D nouvelle sur l'accueil.
- Français, `@version` à chaque fichier touché, commits courts.

## Review Focus
1. Une sauvegarde d'avant (sans `qui`, `bestBy`, `recents`) → les notes recopiées pour les deux, rien perdu (test de `save.test.ts`).
2. L'app rouverte moins de 10 min après → pas de « Qui joue ? » ; plus de 10 min → la question (test de `fautDemander`).
3. Un niveau retenu avant (clé commune) → repris pour chacune, puis séparé (repli `readPref`).
4. La carte du facteur pour l'autre sœur → la fille choisie change avant le Courrier.
5. Le smoke et les bots arrivent à ouvrir chaque jeu par « Qui joue ? » puis le carrousel.

---

### Tâche 1 : la sauvegarde par fille
**Fichiers :** créer `src/core/qui.ts` ; modifier `src/core/save.ts`, `src/core/save.test.ts`, `src/core/store.ts`, `src/core/mine.ts` (réexporte `Who`, `WHO`, `whoOf`).
**Produit :**
- `qui.ts` : `type Who`, `WHO`, `whoOf`, `QUI_MS = 600_000`, `fautDemander(vu: number | null, now: number): boolean` (vrai si `vu` absent ou plus vieux que `QUI_MS`), `RECENTS_MAX = 3`.
- `SaveData` : `qui: Who | null`, `bestBy: Record<Who, Record<string, number>>`, `recents: Record<Who, string[]>` ; `best` reste (lu seulement pour la conversion).
- `normalizeSave` : `bestBy` absent → `best` recopié pour les deux ; `recents` relus (ids texte, 3 au plus, sans doublon).
- store : `setQui(w)`, `played(gameId)` (en tête de ses derniers, sauf `courrier`), `recordBest` écrit dans `bestBy[qui]` ; `joueuse(): Who` (`qui ?? 'jade'`).
- [ ] Tests : `normalizeSave({ best: { ninja: 2 } }).bestBy` → `{ jade: { ninja: 2 }, joyce: { ninja: 2 } }` ; `bestBy` présent n'est pas écrasé ; `recents` filtrés ; `fautDemander(null, t)` vrai, `fautDemander(t - 599_999, t)` faux, `fautDemander(t - 600_001, t)` vrai.
- [ ] `npm test` vert, commit.

### Tâche 2 : la coquille retient pour elle
**Fichiers :** `src/components/GameHost.tsx`, `src/core/types.ts`, `src/games/potager.ts`.
- `who = joueuse()` pour TOUS les jeux : niveau, variante, opérations, tables via `readPref`/`writePref` (repli sur la clé commune). Plus de rangée `whorow` ni de champ `who` dans `GameDef` ; `ctx.who` toujours posé.
- `played(gameId)` au montage ; l'écran de fin montre sa note à elle.
- [ ] build + commit.

### Tâche 3 : les 8 créations et le Courrier ouvrent chez elle
**Fichiers :** `aquarium.ts`, `cartable.ts`, `chateau.ts`, `coiffure.ts`, `dominos.ts`, `farmbuild.ts`, `monuments.ts`, `poterie.ts`, `courrier.ts`, `core/mine.ts`.
- Plus de `whoCards` ni de `meButton` : `choose(joueuse())` dès le montage. `paintCards`/`whoCards`/`meButton`/`paintMe` retirés de `mine.ts` s'ils ne servent plus.
- Courrier : `chez(j, attente ?? joueuse())` sans les plaques ni « Changer ».
- [ ] build + commit.

### Tâche 4 : « Qui joue ? », « Chez elle », la boîte aux lettres
**Fichiers :** `src/components/Home.tsx` (découpé : `Qui.tsx`, `ChezElle.tsx`, `Monde.tsx`), `src/App.tsx`, `src/index.css` (ou la feuille de l'accueil), `src/core/badges.ts` (`MAILBOX`), `src/games/index.ts` (le Courrier hors univers, garde-fou), `src/components/Facteur.tsx` / `App.tsx` (la carte choisit la destinataire).
- « Qui joue ? » : deux grandes cartes `.qui-card[data-who]`, `girl()` à leur couleur. `ferme:qui:vu` écrit en cachant la page ; `fautDemander` au chargement et au retour.
- « Chez elle » : `.hm-me` (portrait → « Qui joue ? »), `.hm-boite` (pastille du nombre de lettres `postee` pour elle, lues du coffre de l'appareil), boutons des parents, ses 3 derniers (`.hm-recent[data-id]`), trois portes `.hm-tab[data-w]` avec leur éventail.
- [ ] build + commit.

### Tâche 5 : un univers en carrousel
- `.wr-track` en `scroll-snap-type: x mandatory`, cartes `.gc[data-id]` (`.center` d'après le défilement), rangée `.wr-badge[data-id]`. Toucher une voisine ou une vignette → `scrollTo` doux ; toucher le centre → le lancement actuel (l'affiche grandit).
- [ ] build + commit.

### Tâche 6 : le smoke, les bots, la doc
- `smoke.mjs` et `play.mjs` : choisir la fille (`.qui-card`), passer par la porte puis la vignette ; les bots des créations ouvrent chez la bonne fille au lieu de toucher les cartes.
- `CLAUDE.md`, `ROADMAP.md`, `PIEGES.md` si un piège.
- [ ] lint, test, build, smoke, bots touchés, captures 1280×800 ×1,5, commit.

## Journal des décisions (ledger)
- Portrait : le `girl()` de `mine.ts` et pas la poupée d'Habille-toi — la poupée a UN look pour la famille, les deux portraits ne différeraient que par le cadre ; `girl()` porte sa couleur, ne coûte rien (SVG) et est déjà celui des créations.
- Notes par fille : nouveau champ `bestBy` plutôt que changer la forme de `best` ; la conversion se fait dans `normalizeSave` (relue à chaque ouverture), sans changer `SAVE_VERSION`.
- « Plus de 10 min cachée » : `ferme:qui:vu` (heure où la page s'est cachée) ; vaut aussi au démarrage à froid. Pendant un jeu, la question attend le retour à l'accueil.
- Le Courrier n'entre pas dans « ses derniers jeux » : il a sa boîte.
- Carrousel en défilement natif `scroll-snap` : suit le doigt, se cale au lâcher, aucun JS par image.
- L'Atelier (`owner`) : inchangé, pas de choix de fille.

## Rulings en cours de route
- Ruling : le ledger vit dans ce plan (et non dans `.superpowers/sdd/`) — la session principale le demande ainsi — coût si faux : nul.
- Ruling : après un jeu, retour « chez elle » et non dans l'univers — la spec : « on revient sur l'accueil, pas dans le dernier univers ouvert » — coût si faux : un toucher de plus pour rejouer dans le même univers.
- Ruling : la caméra du Courrier est posée d'emblée devant sa boîte (`vue(w, true)`), sans glisser — rien ne bouge tout seul — coût si faux : nul.
- Ruling : les bots rouvrent la création chez l'autre fille par la maison au lieu de « Changer » ; les vérifications « la carte a sa photo » deviennent « la petite photo `ferme:<jeu>:photo:<qui>` existe » — coût si faux : ces bots passent plus de temps à recharger la 3D.
- Ruling : une création ouverte via `c.after(0, …)` (timer de partie) plutôt qu'un appel direct — `choose` est défini plus bas dans `mount` — coût si faux : nul.
- Minor (différé) : le CSS mort de l'ancien accueil (`.hm-grid`, `.hm-tab`, `.whorow`, `.mine-*`, `.co-plaque`) reste dans `global.css`.

## Où on en est
- [x] Spec copiée et commitée
- [x] Tâche 1 : sauvegarde par fille (tests `qui.test.ts`)
- [x] Tâche 2 : la coquille retient pour elle
- [x] Tâche 3 : créations, Potager, Courrier sans choix de fille
- [x] Tâches 4-5 : « Qui joue ? », « Chez elle », boîte aux lettres, carrousel (captures regardées)
- [x] Tâche 6 : smoke, bots adaptés, CLAUDE.md, ROADMAP.md
- [x] Smoke complet : les 51 ouvertures (variantes comprises) se montent sans erreur
- [x] Bots des jeux touchés (`touched.mjs origin/main` : courrier, aquarium, cartable, chateau, coiffure, dominos, ferme-a-construire, monuments, potager, poterie) : 16 scénarios gagnés
- [x] Captures 1280×800 ×1,5 regardées : « Qui joue ? », chez Jade, chez Joyce, Créer, la Poterie ouverte chez Jade
- Final review : relecture par l'auteur (pas de relecteur neuf, pour ménager l'usage de la semaine)
- Envoi sur `main` accepté par le père (« Oui, envoie ») mais pas fait : usage de la semaine à 96 %, arrêt strict. `main` est déjà dans la branche (avance rapide). Reste : `git push -u origin claude/accueil-chez-elle-a22099` puis `git push origin claude/accueil-chez-elle-a22099:main` ; la mesure `?fps` du carrousel sur la tablette
