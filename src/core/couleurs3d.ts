/* @version 2026-12-07 18:05 */
import type { Stage } from './three3d'
import { woodTex } from './three3d'
import { PIGMENTS, type PigmentId } from './couleurs'

/* Scène 3D de L'Atelier des Couleurs :
   - un établi en bois lumineux devant un mur atelier crème ;
   - les flacons de peinture (3 ou 5) qui se soulèvent et penchent pour verser ;
   - le grand bécher en verre au centre dont le liquide monte et change de teinte ;
   - un caméléon 3D sur sa branche à droite, et sa grande fleur cible qui porte
     la couleur exacte à reproduire (zéro mot à lire). */

type Mesh = import('three').Mesh
type Group = import('three').Group
type StdMat = import('three').MeshStandardMaterial

export interface BottleVisual {
  id: PigmentId
  group: Group
  hit: Mesh
  basePos: import('three').Vector3
  pour: number
}

export interface DropFlight {
  mesh: Mesh
  mat: StdMat
  from: import('three').Vector3
  to: import('three').Vector3
  t: number
  onLand: () => void
}

export interface ColorLab {
  root: Group
  bottles: BottleVisual[]
  beakerPos: import('three').Vector3
  chameleonPos: import('three').Vector3
  setLiquid(level: number, hex: string): void
  setTarget(hex: string): void
  setChameleon(hex: string): void
  launchDrop(bottleId: PigmentId, onLand: () => void): void
  celebrate(): void
  shakeBeaker(): void
  step(dt: number, now: number): void
  dispose(): void
}

export function buildColorLab(stage: Stage, pigments: PigmentId[]): ColorLab {
  const T = stage.T
  const root = new T.Group()
  stage.scene.add(root)

  const disposables: { dispose(): void }[] = []
  const keep = <R extends { dispose(): void }>(r: R) => { disposables.push(r); return r }

  // Établi en bois chaud + fond d'atelier lumineux
  const table = new T.Mesh(
    keep(new T.BoxGeometry(10, 0.4, 5.2)),
    keep(new T.MeshStandardMaterial({ map: stage.keep(woodTex(T, '#C89B6B', 2)), roughness: 0.62 }))
  )
  table.position.set(0, -0.2, 0)
  table.receiveShadow = true
  root.add(table)

  const backWall = new T.Mesh(
    keep(new T.PlaneGeometry(14, 7)),
    keep(new T.MeshStandardMaterial({ color: 0xF5EFE2, roughness: 0.92 }))
  )
  backWall.position.set(0, 2.6, -2.5)
  backWall.receiveShadow = true
  root.add(backWall)

  // Grand bécher en verre au centre (verre simulé sans transmission : rapide sur Adreno 619)
  const beakerPos = new T.Vector3(0.1, 0, -0.15)
  const beakerG = new T.Group()
  beakerG.position.copy(beakerPos)
  root.add(beakerG)

  // Dessous de verre en bois foncé pour ancrer le bécher visuellement
  const coaster = new T.Mesh(
    keep(new T.CylinderGeometry(0.76, 0.79, 0.06, 28)),
    keep(new T.MeshStandardMaterial({ color: 0x7A5332, roughness: 0.72 }))
  )
  coaster.position.y = 0.03
  coaster.receiveShadow = true
  beakerG.add(coaster)

  const glassMat = keep(new T.MeshPhysicalMaterial({
    color: 0xD8EEFF, roughness: 0.1, metalness: 0.08, transparent: true, opacity: 0.34,
    depthWrite: false, side: T.DoubleSide
  }))
  const glass = new T.Mesh(keep(new T.CylinderGeometry(0.68, 0.62, 1.38, 28, 1, true)), glassMat)
  glass.position.y = 0.75
  const glassBottom = new T.Mesh(keep(new T.CylinderGeometry(0.62, 0.62, 0.06, 28)), glassMat)
  glassBottom.position.y = 0.07
  const rim = new T.Mesh(
    keep(new T.TorusGeometry(0.68, 0.04, 10, 28)),
    keep(new T.MeshStandardMaterial({ color: 0xDCEAF5, roughness: 0.2, transparent: true, opacity: 0.85 }))
  )
  rim.rotation.x = Math.PI / 2
  rim.position.y = 1.44
  beakerG.add(glass, glassBottom, rim)

  // Graduations blanches sur le devant du bécher
  const tickMat = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.55 }))
  const tickGeo = keep(new T.BoxGeometry(0.16, 0.02, 0.02))
  for (let i = 1; i <= 3; i++) {
    const tk = new T.Mesh(tickGeo, tickMat)
    tk.position.set(0, 0.25 + i * 0.28, 0.65)
    beakerG.add(tk)
  }

  // Liquide animé dans le bécher
  const liqMat = keep(new T.MeshStandardMaterial({ color: 0xEAF3FA, roughness: 0.22, metalness: 0.05 }))
  const liqGeo = keep(new T.CylinderGeometry(0.6, 0.56, 1, 26))
  liqGeo.translate(0, 0.5, 0)
  const liquid = new T.Mesh(liqGeo, liqMat)
  liquid.position.y = 0.07
  liquid.scale.set(1, 0.001, 1)
  liquid.visible = false
  beakerG.add(liquid)

  let liqLevel = 0, liqTargetLevel = 0
  const liqColor = new T.Color(0xEAF3FA), liqTargetColor = new T.Color(0xEAF3FA)
  let beakerShake = 0, beakerSlosh = 0

  // Flacons de peinture à gauche / devant en demi-cercle
  const bottleBodyGeo = keep(new T.CylinderGeometry(0.24, 0.27, 0.68, 20))
  const bottleNeckGeo = keep(new T.CylinderGeometry(0.11, 0.16, 0.18, 16))
  const bottleCapGeo = keep(new T.CylinderGeometry(0.12, 0.11, 0.14, 14))
  const bottleHitGeo = keep(new T.CylinderGeometry(0.42, 0.42, 1.1, 12))
  const hitMat = keep(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  const corkMat = keep(new T.MeshStandardMaterial({ color: 0xB88954, roughness: 0.85 }))

  const bottles: BottleVisual[] = pigments.map((id, i) => {
    const n = pigments.length
    const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1 // -1 .. +1
    const bx = -2.05 + (i % 2) * 0.62 + (n === 3 ? 0.18 : 0)
    const bz = u * 1.15 + 0.08
    const basePos = new T.Vector3(bx, 0, bz)
    const g = new T.Group()
    g.position.copy(basePos)
    root.add(g)

    const pMat = keep(new T.MeshStandardMaterial({ color: PIGMENTS[id].hex, roughness: 0.28, metalness: 0.05 }))
    const inner = new T.Mesh(bottleBodyGeo, pMat)
    inner.position.y = 0.36
    inner.castShadow = true; inner.receiveShadow = true
    const neck = new T.Mesh(bottleNeckGeo, glassMat)
    neck.position.y = 0.77
    const cap = new T.Mesh(bottleCapGeo, corkMat)
    cap.position.y = 0.9
    cap.castShadow = true
    const hit = new T.Mesh(bottleHitGeo, hitMat)
    hit.position.y = 0.5
    hit.userData.pigmentId = id
    g.add(inner, neck, cap, hit)

    return { id, group: g, hit, basePos, pour: 0 }
  })

  // À droite : la branche, le Caméléon 3D et sa grande fleur cible
  const chamPos = new T.Vector3(2.25, 0.68, -0.1)
  const perchG = new T.Group()
  perchG.position.set(2.2, 0, -0.1)
  root.add(perchG)

  const branchMat = keep(new T.MeshStandardMaterial({ color: 0x6D4A2E, roughness: 0.85 }))
  const post = new T.Mesh(keep(new T.CylinderGeometry(0.11, 0.15, 0.72, 12)), branchMat)
  post.position.set(0.1, 0.36, -0.05)
  post.castShadow = true
  const branch = new T.Mesh(keep(new T.CylinderGeometry(0.08, 0.1, 1.8, 12)), branchMat)
  branch.rotation.z = Math.PI / 2 - 0.12
  branch.position.set(0.0, 0.68, 0)
  branch.castShadow = true
  perchG.add(post, branch)

  // Le Caméléon 3D (posé solidement sur sa branche avec ses quatre pattes)
  const chamBaseY = 0.54
  const chamG = new T.Group()
  chamG.position.set(-0.08, chamBaseY, 0.04)
  chamG.rotation.y = -0.55
  perchG.add(chamG)

  const chamMat = keep(new T.MeshStandardMaterial({ color: 0x56A844, roughness: 0.48 }))
  const chamColor = new T.Color(0x56A844), chamTargetColor = new T.Color(0x56A844)

  const cBody = new T.Mesh(keep(new T.SphereGeometry(0.36, 20, 16)), chamMat)
  cBody.scale.set(1.22, 0.88, 0.8)
  cBody.position.set(0, 0.34, 0)
  cBody.castShadow = true
  chamG.add(cBody)

  // Quatre petites pattes qui agrippent la branche
  const legGeo = keep(new T.CapsuleGeometry(0.06, 0.14, 4, 8))
  for (const [lx, lz] of [[-0.2, 0.16], [-0.2, -0.16], [0.2, 0.16], [0.2, -0.16]]) {
    const leg = new T.Mesh(legGeo, chamMat)
    leg.position.set(lx, 0.14, lz)
    leg.castShadow = true
    chamG.add(leg)
  }

  const cHead = new T.Mesh(keep(new T.SphereGeometry(0.26, 18, 14)), chamMat)
  cHead.scale.set(1.05, 0.95, 0.95)
  cHead.position.set(-0.4, 0.48, 0.04)
  cHead.castShadow = true
  chamG.add(cHead)

  // Casque / crête caractéristique du caméléon
  const crest = new T.Mesh(keep(new T.ConeGeometry(0.15, 0.3, 10)), chamMat)
  crest.position.set(-0.3, 0.71, 0.02)
  crest.rotation.z = -0.35
  chamG.add(crest)

  // Grands yeux indépendants
  const eyeOuterMat = chamMat
  const eyeWhiteMat = keep(new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.25 }))
  const pupilMat = keep(new T.MeshStandardMaterial({ color: 0x1E1A18, roughness: 0.2 }))
  const eyes: Group[] = []
  for (const ez of [-0.17, 0.2]) {
    const eg = new T.Group()
    eg.position.set(-0.48, 0.52, ez)
    const dome = new T.Mesh(keep(new T.SphereGeometry(0.11, 14, 12)), eyeOuterMat)
    const w = new T.Mesh(keep(new T.SphereGeometry(0.08, 12, 10)), eyeWhiteMat)
    w.position.set(-0.06, 0.01, Math.sign(ez) * 0.05)
    const pu = new T.Mesh(keep(new T.SphereGeometry(0.042, 10, 8)), pupilMat)
    pu.position.set(-0.1, 0.01, Math.sign(ez) * 0.075)
    eg.add(dome, w, pu)
    chamG.add(eg)
    eyes.push(eg)
  }

  // Queue en spirale
  const tailCurvePts: import('three').Vector3[] = []
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2.1
    const r = 0.24 * (1 - i / 20)
    tailCurvePts.push(new T.Vector3(0.42 + Math.cos(a) * r, 0.32 - Math.sin(a) * r, -0.02))
  }
  const tailGeo = keep(new T.TubeGeometry(new T.CatmullRomCurve3(tailCurvePts), 24, 0.052, 8, false))
  const tail = new T.Mesh(tailGeo, chamMat)
  tail.castShadow = true
  chamG.add(tail)

  // Grande fleur / médaille CIBLE au-dessus du caméléon : bien dégagée au-dessus de sa tête
  const targetG = new T.Group()
  targetG.position.set(0.05, 2.25, -0.08)
  perchG.add(targetG)
  const targetMat = keep(new T.MeshStandardMaterial({ color: 0xF59024, roughness: 0.35 }))
  const petalGeo = keep(new T.SphereGeometry(0.24, 16, 12))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const pe = new T.Mesh(petalGeo, targetMat)
    pe.scale.set(1, 1, 0.45)
    pe.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0)
    pe.castShadow = true
    targetG.add(pe)
  }
  const centerDisc = new T.Mesh(keep(new T.SphereGeometry(0.27, 18, 14)), targetMat)
  centerDisc.scale.set(1, 1, 0.55)
  targetG.add(centerDisc)
  // Fin halo blanc autour pour bien séparer la cible du mur
  const halo = new T.Mesh(
    keep(new T.CircleGeometry(0.66, 32)),
    keep(new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.65 }))
  )
  halo.position.z = -0.14
  targetG.add(halo)

  // Gouttes en vol (de chaque flacon vers le bécher)
  const dropGeo = keep(new T.SphereGeometry(0.11, 12, 10))
  const drops: DropFlight[] = []
  let chamJump = 0

  function launchDrop(bottleId: PigmentId, onLand: () => void) {
    const b = bottles.find(x => x.id === bottleId)
    if (!b) { onLand(); return }
    b.pour = 1
    const mat = new T.MeshStandardMaterial({ color: PIGMENTS[bottleId].hex, roughness: 0.2 })
    const mesh = new T.Mesh(dropGeo, mat)
    const from = b.basePos.clone().add(new T.Vector3(0.25, 1.05, 0))
    const to = beakerPos.clone().add(new T.Vector3(0, 0.35 + liqTargetLevel * 0.85, 0))
    mesh.position.copy(from)
    root.add(mesh)
    drops.push({ mesh, mat, from, to, t: 0, onLand })
  }

  return {
    root, bottles, beakerPos, chameleonPos: chamPos,
    setLiquid(level, hex) {
      liqTargetLevel = Math.max(0, Math.min(1, level))
      liqTargetColor.set(hex)
      beakerSlosh = 1
    },
    setTarget(hex) { targetMat.color.set(hex) },
    setChameleon(hex) { chamTargetColor.set(hex) },
    launchDrop,
    celebrate() { chamJump = 1.2 },
    shakeBeaker() { beakerShake = 0.5 },
    step(dt, now) {
      // Flacons qui penchent puis reviennent
      for (const b of bottles) {
        if (b.pour > 0) {
          b.pour = Math.max(0, b.pour - dt * 2.4)
          const k = Math.sin(b.pour * Math.PI)
          b.group.position.set(b.basePos.x + k * 0.45, k * 0.42, b.basePos.z * (1 - k * 0.25))
          b.group.rotation.z = -k * 0.95
        } else {
          b.group.position.copy(b.basePos)
          b.group.rotation.z = 0
        }
      }

      // Gouttes en vol
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i]
        d.t = Math.min(1, d.t + dt * 2.6)
        const u = d.t
        d.mesh.position.lerpVectors(d.from, d.to, u)
        d.mesh.position.y += Math.sin(u * Math.PI) * 0.68
        d.mesh.scale.set(0.9, 1.25 - Math.abs(u - 0.5) * 0.4, 0.9)
        if (d.t >= 1) {
          root.remove(d.mesh)
          d.mat.dispose()
          drops.splice(i, 1)
          d.onLand()
        }
      }

      // Liquide du bécher (niveau + couleur + petite onde)
      liqLevel += (liqTargetLevel - liqLevel) * Math.min(1, dt * 8)
      liqColor.lerp(liqTargetColor, Math.min(1, dt * 7))
      liqMat.color.copy(liqColor)
      liquid.visible = liqLevel > 0.01
      if (beakerSlosh > 0) beakerSlosh = Math.max(0, beakerSlosh - dt * 2.5)
      const wobble = 1 + Math.sin(now * 0.015) * 0.04 * beakerSlosh
      liquid.scale.set(wobble, Math.max(0.001, liqLevel * 1.05), wobble)

      if (beakerShake > 0) {
        beakerShake = Math.max(0, beakerShake - dt)
        beakerG.position.x = beakerPos.x + Math.sin(beakerShake * 40) * 0.08 * beakerShake
      } else beakerG.position.x = beakerPos.x

      // Caméléon qui change de couleur, saute et respire
      chamColor.lerp(chamTargetColor, Math.min(1, dt * 5))
      chamMat.color.copy(chamColor)
      if (chamJump > 0) {
        chamJump = Math.max(0, chamJump - dt)
        chamG.position.y = chamBaseY + Math.abs(Math.sin(chamJump * Math.PI * 3)) * 0.42
        chamG.rotation.y = -0.55 + Math.sin(chamJump * Math.PI * 4) * 0.22
      } else {
        chamG.position.y = chamBaseY + Math.sin(now * 0.003) * 0.012
        chamG.rotation.y = -0.55
      }
      // Yeux qui regardent doucement autour
      eyes.forEach((eg, idx) => { eg.rotation.y = Math.sin(now * 0.0018 + idx * 1.7) * 0.25 })
      // Fleur cible qui tourne doucement
      targetG.rotation.z = Math.sin(now * 0.0015) * 0.08
    },
    dispose() {
      for (const d of drops) { root.remove(d.mesh); d.mat.dispose() }
      drops.length = 0
      for (const d of disposables) d.dispose()
    }
  }
}
