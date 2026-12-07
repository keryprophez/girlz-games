/* @version 2026-12-07 07:59 */
/* L'ombre des moteurs de rendu (7/12) : three.js r185 a déprécié
   `PCFSoftShadowMap` et le remplace par `PCFShadowMap` à la PREMIÈRE ombre
   dessinée. Tout rendu préparé avant (`compile`, `compileAsync`, pendant
   l'écran d'attente) prenait une autre variante (`SHADOWMAP_TYPE_BASIC`) et
   se recompilait à la première image : 15 programmes et 0,9 à 1,2 s
   d'image figée aux Perles Miroir (processeur ×4), compté en enveloppant
   `linkProgram`. La même ombre, posée d'avance. */
import { describe, it, expect } from 'vitest'

// Les sources de l'app, lues telles quelles (les tests exclus)
const sources = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe("l'ombre des moteurs de rendu", () => {
  it('aucun ne pose PCFSoftShadowMap', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
    const poses = Object.keys(sources).filter(f => /shadowMap\.type\s*=\s*\w+\.PCFSoftShadowMap/.test(sources[f]))
    expect(poses).toEqual([])
  })
  it('le socle et les portraits posent PCFShadowMap', () => {
    for (const f of ['/src/core/three3d.ts', '/src/core/portraits.ts']) {
      expect(sources[f], f).toMatch(/renderer\.shadowMap\.type = T\.PCFShadowMap/)
    }
  })
})
