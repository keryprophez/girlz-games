import { describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { disposeTree, fixedStep, markSharedGpu } from './three3d'

describe('three3d : nettoyage GPU protégé', () => {
  it('libère les ressources propres à la scène sans détruire les prototypes partagés', () => {
    const root = new THREE.Group()

    const ownGeo = new THREE.BoxGeometry(1, 1, 1)
    const ownTex = new THREE.Texture()
    const ownMat = new THREE.MeshStandardMaterial({ map: ownTex })
    const ownGeoSpy = vi.spyOn(ownGeo, 'dispose')
    const ownTexSpy = vi.spyOn(ownTex, 'dispose')
    const ownMatSpy = vi.spyOn(ownMat, 'dispose')
    root.add(new THREE.Mesh(ownGeo, ownMat))

    const sharedGeo = new THREE.SphereGeometry(1, 8, 8)
    const sharedTex = new THREE.Texture()
    const clonedMat = new THREE.MeshStandardMaterial({ map: sharedTex })
    markSharedGpu(sharedGeo)
    markSharedGpu(sharedTex)
    const sharedGeoSpy = vi.spyOn(sharedGeo, 'dispose')
    const sharedTexSpy = vi.spyOn(sharedTex, 'dispose')
    const clonedMatSpy = vi.spyOn(clonedMat, 'dispose')
    root.add(new THREE.Mesh(sharedGeo, clonedMat))

    disposeTree(THREE, root)

    expect(ownGeoSpy).toHaveBeenCalledTimes(1)
    expect(ownTexSpy).toHaveBeenCalledTimes(1)
    expect(ownMatSpy).toHaveBeenCalledTimes(1)
    expect(sharedGeoSpy).not.toHaveBeenCalled()
    expect(sharedTexSpy).not.toHaveBeenCalled()
    expect(clonedMatSpy).toHaveBeenCalledTimes(1)
    expect(root.children.length).toBe(0)
  })
})

describe('three3d : fixedStep', () => {
  it('accumule les petits pas et borne les gros sauts (pas de spirale de la mort)', () => {
    const step = fixedStep(0.1, 3)
    let ticks = 0
    step(0.05, () => ticks++)
    expect(ticks).toBe(0)
    step(0.06, () => ticks++)
    expect(ticks).toBe(1)
    step(5, () => ticks++)
    expect(ticks).toBe(4) // 3 pas max malgré un saut de 5 s
  })
})
