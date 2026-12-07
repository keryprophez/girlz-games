/* @version 2026-12-07 17:50 */
import type { Stage, T3 } from './three3d'
import { woodTex } from './three3d'
import { critterKit, type Critter, type CritterKit } from './critters'
import { bezierAt, bezierTan, type RailNet, type StationDef } from './aiguillages'

/* Scène 3D des Aiguillages de la Ferme — un réseau de trains en bois (esprit
   Brio) posé sur un pré entouré d'un cadre en bois clair, un tunnel en pierre
   à gauche, des rails en hêtre gravés de deux rainures, des aiguillages à
   disque lumineux et flèche dorée, et les petites gares colorées où chaque
   animal de la ferme attend son train. */

type Mesh = import('three').Mesh
type Group = import('three').Group
type StdMat = import('three').MeshStandardMaterial

export interface SwitchVisual {
  id: number
  hit: Mesh
  knob: Group
  arrowYaw: [number, number]
  curYaw: number
  pulse: number
}

export interface StationVisual {
  def: StationDef
  critter: Critter
  flag: Mesh
  jump: number
  baseY: number
}

export interface TrainVisual {
  id: number
  stationId: number
  group: Group
  wheels: Mesh[]
  smokeT: number
}

export interface RailWorld {
  root: Group
  kit: CritterKit
  switches: SwitchVisual[]
  stations: StationVisual[]
  segGlows: Mesh[]
  makeTrain(id: number, station: StationDef): TrainVisual
  removeTrain(tv: TrainVisual): void
  updateSwitchColors(dirs: readonly number[]): void
  dispose(): void
}

function buildTrackRibbon(T: T3, seg: RailNet['segs'][number], width: number, y: number): import('three').BufferGeometry {
  const N = 26
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= N; i++) {
    const u = i / N
    const [x, z] = bezierAt(seg.pts, u)
    const [tx, tz] = bezierTan(seg.pts, u)
    const nx = -tz, nz = tx
    pos.push(x - nx * width / 2, y, z - nz * width / 2, x + nx * width / 2, y, z + nz * width / 2)
    uv.push(0, u * seg.len * 1.4, 1, u * seg.len * 1.4)
    if (i > 0) {
      const k = (i - 1) * 2
      // Ordre CCW vu d'en haut (+y) : (k+1 - k) = +z, (k+2 - k) = +x → (+z)×(+x) = +y
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Texture d'un rail en bois Brio : deux rainures sombres dans du hêtre clair. */
function railTex(T: T3): import('three').CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#C99E68'
  g.fillRect(0, 0, 128, 128)
  // Veinage doux
  g.fillStyle = 'rgba(130,85,40,0.12)'
  for (let i = 0; i < 16; i++) g.fillRect(i * 8, 0, 3, 128)
  // Traverses
  g.fillStyle = 'rgba(110,70,35,0.22)'
  for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 6)
  // Les deux rainures des roues
  g.fillStyle = '#6E4926'
  g.fillRect(24, 0, 16, 128)
  g.fillRect(88, 0, 16, 128)
  g.fillStyle = '#8F6438'
  g.fillRect(24, 0, 3, 128)
  g.fillRect(88, 0, 3, 128)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

export function buildRailWorld(stage: Stage, net: RailNet): RailWorld {
  const T = stage.T
  const root = new T.Group()
  stage.scene.add(root)

  const kit = critterKit(T)
  const disposables: { dispose(): void }[] = []
  const keep = <R extends { dispose(): void }>(r: R) => { disposables.push(r); return r }

  // Table de jeu en pré vert entourée d'un cadre en bois (élargie pour aérer l'entrée)
  const meadow = new T.Mesh(
    keep(new T.BoxGeometry(14.0, 0.35, 8.8)),
    keep(new T.MeshStandardMaterial({ color: 0x629944, roughness: 0.92 }))
  )
  meadow.position.set(0, -0.175, 0)
  meadow.receiveShadow = true
  root.add(meadow)

  const borderMat = keep(new T.MeshStandardMaterial({ map: stage.keep(woodTex(T, '#9F6D3F', 2)), roughness: 0.65 }))
  for (const [w, d, x, z] of [
    [14.4, 0.32, 0, -4.52], [14.4, 0.32, 0, 4.52],
    [0.32, 8.8, -7.12, 0], [0.32, 8.8, 7.12, 0]
  ]) {
    const b = new T.Mesh(keep(new T.BoxGeometry(w, 0.52, d)), borderMat)
    b.position.set(x, 0.04, z)
    b.castShadow = true; b.receiveShadow = true
    root.add(b)
  }

  // Petite colline et tunnel en pierre tout à gauche (loin du premier aiguillage)
  const hill = new T.Mesh(
    keep(new T.SphereGeometry(1.75, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    keep(new T.MeshStandardMaterial({ color: 0x568C3B, roughness: 0.92 }))
  )
  hill.scale.set(0.7, 0.68, 0.95)
  hill.position.set(-6.45, -0.05, 0)
  hill.receiveShadow = true; hill.castShadow = true
  root.add(hill)

  const stoneMat = keep(new T.MeshStandardMaterial({ color: 0x7A746C, roughness: 0.88 }))
  const arch = new T.Mesh(keep(new T.TorusGeometry(0.62, 0.16, 10, 20, Math.PI)), stoneMat)
  arch.rotation.y = Math.PI / 2
  arch.position.set(-5.55, 0.05, 0)
  arch.castShadow = true
  root.add(arch)

  const darkHole = new T.Mesh(
    keep(new T.CircleGeometry(0.56, 18, 0, Math.PI)),
    keep(new T.MeshBasicMaterial({ color: 0x161214 }))
  )
  darkHole.rotation.y = Math.PI / 2
  darkHole.position.set(-5.62, 0.05, 0)
  root.add(darkHole)

  // Rails en bois + ruban lumineux discret pour montrer la voie active
  const rTex = stage.keep(railTex(T))
  const trackMat = keep(new T.MeshStandardMaterial({ map: rTex, roughness: 0.62, side: T.DoubleSide }))
  const segGlows: Mesh[] = []
  for (const seg of net.segs) {
    const rail = new T.Mesh(keep(buildTrackRibbon(T, seg, 0.72, 0.04)), trackMat)
    rail.receiveShadow = true
    root.add(rail)

    const glowMat = keep(new T.MeshBasicMaterial({ color: 0xFFE066, transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide }))
    const glow = new T.Mesh(keep(buildTrackRibbon(T, seg, 0.24, 0.055)), glowMat)
    root.add(glow)
    segGlows.push(glow)
  }

  // Aiguillages tactiles (disque bois plus grand + flèche dorée bien lisible + zone de clic généreuse)
  const swBaseGeo = keep(new T.CylinderGeometry(0.54, 0.6, 0.13, 24))
  const swRingGeo = keep(new T.TorusGeometry(0.56, 0.055, 10, 24))
  const swBaseMat = keep(new T.MeshStandardMaterial({ color: 0xD89B4A, roughness: 0.45 }))
  const swRingMat = keep(new T.MeshStandardMaterial({ color: 0xFFE27A, emissive: 0xB88212, emissiveIntensity: 0.4, roughness: 0.28 }))
  const arrowShaftGeo = keep(new T.BoxGeometry(0.17, 0.08, 0.44))
  const arrowHeadGeo = keep(new T.ConeGeometry(0.24, 0.34, 4))
  const arrowMat = keep(new T.MeshStandardMaterial({ color: 0xFFF5B8, emissive: 0xD89618, emissiveIntensity: 0.5, roughness: 0.22 }))
  const hitGeo = keep(new T.CylinderGeometry(1.1, 1.1, 0.65, 14))
  const hitMat = keep(new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))

  const switches: SwitchVisual[] = net.switches.map(sw => {
    const g = new T.Group()
    g.position.set(sw.pos[0], 0.04, sw.pos[1])
    root.add(g)

    const base = new T.Mesh(swBaseGeo, swBaseMat)
    base.position.y = 0.05
    base.castShadow = true; base.receiveShadow = true
    g.add(base)

    const ring = new T.Mesh(swRingGeo, swRingMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.12
    g.add(ring)

    const knob = new T.Group()
    knob.position.y = 0.14
    const shaft = new T.Mesh(arrowShaftGeo, arrowMat)
    shaft.position.z = -0.05
    const head = new T.Mesh(arrowHeadGeo, arrowMat)
    head.rotation.x = Math.PI / 2
    head.rotation.y = Math.PI / 4
    head.position.z = 0.22
    knob.add(shaft, head)
    g.add(knob)

    const hit = new T.Mesh(hitGeo, hitMat)
    hit.position.y = 0.25
    hit.userData.switchId = sw.id
    g.add(hit)

    // Angle des deux branches sortantes
    const tan0 = bezierTan(net.segs[sw.out[0]].pts, 0.12)
    const tan1 = bezierTan(net.segs[sw.out[1]].pts, 0.12)
    const yaw0 = Math.atan2(tan0[0], tan0[1])
    const yaw1 = Math.atan2(tan1[0], tan1[1])
    knob.rotation.y = yaw0
    return { id: sw.id, hit, knob, arrowYaw: [yaw0, yaw1], curYaw: yaw0, pulse: 0 }
  })

  // Gares colorées + animaux de la ferme sur le quai
  const platGeo = keep(new T.BoxGeometry(1.45, 0.14, 1.35))
  const houseGeo = keep(new T.BoxGeometry(0.95, 0.72, 0.85))
  const roofGeo = keep(new T.ConeGeometry(0.84, 0.56, 4))
  const poleGeo = keep(new T.CylinderGeometry(0.03, 0.03, 1.1, 8))
  const flagGeo = keep(new T.BoxGeometry(0.45, 0.26, 0.03))
  const platMat = keep(new T.MeshStandardMaterial({ color: 0xDFCFAF, roughness: 0.8 }))
  const wallMat = keep(new T.MeshStandardMaterial({ color: 0xF2E9DA, roughness: 0.75 }))

  const stations: StationVisual[] = net.stations.map(st => {
    const g = new T.Group()
    g.position.set(st.pos[0] + 0.55, 0, st.pos[1])
    root.add(g)

    const plat = new T.Mesh(platGeo, platMat)
    plat.position.y = 0.07
    plat.receiveShadow = true; plat.castShadow = true
    g.add(plat)

    // Tapis de la couleur du train
    const matCol = keep(new T.MeshStandardMaterial({ color: st.color, roughness: 0.55 }))
    const matRoof = keep(new T.MeshStandardMaterial({ color: st.roof, roughness: 0.5 }))
    const strip = new T.Mesh(keep(new T.BoxGeometry(0.28, 0.03, 1.28)), matCol)
    strip.position.set(-0.56, 0.15, 0)
    g.add(strip)

    const house = new T.Mesh(houseGeo, wallMat)
    house.position.set(0.25, 0.5, 0)
    house.castShadow = true; house.receiveShadow = true
    g.add(house)

    const roof = new T.Mesh(roofGeo, matRoof)
    roof.rotation.y = Math.PI / 4
    roof.position.set(0.25, 1.12, 0)
    roof.castShadow = true
    g.add(roof)

    const pole = new T.Mesh(poleGeo, borderMat)
    pole.position.set(-0.42, 0.62, -0.48)
    g.add(pole)

    const flag = new T.Mesh(flagGeo, matCol)
    flag.position.set(-0.2, 1.0, -0.48)
    g.add(flag)

    // L'animal de la ferme attend devant la gare, tourné vers les rails
    const critter = kit.make(st.animal, 0.72)
    critter.obj.position.set(-0.36, 0.14, 0.22)
    critter.obj.rotation.y = -Math.PI / 2 + 0.25
    g.add(critter.obj)

    return { def: st, critter, flag, jump: 0, baseY: 0.14 }
  })

  // Petit décor de ferme au fond uniquement : aucun arbre devant les rails ni près du 1er aiguillage
  const treeSpots: [number, number, number][] = [
    [-6.1, -3.55, 0.95], [-3.6, -3.75, 0.85], [-0.8, -3.85, 0.9],
    [2.1, -3.85, 0.82], [5.8, -3.85, 0.85], [6.1, 3.85, 0.85]
  ]
  const trunkIm = new T.InstancedMesh(keep(new T.CylinderGeometry(0.11, 0.15, 0.65, 8)), borderMat, treeSpots.length)
  const crownIm = new T.InstancedMesh(keep(new T.SphereGeometry(0.48, 12, 10)), keep(new T.MeshStandardMaterial({ color: 0x3F7E34, roughness: 0.88 })), treeSpots.length)
  trunkIm.castShadow = true; crownIm.castShadow = true
  const m4 = new T.Matrix4(), q = new T.Quaternion(), pos3 = new T.Vector3(), sc3 = new T.Vector3()
  treeSpots.forEach(([x, z, s], i) => {
    pos3.set(x, 0.32 * s, z); sc3.set(s, s, s); m4.compose(pos3, q, sc3); trunkIm.setMatrixAt(i, m4)
    pos3.set(x, 0.82 * s, z); sc3.set(s, s * 1.15, s); m4.compose(pos3, q, sc3); crownIm.setMatrixAt(i, m4)
  })
  root.add(trunkIm, crownIm)

  // Géométries partagées pour tous les trains en bois (aucune fuite)
  const locoBodyGeo = keep(new T.BoxGeometry(0.46, 0.36, 0.72))
  const cabGeo = keep(new T.BoxGeometry(0.48, 0.46, 0.34))
  const roofLocoGeo = keep(new T.BoxGeometry(0.54, 0.08, 0.42))
  const chimGeo = keep(new T.CylinderGeometry(0.08, 0.06, 0.26, 10))
  const wheelGeo = keep(new T.CylinderGeometry(0.12, 0.12, 0.07, 12))
  wheelGeo.rotateZ(Math.PI / 2)
  const bumperGeo = keep(new T.BoxGeometry(0.42, 0.1, 0.08))
  const wagonGeo = keep(new T.BoxGeometry(0.42, 0.26, 0.56))
  const blackMat = keep(new T.MeshStandardMaterial({ color: 0x2B2524, roughness: 0.55 }))
  const goldMat = keep(new T.MeshStandardMaterial({ color: 0xE6B83A, metalness: 0.4, roughness: 0.3 }))
  const trainMats = new Map<string, StdMat>()
  const matOf = (col: string) => {
    let m = trainMats.get(col)
    if (!m) { m = keep(new T.MeshStandardMaterial({ color: col, roughness: 0.42 })); trainMats.set(col, m) }
    return m
  }

  function makeTrain(id: number, st: StationDef): TrainVisual {
    const g = new T.Group()
    const bodyM = matOf(st.color)
    const roofM = matOf(st.roof)

    // Locomotive (avant vers +z)
    const body = new T.Mesh(locoBodyGeo, bodyM)
    body.position.set(0, 0.26, 0.12)
    body.castShadow = true
    const cab = new T.Mesh(cabGeo, bodyM)
    cab.position.set(0, 0.44, -0.1)
    cab.castShadow = true
    const roof = new T.Mesh(roofLocoGeo, roofM)
    roof.position.set(0, 0.7, -0.1)
    roof.castShadow = true
    const chim = new T.Mesh(chimGeo, blackMat)
    chim.position.set(0, 0.54, 0.3)
    const bumper = new T.Mesh(bumperGeo, goldMat)
    bumper.position.set(0, 0.15, 0.5)
    g.add(body, cab, roof, chim, bumper)

    // Petit wagon derrière avec la couleur assortie
    const wagon = new T.Mesh(wagonGeo, roofM)
    wagon.position.set(0, 0.24, -0.66)
    wagon.castShadow = true
    g.add(wagon)

    const wheels: Mesh[] = []
    for (const wz of [0.3, -0.12, -0.5, -0.82]) {
      for (const wx of [-0.24, 0.24]) {
        const w = new T.Mesh(wheelGeo, blackMat)
        w.position.set(wx, 0.12, wz)
        g.add(w)
        wheels.push(w)
      }
    }
    root.add(g)
    return { id, stationId: st.id, group: g, wheels, smokeT: 0 }
  }

  function updateSwitchColors(dirs: readonly number[]) {
    // Marque les segments atteignables depuis l'entrée selon les aiguillages actifs
    const activeSegs = new Set<number>([net.entrySeg])
    let cur = net.segs[net.entrySeg]
    for (let g = 0; g < 8; g++) {
      if (cur.next.kind !== 'switch') break
      const sw = net.switches[cur.next.id]
      const nxt = sw.out[dirs[sw.id] ? 1 : 0]
      activeSegs.add(nxt)
      cur = net.segs[nxt]
    }
    segGlows.forEach((m, i) => {
      const mat = m.material as import('three').MeshBasicMaterial
      mat.opacity = activeSegs.has(i) ? 0.5 : 0.06
    })
  }
  updateSwitchColors(net.switches.map(() => 0))

  return {
    root, kit, switches, stations, segGlows,
    makeTrain,
    removeTrain(tv) { root.remove(tv.group) },
    updateSwitchColors,
    dispose() {
      kit.dispose()
      for (const d of disposables) d.dispose()
    }
  }
}
