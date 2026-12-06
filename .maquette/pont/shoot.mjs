/* @version 2026-12-05 14:05 */
// Les trois vues de la maquette, au format de la tablette (1280 × 800, densité 1,5).
// Serveur : npx vite .maquette/pont --port 4191 --strictPort  (config à côté)
// node .maquette/pont/shoot.mjs   → .maquette/pont/<vue>.png
import { chromium } from 'playwright-core'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ici = dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 4191
const vues = (process.env.VUES || 'construire,traverser,casser').split(',')
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' })).newPage()
page.on('pageerror', e => console.log('ERREUR', String(e)))
page.on('console', m => { if (m.type() === 'error') console.log('console', m.text()) })
for (const v of vues) {
  const t0 = Date.now()
  await page.goto(`http://localhost:${PORT}/index.html?hq&vue=${v}`)
  await page.waitForFunction(() => window.__ready || document.body.dataset.erreur, null, { timeout: 60000 })
  const err = await page.evaluate(() => document.body.dataset.erreur)
  if (err) { console.log('✗', v, err); continue }
  await page.screenshot({ path: join(ici, v + '.png') })
  console.log('✓', v, ((Date.now() - t0) / 1000).toFixed(1) + ' s')
}
await browser.close()
