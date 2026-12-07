/* @version 2026-12-07 09:44 */
/* Smoke test : ouvre chaque jeu de la ferme et vérifie qu'il se monte sans
   erreur JavaScript ET qu'il finit de charger (un jeu 3D bloqué sur son
   écran d'attente est un échec). Tablette en paysage, service worker bloqué
   (sa maj auto recharge la page en plein test — piège connu).
   Usage : npm run build && npm run test:smoke */
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

// PORT=… : un autre port quand 4188 est pris (plusieurs sessions en parallèle)
const PORT = Number(process.env.PORT || 4188)
const URL = `http://localhost:${PORT}/`

// Un serveur déjà là sur ce port servirait un AUTRE build : on s'arrête
if (await fetch(URL).then(() => true, () => false)) { console.error(`Le port ${PORT} est déjà pris : arrête ce serveur d'abord, ou PORT=…`); process.exit(1) }

// Serveur de preview sur le build de production
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore', detached: false
})
const kill = () => { try { server.kill() } catch { /* déjà mort */ } }
process.on('exit', kill)

for (let i = 0; ; i++) {
  try {
    const r = await fetch(URL)
    if (r.ok) break
  } catch { /* pas encore prêt */ }
  if (i > 40) { console.error('Le serveur de preview ne répond pas'); process.exit(1) }
  await new Promise(r => setTimeout(r, 250))
}

// Chromium local (sandbox de dev) ou Chrome du runner CI
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH }
    : existsSync(local) ? { executablePath: local }
    : { channel: 'chrome' }),
  args: ['--no-sandbox', '--mute-audio']
})
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 }, // Galaxy Tab A9+ en paysage (CSS px)
  serviceWorkers: 'block'
})
// Muet : les sons coupés par `--mute-audio`, la synthèse vocale neutralisée
// ici (le smoke ne pose pas `__BOT` : il ouvre l'app telle quelle)
await ctx.addInitScript(() => { try { window.speechSynthesis.speak = () => {} } catch { /* pas de synthèse */ } })
const page = await ctx.newPage()
const pageErrors = []
page.on('pageerror', e => pageErrors.push(e.message))

/* L'accueil « Chez elle » (7/12) : « Qui joue ? » au premier chargement (Joyce), puis trois portes ;
   dans un univers, la vignette d'un jeu l'amène au centre du carrousel, son affiche l'ouvre.
   Le Courrier s'ouvre par la boîte aux lettres. */
/** Le carrousel a fini de glisser : le jeu est calé au centre (un toucher pendant le glissé tombe sur la voisine). */
const cale = id => page.waitForFunction(id => {
  const p = document.querySelector('.wr-piste'), el = p?.querySelector('.gc.ici')
  return !!el && el.dataset.id === id && Math.abs(el.offsetLeft + el.offsetWidth / 2 - p.scrollLeft - p.clientWidth / 2) < 2
}, id, { timeout: 10000, polling: 100 })
const entrer = async () => {
  await page.locator('.qui-card, .hm-porte').first().waitFor({ timeout: 15000 })
  if (await page.locator('.qui-card').count()) await page.locator('.qui-card[data-who="joyce"]').click()
  await page.waitForSelector('.hm-porte')
}
await page.goto(URL)
await entrer()
const games = []
for (const w of await page.$$eval('.hm-porte', els => els.map(el => el.dataset.w))) {
  await page.locator(`.hm-porte[data-w="${w}"]`).click()
  await page.waitForSelector('.wr-piste .gc')
  for (const g of await page.$$eval('.wr-piste .gc', els => els.map(el => ({ id: el.dataset.id, name: el.querySelector('.nm')?.textContent || '?' })))) games.push({ w, ...g })
  await page.locator('.ac-maison').click()
}
games.push({ w: 'boite', id: 'courrier', name: 'Le Courrier' })
console.log(`${games.length} jeux à vérifier…`)

const failures = []
for (let i = 0; i < games.length; i++) {
  pageErrors.length = 0
  await page.goto(URL)
  await entrer()
  if (games[i].w === 'boite') await page.locator('.hm-boite').click()
  else {
    await page.locator(`.hm-porte[data-w="${games[i].w}"]`).click()
    await page.locator(`.wr-badge[data-id="${games[i].id}"]`).click()
    await cale(games[i].id)
    await page.locator(`.gc.ici[data-id="${games[i].id}"]`).click()
  }
  // Un jeu à calculs (le Potager) demande d'abord ses opérations : on garde
  // celles par défaut et on passe (27/09)
  // (un jeu sans niveau, 30/09, démarre directement : on attend le jeu lui-même)
  await page.locator('.opsgo, .tierbtn.tier-easy, .varbtn, .gameroot > *').first().waitFor()
  // Plusieurs jeux sous une tuile (la Cuisine, 27/10) : chacun est vérifié
  const vs = await page.$$eval('.varbtn', els => els.map(el => el.dataset.v))
  if (vs.length && games[i].v === undefined) {
    games.splice(i + 1, 0, ...vs.slice(1).map(v => ({ ...games[i], v })))
    games[i].v = vs[0]
  }
  if (games[i].v) await page.locator(`.varbtn[data-v="${games[i].v}"]`).click()
  if (await page.locator('.opsgo').count()) await page.locator('.opsgo').click()
  // La difficulté se choisit dans le jeu : on prend la douce (comme Jade)
  if (await page.locator('.tierbtn').count()) await page.locator('.tierbtn.tier-easy').click()
  // Laisse le temps au jeu de se monter (la 3D charge three.js à la demande)
  await page.waitForTimeout(1600)
  const mounted = await page.$eval('.gameroot', el => el.children.length > 0).catch(() => false)
  // L'écran d'attente doit avoir disparu : sinon le chargement 3D a échoué en silence
  const loaded = await page.waitForSelector('.nj-loading', { state: 'detached', timeout: 12000 })
    .then(() => true).catch(() => false)
  if (pageErrors.length || !mounted || !loaded) {
    failures.push({ game: games[i], errors: [...pageErrors], mounted, loaded })
    console.error(`✗ ${games[i].name}${games[i].v ? ' (' + games[i].v + ')' : ''} — monté: ${mounted}, chargé: ${loaded}, erreurs: ${pageErrors.join(' | ') || 'aucune'}`)
  } else {
    console.log(`✓ ${games[i].name}${games[i].v ? ' (' + games[i].v + ')' : ''}`)
  }
}

await browser.close()
kill()

if (failures.length) {
  console.error(`\n${failures.length} jeu(x) en échec`)
  process.exit(1)
}
console.log(`\nTous les ${games.length} jeux se montent sans erreur 🎉`)
