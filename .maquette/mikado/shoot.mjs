// @version 2026-12-05 16:36
// Les captures de la maquette du Mikado, au format de la tablette (1280 × 800,
// densité 1,5), dans un vrai Chrome sur la carte graphique (PIEGES.md :
// « Juger un mouvement sans carte graphique »).
//   node .maquette/mikado/shoot.mjs captures   → .maquette/mikado/captures/*.png
//   node .maquette/mikado/shoot.mjs mesure     → la physique, processeur ralenti ×4
// Le serveur : node node_modules/vite/bin/vite.js --config .maquette/mikado/vite.config.mjs (port 4189)
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const OUT = fileURLToPath(new URL('./captures/', import.meta.url))
mkdirSync(OUT, { recursive: true })
const BASE = 'http://localhost:4189/index.html?hq&'
const mode = process.argv[2] ?? 'captures'
const only = process.argv[3]
const t0 = Date.now()
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s]`, ...a)

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--mute-audio'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, serviceWorkers: 'block' })
const page = await ctx.newPage()
page.on('pageerror', e => log('ERREUR', String(e)))
page.on('console', m => { if (m.type() === 'error') log('console', m.text()) })
await page.goto('about:blank')
log('rendu :', await page.evaluate(() => {
  const c = document.createElement('canvas').getContext('webgl2')
  const x = c.getExtension('WEBGL_debug_renderer_info')
  return x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'
}))

const ready = () => page.waitForFunction(() => window.__ready || window.__erreur, null, { timeout: 90000, polling: 500 })

if (mode === 'captures') {
  const shots = [
    ['A-tas', 'look=a&vue=tas'],
    ['A-tire', 'look=a&vue=tire'],
    ['B-tas', 'look=b&vue=tas']
  ].filter(([n]) => !only || only.split(',').includes(n))
  for (const [name, query] of shots) {
    await page.goto(BASE + query)
    await ready()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: OUT + name + '.png' })
    log('✓', name, JSON.stringify(await page.evaluate(() => window.__tas ?? window.__erreur)))
  }
} else {
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  for (const n of [16, 24, 30]) {
    await page.goto(BASE + `look=a&vue=mesure&n=${n}`)
    await ready()
    log(`n=${n} tas`, JSON.stringify(await page.evaluate(() => window.__tas ?? window.__erreur)))
    log(`n=${n} tirages`, JSON.stringify(await page.evaluate(() => window.__mesure)))
  }
}
await browser.close()
log('fini')
