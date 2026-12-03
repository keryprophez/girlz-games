import { describe, expect, it } from 'vitest'
import * as C from 'cannon-es'
import {
  BOARD_R, DOM_H, MAX_DOMINOS, SPACING, createDominoWorld, packDominos,
  presetHeart, presetSpiral, presetWave, readDominos, sampleStroke, type DominoSpec
} from './dominos'

function simulateFall(specs: readonly DominoSpec[], maxSeconds = 11): number {
  const { world, bodies } = createDominoWorld(C, specs)
  const up = new C.Vec3(0, 1, 0)
  const steps = Math.round(maxSeconds * 120)
  for (let s = 0; s < steps; s++) {
    world.step(1 / 120)
    if (s % 24 === 23) {
      let c = 0
      for (const b of bodies) if (b.quaternion.vmult(up).y < 0.72) c++
      if (c === bodies.length) return c
    }
  }
  let fallen = 0
  for (const b of bodies) if (b.quaternion.vmult(up).y < 0.72) fallen++
  return fallen
}

describe('dominos : placement, motifs et sauvegarde', () => {
  it('échantillonne un tracé avec un espacement régulier et une orientation tangente', () => {
    const pts = Array.from({ length: 40 }, (_, i) => ({ x: -4 + i * 0.2, z: 0 }))
    const added = sampleStroke(pts, [], { color: 2 })
    expect(added.length).toBeGreaterThanOrEqual(10)
    for (let i = 1; i < added.length; i++) {
      const dist = Math.hypot(added[i].x - added[i - 1].x, added[i].z - added[i - 1].z)
      expect(dist).toBeGreaterThanOrEqual(SPACING * 0.9)
      expect(dist).toBeLessThanOrEqual(SPACING * 1.15)
      expect(Math.abs(added[i].ang)).toBeLessThan(0.05)
    }
  })

  it('les trois motifs sont dans le plateau et chaque domino atteint le suivant en tombant', () => {
    for (const list of [presetSpiral(), presetHeart(), presetWave()]) {
      expect(list.length).toBeGreaterThanOrEqual(20)
      expect(list.length).toBeLessThanOrEqual(MAX_DOMINOS)
      expect(list.some(d => d.chime)).toBe(true)
      for (const d of list) expect(Math.hypot(d.x, d.z)).toBeLessThanOrEqual(BOARD_R + 0.01)
      for (let i = 1; i < list.length; i++) {
        const dist = Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z)
        // Strictement plus petit que la hauteur d'un domino : la chute touche toujours le suivant
        expect(dist).toBeLessThan(DOM_H * 0.85)
      }
    }
  })

  it('sauvegarde et relit prudemment un circuit', () => {
    const src = presetWave()
    const packed = packDominos(src)
    const back = readDominos(packed)
    expect(back.length).toBe(src.length)
    expect(back[0].color).toBe(src[0].color)
    expect(readDominos(null)).toEqual([])
    expect(readDominos({ d: [['bad']] })).toEqual([])
  })

  it('fait tomber 100 % des dominos sur les trois motifs (vague, cœur, spirale) et ne traverse pas un trou', () => {
    for (const list of [presetWave(), presetHeart(), presetSpiral()]) {
      expect(simulateFall(list, 11)).toBe(list.length)
    }
    const left = sampleStroke([{ x: -5, z: 0 }, { x: -1.5, z: 0 }], [], { color: 0 })
    const right = sampleStroke([{ x: 1.5, z: 0 }, { x: 5, z: 0 }], left, { color: 1 })
    const gap = [...left, ...right]
    expect(simulateFall(gap, 4)).toBe(left.length)
  }, 15_000)
})
