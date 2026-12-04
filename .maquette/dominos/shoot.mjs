// Les captures de la maquette au format de la tablette (1280 × 800 à la densité 1,5), vraie carte graphique.
// node .maquette/dominos/shoot.mjs <dossier>   (le serveur de la maquette tourne sur le port 5199)
import { chromium } from 'playwright-core'
const OUT = process.argv[2]
const t0 = Date.now()
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--use-angle=d3d11'] })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 })).newPage()
page.on('pageerror', e => console.log('ERREUR', String(e)))
page.on('console', m => { if (m.text().startsWith('INFO') || m.type() === 'error') console.log(m.text()) })
for (const s of ['construire', 'cascade', 'fin']) {
  await page.goto('http://localhost:5199/index.html?hq&s=' + s)
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 })
  await page.waitForTimeout(1800)
  await page.screenshot({ path: `${OUT}/dm-${s}.png` })
  console.log(`✓ ${s} [${Math.round((Date.now() - t0) / 1000)} s]`)
}
await browser.close()
