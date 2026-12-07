/* @version 2026-12-07 11:31 */
/* Les AFFICHES de l'accueil (28/09) : une image de chaque jeu EN TRAIN DE SE
   JOUER, prise dans le vrai jeu (pas dessinée), sans la coquille (barre,
   score, cœurs, main qui montre où taper), cadrée en 4:3 et enregistrée en
   WebP dans public/assets/affiches/<id>.webp. La liste des jeux qui ont leur
   affiche est écrite dans src/core/posters.ts.

   Usage (à relancer quand un jeu change de visage) :
     npx vite build && node scripts/posters.mjs            (tous les jeux)
     ONLY=icetower,ninja node scripts/posters.mjs          (quelques-uns)
   Sous swiftshader la 3D rend 3 à 4 images/s : compter une quinzaine de
   minutes pour les 24 jeux. Regarder CHAQUE affiche avant de committer. */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

// PORT / DIST : à côté du smoke (4188) et des bots (4189), qui servent dist/
const PORT = Number(process.env.PORT || 4187)
const URL = `http://localhost:${PORT}/`
const OUT = 'public/assets/affiches/'
const W = 600, H = 450

/* La mise en scène de chaque jeu : combien attendre, quoi faire avant la
   photo (`act`), le cadrage (`zoom` ≥ 1, centre `cx`/`cy` en fractions de
   l'arène), et `shots` : plusieurs photos à `every` ms d'écart, on garde la
   plus colorée (le Ninja : le moment où il y a le plus de fruits en l'air).
   `tier` : le niveau (le Ninja en expert, plus de fruits à la fois).
   `variants` : un jeu à plusieurs variantes (la Cuisine) — chacune a son
   entrée « id:variante » et sa photo (<id>-<variante>.webp, les grandes
   images de l'ouverture), et l'affiche de la tuile les met côte à côte.
   Par défaut : 5 s, une photo, cadrage 4:3 au centre, niveau doux. */
const STAGE = {
  // Jouer
  icetower: { wait: 6000, act: async p => { await p.evaluate(() => window.__itStack?.(9)) }, after: 7000, zoom: 1.15, cy: 0.42 },
  ninja: { tier: 'exp', wait: 8000, shots: 14, every: 600 },
  // Le Flipper : le multibille — une bille sur le batteur levé, une qui fait
  // sauter la vache, une qui monte la rampe, une qui redescend de la grange
  pinball: {
    wait: 2500,
    act: async p => {
      await p.evaluate(() => {
        const pb = window.__pb
        pb.pose([
          { x: -0.62, y: 1.78 },
          { x: -1.42, y: 7.5, vx: -2, vy: -1 },
          { x: 0.55, y: 4.3, vx: 1, vy: 3 },
          { x: 0, y: 0, st: 'ramp', s: 3.6 },
          { x: 0, y: 0, st: 'chute', s: 0.62 }
        ], { flip: [true, false], glow: [0, 2], eggs: 2, party: 2 })
        pb.glow(0)
        pb.freeze(true)
      })
    },
    after: 1500, zoom: 1.12, cy: 0.46
  },
  maze: { wait: 5000 },
  // 1, 2, 3… Soleil ! : le chat, le cochon et le mouton en pleine course, l'épouvantail de dos qui compte
  soleil: {
    tier: 'med', ready: () => window.__so && window.__so.state === 'run', wait: 600,
    act: async (p, box) => {
      await p.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7)
      let down = false
      for (let i = 0; i < 3000; i++) {
        const s = await p.evaluate(() => new Promise(r => requestAnimationFrame(() => { const o = window.__so; r({ ph: o.phase, b: o.beats, x: o.x }) })))
        if (s.x > 3.6 && s.ph === 'count' && s.b >= 1) break
        const want = s.ph === 'feint' || (s.ph === 'count' && (s.b < 2 || s.b === 2))
        if (want && !down) { await p.mouse.down(); down = true }
        if (!want && down) { await p.mouse.up(); down = false }
      }
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
      if (down) await p.mouse.up()
    },
    after: 300, zoom: 1.12, cy: 0.52
  },
  // Le Jeu des différences : les deux fermes, deux différences déjà cerclées d'or
  differences: {
    tier: 'med', ready: () => window.__df && window.__df.phase === 'look', wait: 1500,
    act: async p => {
      for (let k = 0; k < 2; k++) {
        const s = await p.evaluate(() => window.__df.spot())
        if (s) { await p.mouse.click(s.x, s.y); await p.waitForTimeout(900) }
      }
    },
    after: 1500, zoom: 1.02
  },
  // Le Labyrinthe à bille : le plateau penché, la bille d'acier en route, un drapeau passé
  bille: {
    ready: () => window.__bi && window.__bi.state === 'play', wait: 1200,
    act: async p => {
      await p.evaluate(() => { window.__bi.auto = true })
      await p.waitForFunction(() => window.__bi.flag > 0 && window.__bi.state === 'play', null, { timeout: 120000, polling: 200 }).catch(() => {})
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300, zoom: 1.08, cy: 0.5
  },
  // Le Mikado : le tas sur la table, une baguette soulevée qu'on emmène vers la boîte
  mikado: {
    ready: () => window.__mk && window.__mk.phase === 'jeu', wait: 800,
    act: async p => {
      await p.evaluate(() => { window.__mk.auto = true })
      await p.waitForFunction(() => window.__mk.leve >= 0.7, null, { timeout: 120000, polling: 50 }).catch(() => {})
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300, zoom: 1.12, cy: 0.5
  },
  // Le Pont du tracteur : une rivière de 4, un pont en treillis, le tracteur au milieu
  pont: {
    ready: () => window.__pnt && window.__pnt.phase === 'build', wait: 1200,
    act: async p => {
      await p.evaluate(() => {
        const P = window.__pnt
        P.river(4, 8)
        const spans = Array.from({ length: 4 }, (_, k) => [[0, k], [0, k + 1]])
        for (let k = 0; k < 4; k++) spans.push([[0, k], [-1, k]], [[0, k + 1], [-1, k]])
        for (let k = 0; k < 3; k++) spans.push([[-1, k], [-1, k + 1]])
        P.build(spans)
        P.go()
      })
      await p.waitForFunction(() => window.__pnt.tractorX > 1.7, null, { timeout: 120000, polling: 100 }).catch(() => {})
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300, zoom: 1.1, cy: 0.52
  },
  // La Cuisine : la pizza et le gâteau, côte à côte sur la tuile
  cuisine: { variants: ['pizza', 'gateau'] },
  // Le gâteau : tout fait, ses bougies allumées
  'cuisine:gateau': {
    ready: () => window.__bk && window.__bk.ready, wait: 1500,
    act: async p => { await p.evaluate(() => window.__bk.demo()) },
    after: 2500, zoom: 1.12, cy: 0.42
  },
  // Mon cartable : celui de Joyce à paillettes, un cœur dessiné dedans, un cochon porte-clés
  cartable: {
    qui: 'joyce', vide: 'ferme:cartable:joyce', ready: () => window.__ct && window.__ct.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__ct.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => window.__ct.demo())
      await p.waitForFunction(() => window.__ct.ready, null, { timeout: 120000, polling: 500 })
    },
    after: 3000, zoom: 1.18, cx: 0.53, cy: 0.5
  },
  // Les Monuments : la Tour Eiffel de Jade, rose, ses guirlandes, la nuit, une vache et un cochon venus la voir
  monuments: {
    qui: 'jade', vide: 'ferme:monuments:jade', ready: () => window.__mn && window.__mn.grid, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__mn.grid, null, { timeout: 60000, polling: 300 })
      await p.evaluate(() => document.querySelector('.mn-mcard[data-mon="eiffel"]').click())
      await p.waitForFunction(() => window.__mn.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => window.__mn.demo())
    },
    after: 3000, zoom: 1.2, cy: 0.5
  },
  // La Poterie : l'atelier de Jade, un vase bleu et blanc, émaillé, sur le tour qui tourne
  poterie: {
    qui: 'jade', vide: 'ferme:poterie:jade', ready: () => window.__pt && window.__pt.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__pt.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => { window.__pt.demo(); document.querySelectorAll('.pt-steps,.pt-pal,.pt-me,.pt-reset').forEach(e => { e.style.display = 'none' }) })
    },
    after: 3500, zoom: 1.15, cx: 0.52, cy: 0.45
  },
  // Le Château de sable : la plage de Jade, quatre tours, le donjon crénelé, les douves pleines, les drapeaux, le crabe
  chateau: {
    qui: 'jade', vide: 'ferme:chateau:jade', ready: () => window.__ch && window.__ch.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__ch.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => { window.__ch.demo(); document.querySelectorAll('.ch-tools,.ch-pal,.ch-me,.ch-reset').forEach(e => { e.style.display = 'none' }) })
    },
    after: 3000, zoom: 1.2, cx: 0.52, cy: 0.5
  },
  // L'Aquarium : celui de Jade, deux poissons dessinés qui nagent, le château englouti, le coffre, les algues
  aquarium: {
    qui: 'jade', vide: 'ferme:aquarium:jade', ready: () => window.__aq && window.__aq.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__aq.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => { window.__aq.demo(); document.querySelectorAll('.aq-tools,.aq-pal,.aq-me,.aq-reset').forEach(e => { e.style.display = 'none' }) })
    },
    after: 3500, zoom: 1.1, cx: 0.55, cy: 0.5
  },
  // La Cascade de Dominos : la table de Jade, le serpentin de la maquette poussé, la vague à mi-course (la caméra fixe)
  dominos: {
    qui: 'jade', vide: 'ferme:dominos:jade', ready: () => window.__dm && window.__dm.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__dm.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => { window.__dm.demo(); document.querySelectorAll('.dm-tools,.dm-pal,.dm-tiroir,.dm-me,.dm-reset,.dm-big').forEach(e => { e.style.display = 'none' }) })
      await p.waitForFunction(() => window.__dm.fige, null, { timeout: 240000, polling: 500 })
    },
    after: 1500
  },
  // Le Courrier : l'enveloppe de Jade, timbrée, devant la boîte ouverte de Joyce
  courrier: {
    ready: () => window.__co && window.__co.ready, wait: 800,
    act: async p => { await p.evaluate(() => window.__co.demo()) },
    after: 3800, zoom: 1.05, cy: 0.52
  },
  // Les Aiguillages : un train lancé sur le réseau en bois, aiguillages et gares colorées
  aiguillages: {
    tier: 'med',
    ready: () => window.__ag && window.__ag.ready, wait: 1500,
    act: async p => {
      await p.waitForFunction(() => window.__ag.trains.length >= 1, null, { timeout: 20000, polling: 100 }).catch(() => {})
      await p.waitForTimeout(1600)
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300, zoom: 1.12, cy: 0.5
  },
  // L'Atelier des Couleurs : les flacons, le bécher rempli d'une couleur vive et le caméléon
  couleurs: {
    tier: 'med',
    ready: () => window.__cl && window.__cl.ready, wait: 1000,
    act: async p => {
      await p.evaluate(() => {
        window.__cl.demo()
        document.querySelectorAll('.cl-dots,.cl-mix,.cl-bar').forEach(e => { e.style.display = 'none' })
      })
    },
    after: 1800, zoom: 1.06, cy: 0.48
  },
  // Le Salon de coiffure : la tresse finie, de trois quarts
  coiffure: {
    qui: 'jade', vide: 'ferme:coiffure:jade', ready: () => window.__cf && window.__cf.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__cf.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => { window.__cf.demo('tresse', Math.PI - 0.62, 1); document.querySelectorAll('.cf-coifs,.cf-teintes,.cf-me,.cf-bas,.cf-tray,.cf-fin').forEach(e => { e.style.display = 'none' }) })
    },
    after: 4000, zoom: 1.35, cx: 0.5, cy: 0.4
  },
  // La Ferme à construire : une ferme toute faite (celle de la maquette)
  farmbuild: {
    // Les cartes d'abord (11/10) : la ferme de Jade, vidée, puis la ferme de la maquette
    qui: 'jade', vide: 'ferme:construire:jade', ready: () => window.__fb && window.__fb.ready, wait: 800,
    act: async p => {
      await p.waitForFunction(() => window.__fb.ready, null, { timeout: 120000, polling: 500 })
      await p.evaluate(() => window.__fb.demo())
    },
    after: 2500, zoom: 1.08, cy: 0.46
  },
  // Devine mon dessin : un chat au feutre sur la feuille, le chat de la ferme le reconnaît (sa bulle, la photo)
  drawguess: {
    ready: () => window.__dg && window.__dg.ready, wait: 1500,
    act: async p => { await p.evaluate(() => window.__dg.demo()) },
    after: 2500, zoom: 1.04, cx: 0.52
  },
  // L'Animal qui répète : le cochon sur sa botte, en pleine phrase
  parrot: {
    ready: () => window.__ar && window.__ar.phase !== 'load', wait: 1500,
    act: async p => { await p.evaluate(() => window.__ar.pose('pig', 0.85)) },
    after: 1500, zoom: 1.1, cy: 0.44
  },
  // Le Puzzle : la moitié des pièces posées (le haut et la gauche de l'image), les autres en vrac
  taquin2: {
    ready: () => window.__pz2 && window.__pz2.ready, wait: 1500,
    act: async p => { await p.evaluate(() => [0, 1, 2, 3, 4, 8].forEach(i => window.__pz2.place(i))) },
    after: 2500
  },
  memory: { wait: 7000 },
  // Cache-Cache : la ferme de jour, ce qui dépasse des cachettes, et un animal
  // trouvé qui saute dehors dans ses étincelles (figé par la pause)
  hideseek: {
    ready: () => window.__cc && window.__cc.phase === 'seek', wait: 1200,
    act: async p => {
      const a = (await p.evaluate(() => window.__cc.animals())).find(x => x.x !== null && x.kind !== 'rabbit')
      if (!a) return
      await p.mouse.click(a.x, a.y)
      await p.waitForFunction(() => window.__cc.found >= 1, null, { timeout: 20000, polling: 100 }).catch(() => {})
      await p.waitForTimeout(500)
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300, zoom: 1.3, cy: 0.46
  },
  // Le Chien de berger : le troupeau qui entre dans l'enclos, le chien derrière
  // (la ferme de l'éclair : la mare et les bottes)
  // Le Chœur sur scène : un choriste chante sous son projecteur
  simon: { tier: 'med', wait: 3000, act: async p => { await p.evaluate(() => window.__simon?.press?.(0)); await p.waitForFunction(() => window.__simon.playerTurn, null, { timeout: 60000 }).catch(() => {}); await p.evaluate(() => window.__simon.press(window.__simon.seq[0])) }, after: 300 },
  // Une partie commencée contre la poule : quelques pions de chaque couleur
  connect4: {
    wait: 3000,
    act: async p => {
      if (await p.locator('.c4-mode[data-m="solo"]').count()) await p.locator('.c4-mode[data-m="solo"]').click({ force: true })
      for (const col of [3, 2, 4, 3, 5, 1]) {
        await p.waitForFunction(() => window.__c4 && window.__c4.turn === 0 && !window.__c4.lock, null, { timeout: 15000 }).catch(() => {})
        await p.evaluate(c => window.__c4.drop(c), col)
        await p.waitForTimeout(1300)
      }
    },
    after: 1500
  },
  // Apprendre
  clock: { wait: 4000 },
  // Découvre (le mode d'ouverture) : un rectangle 4 × 6 tiré du doigt dans
  // les tables 1 à 5 (celles par défaut), les plantes poussent dedans
  potager: {
    wait: 4000,
    act: async p => {
      const a = await p.evaluate(() => window.__pg.cell(1, 1)), b = await p.evaluate(() => window.__pg.cell(4, 6))
      await p.mouse.move(a.x, a.y); await p.mouse.down()
      for (let i = 1; i <= 8; i++) { await p.mouse.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await p.waitForTimeout(20) }
      await p.mouse.up()
    },
    after: 1800
  },
  // Le Marché : un prix, des pièces 3D dans le panier
  market: {
    tier: 'med', wait: 2000,
    act: async p => {
      await p.waitForFunction(() => window.__mk && window.__mk.real, null, { timeout: 120000 }).catch(() => {})
      await p.locator('.mk-mode[data-m="pay"]').click()
      await p.waitForTimeout(600)
      const denoms = await p.$$eval('#mkBank .mk-coin', els => els.map(e => +e.dataset.v).sort((a, b) => b - a))
      let reste = await p.evaluate(() => window.__mk.goal)
      const plan = []
      for (const v of denoms) while (reste >= v) { plan.push(v); reste -= v }
      for (const v of plan.slice(0, -1)) { await p.locator(`#mkBank .mk-coin[data-v="${v}"]`).click(); await p.waitForTimeout(120) }
    },
    after: 1200
  },
  // Les animaux de la ferme plutôt que la cuisine (la série est tirée au sort)
  intrus: { wait: 4000, accept: () => /animaux/i.test(document.querySelector('#intQ')?.textContent || '') },
  geo: { wait: 12000 },
  space: { wait: 15000 },
  // Le petit train à quai, l'anneau doré sur le wagon vide
  patterns: { tier: 'easy', ready: () => window.__pt && !window.__pt.lock, wait: 1500, zoom: 1.12, cy: 0.5 },
  // Le Tracteur : en route, la flèche en cours allumée, l'animal qui attend
  tracteur: {
    tier: 'med', ready: () => window.__tr && window.__tr.phase === 'edit', wait: 800,
    act: async p => {
      const sol = await p.evaluate(() => window.__tr.solution)
      for (const t of sol) await p.locator(`.tr-cmd[data-cmd="${t.cmd}"]`).click({ force: true })
      await p.locator('.tr-go').click({ force: true })
    },
    after: 2600
  },
  // Le Géoplan : un bateau, une étoile ou un hexagone presque tendus, le modèle à côté
  geoplan: {
    tier: 'med', ready: () => window.__gp && window.__gp.phase === 'play', wait: 800,
    accept: () => ['bateau', 'etoile', 'hexagone'].includes(window.__gp?.shape),
    act: async p => {
      const want = await p.evaluate(() => window.__gp.want)
      for (const [a, b] of want.slice(0, want.length - 1)) {
        const A = await p.evaluate(([c, r]) => window.__gp.at(c, r), a)
        const B = await p.evaluate(([c, r]) => window.__gp.at(c, r), b)
        await p.mouse.move(A.x, A.y); await p.mouse.down()
        for (let i = 1; i <= 5; i++) await p.mouse.move(A.x + (B.x - A.x) * i / 5, A.y + (B.y - A.y) * i / 5)
        await p.mouse.up()
      }
    },
    after: 1500, cx: 0.5
  },
  // Le Tri des déchets : la carte glissée au-dessus de sa poubelle, qui s'entrouvre
  tri: {
    tier: 'med', ready: () => window.__tri && window.__tri.phase === 'wait', wait: 1200,
    act: async p => {
      const A = await p.evaluate(() => window.__tri.card())
      const f = await p.evaluate(() => window.__tri.flux())
      const B = await p.evaluate(k => window.__tri.at(k), f)
      const C = { x: B.x + (A.x - B.x) * 0.1, y: B.y - 70 }
      await p.mouse.move(A.x, A.y); await p.mouse.down()
      for (let i = 1; i <= 8; i++) await p.mouse.move(A.x + (C.x - A.x) * i / 8, A.y + (C.y - A.y) * i / 8)
    },
    after: 700
  },
  // Les Échecs : le plateau presque rangé, les dernières pièces blanches attendent sur le côté
  echecs: {
    tier: 'easy', ready: () => window.__ec && window.__ec.phase === 'play', wait: 800,
    act: async p => {
      for (;;) {
        const tray = await p.evaluate(() => window.__ec.tray())
        if (tray.length <= 2) break
        await p.mouse.click(tray[0].x, tray[0].y)
        const to = await p.evaluate(s => window.__ec.aim(s), tray[0].to)
        await p.mouse.click(to.x, to.y)
        await p.waitForFunction(() => window.__ec.phase === 'play', null, { timeout: 60000, polling: 200 })
      }
    },
    after: 1200, zoom: 1.08, cx: 0.52, cy: 0.52
  },
  // Les Perles Miroir : un papillon ou une tête de cochon à moitié reflété,
  // les rangées du haut déjà posées, celles du bas encore à faire
  mirror: {
    tier: 'med', ready: () => window.__mi && window.__mi.phase === 'play', wait: 800,
    accept: () => ['papillon', 'cochon'].includes(window.__mi?.motif),
    act: async p => {
      const need = await p.evaluate(() => window.__mi.need)
      const byColor = {}
      for (const n of need.slice(0, Math.ceil(need.length * 0.62))) (byColor[n.color] ||= []).push(n)
      for (const [color, cells] of Object.entries(byColor)) {
        await p.locator(`.pl-potbtn[data-c="${color}"]`).click({ force: true })
        for (const { c, r } of cells) {
          const q = await p.evaluate(({ c, r }) => window.__mi.at(c, r), { c, r })
          await p.mouse.click(q.x, q.y)
        }
      }
    },
    after: 2500, cx: 0.44
  },
  letters: { wait: 4000 },
  sentences: { wait: 4000 },
  // Créer
  dressup: { ready: () => window.__du && window.__du.ready, wait: 2500, zoom: 1.5, cx: 0.335, cy: 0.56 },
  // Un collier bien commencé sur le fil (le motif de la maquette), le boîtier à côté
  bijoux: {
    ready: () => window.__bj && window.__bj.phase === 'work', wait: 2500,
    act: async p => {
      // Son pendentif de perles à repasser (un cœur) attend au milieu du U :
      // gardé dans la sauvegarde, la page rechargée pour qu'il y soit
      await p.evaluate(rows => {
        const s = JSON.parse(localStorage.getItem('ferme:v3') || '{"state":{},"version":1}')
        s.state.pendant = { rows }
        localStorage.setItem('ferme:v3', JSON.stringify(s))
      }, ['..RRR.....RRR..', '.RWWRR...RRRRR.', '.RWPPPR.RPPPRR.', 'RRPPPPPRPPPPPRR', '.RPPPPPPPPPPPR.', '.RRPPPPPPPPPRR.', '..RRPPPPPPPRR..', '...RRPPPPPRR...', '....RRPPPRR....', '.....RRPRR.....', '......RRR......', '.......R.......'])
      await p.goto(p.url())
      await ouvrir(p, 'creer', 'bijoux')
      await p.waitForFunction(() => window.__bj && window.__bj.phase === 'work', null, { timeout: 300000, polling: 1000 })
      // Le dernier atelier choisi est retenu : l'affiche part du collier
      await p.locator('#bjMode-collier').click({ force: true })
      await p.waitForFunction(() => window.__bj.mode === 'collier', null, { timeout: 60000, polling: 500 })
      for (const i of [0, 10, 2, 10, 0, 3, 8, 3, 1, 10, 6, 10, 7, 10, 1, 4, 9, 4, 0, 10, 2, 10, 0, 11, 7, 11, 0]) {
        const q = await p.evaluate(k => window.__bj.comp(k), i)
        await p.mouse.click(q.x, q.y)
        await p.waitForTimeout(150)
      }
      await p.waitForFunction(() => window.__bj.moving === 0, null, { timeout: 300000, polling: 1000 })
    },
    after: 1500, zoom: 1, cx: 0.47, cy: 0.5
  },
  // Un air tout fait : la grille se remplit et les animaux chantent
  // Une chanson en cours (la poule), la partition qui descend ; les dessins des chansons hors cadre
  piano: {
    wait: 3000, cx: 0.57,
    act: async p => {
      await p.locator('.pn-mode[data-s="5"]').click()
      for (let k = 0; k < 5; k++) {
        const i = await p.evaluate(() => [...document.querySelectorAll('.pkey')].findIndex(x => x.classList.contains('pulse')))
        await p.locator('.pkey').nth(i).dispatchEvent('pointerdown')
        await p.waitForTimeout(260)
      }
    },
    after: 300
  },
  // Un cœur arc-en-ciel dessiné au doigt qui éclate en forme (30/09), trois fusées autour
  fireworks: {
    wait: 3000,
    act: async (p, box) => {
      await p.addStyleTag({ content: '.fw-pal{display:none !important;}' })
      const cx = box.x + box.width * 0.5, cy = box.y + box.height * 0.36, s = box.height * 0.0105
      const heart = t => [cx + s * 16 * Math.sin(t) ** 3, cy - s * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]
      await p.mouse.move(...heart(0)); await p.mouse.down()
      for (let i = 1; i <= 48; i++) await p.mouse.move(...heart(i / 48 * Math.PI * 2))
      await p.mouse.up()
      await p.waitForTimeout(250)
      for (const [fx, fy] of [[0.2, 0.3], [0.8, 0.26], [0.3, 0.14]]) { await p.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await p.waitForTimeout(60) }
      // Le cœur formé, les fusées en fleur : on fige (pause) au temps du JEU,
      // une capture lente arriverait sinon après la fête
      await p.waitForFunction(() => window.__fw?.drawn >= 1, null, { timeout: 60000, polling: 16 })
      const t = await p.evaluate(() => window.__fw.time)
      await p.waitForFunction(t0 => window.__fw.time >= t0 + 0.55, t, { timeout: 60000, polling: 16 })
      await p.locator('.pbtn[aria-label="Pause"]').click({ force: true })
    },
    after: 300
  },
  // Le papillon, deux ailes remplies au pot de peinture
  coloring: {
    wait: 3000,
    act: async p => {
      await p.locator('.at-page[data-p="papillon"]').click()
      await p.locator('.at-tool[data-t="bucket"]').click()
      const box = await p.locator('#atPaint').boundingBox()
      const at = (fx, fy) => p.mouse.click(box.x + box.width * fx, box.y + box.height * fy)
      const colors = await p.$$eval('.at-color', els => els.map(e => e.dataset.c))
      await p.locator(`.at-color[data-c="${colors[1]}"]`).click(); await p.waitForTimeout(300); await at(155 / 450, 120 / 300)
      await p.waitForTimeout(700)
      await p.locator(`.at-color[data-c="${colors[3]}"]`).click(); await p.waitForTimeout(300); await at(295 / 450, 120 / 300)
    },
    after: 1500
  },
  // La pizza : la sauce en spirale, puis trois garnitures semées du doigt
  'cuisine:pizza': {
    wait: 6000,
    act: async p => {
      const cv = await p.locator('#pzArena canvas').first().boundingBox()
      const cx = cv.x + cv.width / 2, cy = cv.y + cv.height / 2
      // La sauce : une spirale serrée jusqu'au bord
      const R = Math.min(cv.width, cv.height) * 0.3
      await p.mouse.move(cx, cy); await p.mouse.down()
      for (let i = 1; i <= 90; i++) { const a = i * 0.42, r = R * i / 90; await p.mouse.move(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.75) }
      await p.mouse.up()
      await p.waitForTimeout(400)
      // Trois garnitures semées en zigzag sur toute la pizza
      const bowls = await p.$$eval('.pz-bowl', els => els.map(e => e.dataset.t))
      for (const [k, t] of bowls.slice(0, 3).entries()) {
        await p.locator(`.pz-bowl[data-t="${t}"]`).click()
        for (let row = 0; row < 3; row++) {
          const y = cy + (row - 1) * R * 0.5 + (k - 1) * R * 0.12
          await p.mouse.move(cx - R * 0.8, y); await p.mouse.down()
          for (let i = 1; i <= 10; i++) await p.mouse.move(cx - R * 0.8 + i * R * 0.16, y + Math.sin(i * 1.3 + k) * R * 0.1)
          await p.mouse.up()
          await p.waitForTimeout(200)
        }
      }
    },
    after: 1500
  }
}

/* Ce qui n'est pas le jeu : la barre maison/pause, le score, les cœurs, la
   main qui montre où taper, le carton titre. */
const HIDE = `.playbar,.titlecard,.hud,.tap-hint,.hand-layer,.pausewall,.toast,.pr-switch,.bj-tools,.bj-go,.nj-waves,.geo-bar,.geo-dots,.mem-dots,.topbar,.tq-moves,.sp3-hud,.sp3-clock,.sp3-nav,.sp3-labels,.pz-pics,.cc-tray,.bj-shapes,.bj-choices,.bj-galbar,.ar-tray,.ar-revitem,.ar-mic,.fb-tray,.fb-dn,.bk-steps,.bk-pal,.bk-blowitem,.sd-hud,.ct-steps,.ct-pal,.ct-me,.mn-steps,.mn-pal,.mn-back,.mn-guide,.so-flags,.so-dots,.df-pips,.df-rounds,.bi-pips{display:none !important;}`

// Un serveur déjà là sur ce port servirait un AUTRE build : on s'arrête
if (await fetch(URL).then(() => true, () => false)) { console.error(`Le port ${PORT} est déjà pris : arrête ce serveur d'abord`); process.exit(1) }
// vite lui-même, pas `npx vite` : tuer npx laissait vite orphelin, port gardé
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.DIST ? ['--outDir', process.env.DIST] : [])], { stdio: 'ignore' })
const kill = () => { try { server.kill() } catch { /* déjà mort */ } }
process.on('exit', kill)
for (let i = 0; ; i++) {
  try { if ((await fetch(URL)).ok) break } catch { /* pas encore prêt */ }
  if (i > 60) { console.error('Le serveur de preview ne répond pas'); process.exit(1) }
  await new Promise(r => setTimeout(r, 250))
}

const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chrome' }),
  // Muet : les sons coupés ; la voix lue se tait sous `__BOT` (core/voice.ts)
  args: ['--mute-audio', '--use-gl=swiftshader', '--enable-unsafe-swiftshader']
})
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' })
await ctx.addInitScript(() => { window.__BOT = true })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push(e.message))

/* L'accueil « Chez elle » (7/12) : « Qui joue ? », sa porte, la vignette du jeu
   (qui l'amène au centre du carrousel), puis son affiche ; le Courrier par la boîte.
   Les créations s'ouvrent chez la fille choisie : `qui` et `vide` dans STAGE. */
async function fille(p, who) {
  await p.locator('.qui-card, .hm-porte').first().waitFor({ timeout: 15000 })
  if (!(await p.locator('.qui-card').count()) && !(await p.locator(`.ac-chez[data-qui="${who}"]`).count())) await p.locator('.hm-me').click()
  if (await p.locator('.qui-card').count()) await p.locator(`.qui-card[data-who="${who}"]`).click()
  await p.waitForSelector(`.ac-chez[data-qui="${who}"]`)
}
async function ouvrir(p, w, id, who = 'jade') {
  await fille(p, who)
  if (!w) { await p.locator('.hm-boite').click(); return }
  await p.locator(`.hm-porte[data-w="${w}"]`).click()
  await p.locator(`.wr-badge[data-id="${id}"]`).click()
  // un toucher pendant que le carrousel glisse tomberait sur la voisine (PIEGES.md)
  await p.waitForFunction(id => {
    const q = document.querySelector('.wr-piste'), el = q?.querySelector('.gc.ici')
    return !!el && el.dataset.id === id && Math.abs(el.offsetLeft + el.offsetWidth / 2 - q.scrollLeft - q.clientWidth / 2) < 2
  }, id, { timeout: 10000, polling: 100 })
  await p.locator(`.gc.ici[data-id="${id}"]`).click()
}

await page.goto(URL)
await fille(page, 'jade')
const games = []
for (const w of await page.$$eval('.hm-porte', els => els.map(el => el.dataset.w))) {
  await page.locator(`.hm-porte[data-w="${w}"]`).click()
  await page.waitForSelector('.wr-piste .gc')
  for (const id of await page.$$eval('.wr-piste .gc', els => els.map(el => el.dataset.id))) games.push({ w, id })
  await page.locator('.ac-maison').click()
}
games.push({ w: null, id: 'courrier' }) // hors des univers : la boîte aux lettres
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
mkdirSync(OUT, { recursive: true })

// Une photo par jeu, ou une par variante (la Cuisine : la pizza, le gâteau)
const jobs = games.flatMap(g => (STAGE[g.id]?.variants || [null]).map(v =>
  ({ ...g, v, key: v ? `${g.id}:${v}` : g.id, file: v ? `${g.id}-${v}` : g.id })))

for (const g of jobs) {
  if (only && !only.includes(g.id)) continue
  const st = STAGE[g.key] || { wait: 5000 }
  // `accept` : une partie tirée au sort qui ne convient pas est relancée (6 fois au plus)
  for (let tries = 0; ; tries++) {
    errors.length = 0
    await page.goto(URL)
    await fille(page, st.qui || 'jade')
    if (st.vide) await page.evaluate(k => localStorage.removeItem(k), st.vide) // sa création repart de rien
    await ouvrir(page, g.w, g.id, st.qui || 'jade')
    await page.locator('.opsgo, .tierbtn, .varbtn, .gameroot > *').first().waitFor()
    if (g.v) await page.locator(`.varbtn[data-v="${g.v}"]`).click({ force: true })
    if (await page.locator('.opsgo').count()) await page.locator('.opsgo').click()
    if (await page.locator('.duobtn').count()) await page.locator('.duobtn').first().click({ force: true })
    if (await page.locator('.tierbtn').count()) await page.locator('.tierbtn.tier-' + (st.tier || 'easy')).click({ force: true })
    await page.waitForSelector('.nj-loading', { state: 'detached', timeout: 120000 }).catch(() => {})
    if (st.ready) await page.waitForFunction(st.ready, null, { timeout: 300000, polling: 1000 })
    await page.waitForTimeout(st.wait)
    if (!st.accept || tries >= 5 || await page.evaluate(st.accept)) break
  }
  const arena = page.locator('.gameroot')
  const box = await arena.boundingBox()
  if (st.act) { await st.act(page, box); await page.waitForTimeout(st.after || 1000) }
  await page.addStyleTag({ content: HIDE })
  await page.waitForTimeout(300)
  let png = await page.screenshot({ clip: box })
  // Plusieurs photos : on garde la plus colorée (écart moyen entre canaux)
  if (st.shots) {
    let best = -1
    for (let k = 0; k < st.shots; k++) {
      const shot = k === 0 ? png : await page.screenshot({ clip: box })
      const score = await page.evaluate(async b64 => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
        const c = document.createElement('canvas'); c.width = 160; c.height = 100
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, 160, 100)
        const d = g.getImageData(0, 0, 160, 100).data
        let s = 0
        for (let i = 0; i < d.length; i += 4) s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])
        return s
      }, shot.toString('base64'))
      if (score > best) { best = score; png = shot }
      if (k < st.shots - 1) await page.waitForTimeout(st.every || 500)
    }
  }
  // Recadrage 4:3 et WebP, dans le navigateur (aucune dépendance de plus)
  const webp = await page.evaluate(async ({ b64, zoom, cx, cy, W, H }) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + b64
    await img.decode()
    const iw = img.naturalWidth, ih = img.naturalHeight
    let ch = ih / zoom, cw = ch * 4 / 3
    if (cw > iw / zoom) { cw = iw / zoom; ch = cw * 3 / 4 }
    const x = Math.min(iw - cw, Math.max(0, iw * cx - cw / 2))
    const y = Math.min(ih - ch, Math.max(0, ih * cy - ch / 2))
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const g = c.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, x, y, cw, ch, 0, 0, W, H)
    return c.toDataURL('image/webp', 0.82).split(',')[1]
  }, { b64: png.toString('base64'), zoom: st.zoom || 1, cx: st.cx ?? 0.5, cy: st.cy ?? 0.5, W, H })
  writeFileSync(OUT + g.file + '.webp', Buffer.from(webp, 'base64'))
  console.log(`${errors.length ? '⚠' : '✓'} ${g.file}${errors.length ? ' — ' + errors.join(' | ') : ''}`)
}

// L'affiche d'un jeu à variantes : la moitié du milieu de chacune, côte à
// côte, un filet clair entre les deux
for (const g of games) {
  const vs = STAGE[g.id]?.variants
  if (!vs || (only && !only.includes(g.id))) continue
  const parts = vs.map(v => OUT + `${g.id}-${v}.webp`)
  if (!parts.every(f => existsSync(f))) continue
  const webp = await page.evaluate(async ({ srcs, W, H }) => {
    const c = document.createElement('canvas')
    c.width = W; c.height = H
    const x = c.getContext('2d')
    const w = W / srcs.length
    for (let i = 0; i < srcs.length; i++) {
      const img = new Image()
      img.src = 'data:image/webp;base64,' + srcs[i]
      await img.decode()
      const sw = img.naturalWidth / srcs.length
      x.drawImage(img, (img.naturalWidth - sw) / 2, 0, sw, img.naturalHeight, i * w, 0, w, H)
    }
    x.fillStyle = '#FFFDF6'
    for (let i = 1; i < srcs.length; i++) x.fillRect(i * w - 3, 0, 5, H)
    return c.toDataURL('image/webp', 0.82).split(',')[1]
  }, { srcs: parts.map(f => readFileSync(f).toString('base64')), W, H })
  writeFileSync(OUT + g.id + '.webp', Buffer.from(webp, 'base64'))
  console.log(`✓ ${g.id} (${vs.join(' + ')})`)
}

// La liste des affiches présentes : l'accueil ne demande que celles-là
// (les photos des variantes, « id-variante », ne sont pas des tuiles)
const ids = readdirSync(OUT).filter(f => f.endsWith('.webp') && !f.includes('-')).map(f => f.slice(0, -5)).sort()
writeFileSync('src/core/posters.ts', `/* Les jeux qui ont leur affiche sur l'accueil (public/assets/affiches/).
   Fichier ÉCRIT par scripts/posters.mjs : ne pas le modifier à la main. */
export const POSTERS = new Set<string>(${JSON.stringify(ids)})
`)
console.log(`${ids.length} affiches`)
await browser.close()
kill()
process.exit(0)
