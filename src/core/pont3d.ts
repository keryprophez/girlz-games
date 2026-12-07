/* @version 2026-12-07 22:45 */
import type { Stage, T3 } from './three3d'
import { woodTex } from './three3d'
import { pieceKit, type PieceId } from './farm3d'
import {
  H, L, isRoad, pegKey, pegPos, spanKey,
  type Lattice, type Span
} from './pont'

/* 🌉 Scène 3D refaite du Pont du tracteur (7/12) —
   Exit le mur marron plat qui mangeait la moitié de l'écran : place à une vraie
   vallée de ferme lumineuse avec :
   - ciel bleu dégradé et nuages blancs qui dérivent ;
   - rivière turquoise animée (vagues, reflets, nénuphars, roseaux, galets, poisson) ;
   - berges en roche naturelle + pelouse verte rebondie + chemin de terre menant au pont ;
   - tablier en planches transversales avec garde-corps bas en bois (lisible au premier coup d'œil) ;
   - poutres de renfort en hêtre clair avec sabots métalliques et boulons dorés ;
   - guides d'architecte interactifs (cliquables en 1 tap !) et plan d'indice vert translucide ;
   - tracteur animé : vraies roues qui tournent et petite fumée qui sort de la cheminée. */

export type G3 = import('three').Group
export type M3 = import('three').Mesh
export type Mat = import('three').MeshStandardMaterial

export const WATER = -2.05
export const Z_PEG = 0.72
export const WOOD_ROAD = 0xC69258
export const WOOD_BEAM = 0xDDB37B
export const ORANGE = 0xFF9A3C
export const RED = 0xFF3B30

export function restOf(span: Span) {
  const pa = pegPos(...span[0]), pb = pegPos(...span[1])
  return { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, a: Math.atan2(pb.y - pa.y, pb.x - pa.x) }
}

export function stressColor(T: T3, baseHex: number, s: number, out: import('three').Color) {
  if (s < 0.42) return out.setHex(baseHex)
  if (s < 0.74) return out.setHex(baseHex).lerp(new T.Color(ORANGE), (s - 0.42) / 0.32)
  return out.setHex(ORANGE).lerp(new T.Color(RED), Math.min(1, (s - 0.74) / 0.22))
}

/** Texture roche stratifiée chaleureuse (sans répétition grossière ni mur plat). */
function cliffTex(T: T3) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#7E866F')
  grad.addColorStop(0.22, '#9A8772')
  grad.addColorStop(0.65, '#86725E')
  grad.addColorStop(1, '#685848')
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512)
  // Strates douces de pierre
  for (let i = 0; i < 12; i++) {
    const y = 30 + i * 42 + (Math.random() - 0.5) * 14
    g.strokeStyle = i % 2 ? 'rgba(255,244,225,0.12)' : 'rgba(52,38,26,0.14)'
    g.lineWidth = 6 + Math.random() * 10
    g.beginPath(); g.moveTo(0, y)
    g.bezierCurveTo(160, y + (Math.random() - 0.5) * 20, 350, y + (Math.random() - 0.5) * 20, 512, y)
    g.stroke()
  }
  // Pierres rondes incrustées
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * 512, y = 40 + Math.random() * 440, r = 4 + Math.random() * 10
    g.fillStyle = ['#9E9283', '#84786A', '#B0A393'][i % 3]
    g.beginPath(); g.ellipse(x, y, r * 1.4, r * 0.85, (Math.random() - 0.5) * 0.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.14)'
    g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.25, r * 0.6, r * 0.3, 0, 0, Math.PI * 2); g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(0.28, 0.28)
  return t
}

/** Texture d'eau lumineuse avec reflets ondulés (qui défilent dans le courant). */
function waterTex(T: T3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const g = c.getContext('2d')!
  const gr = g.createLinearGradient(0, 0, 0, 256)
  gr.addColorStop(0, '#2C9AD8'); gr.addColorStop(0.5, '#3BB0E6'); gr.addColorStop(1, '#268BC8')
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
  g.strokeStyle = 'rgba(235,250,255,0.34)'
  g.lineWidth = 4; g.lineCap = 'round'
  for (let i = 0; i < 18; i++) {
    const x = Math.random() * 220, y = Math.random() * 240, w = 22 + Math.random() * 34
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(1.2, 4)
  return t
}

/** Texture de tablier de pont : planches de bois transversales et têtes de clous. */
function deckTex(T: T3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = '#C9955B'; g.fillRect(0, 0, 256, 128)
  for (let i = 0; i < 8; i++) {
    const x = i * 32
    g.fillStyle = i % 2 ? 'rgba(255,235,205,0.12)' : 'rgba(90,52,20,0.08)'
    g.fillRect(x, 0, 30, 128)
    g.fillStyle = 'rgba(65,38,16,0.32)'
    g.fillRect(x + 30, 0, 2, 128)
    // Clous discrets
    g.fillStyle = 'rgba(70,64,60,0.45)'
    g.beginPath(); g.arc(x + 15, 16, 2.5, 0, 7); g.arc(x + 15, 112, 2.5, 0, 7); g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export interface GuideMesh {
  span: Span
  key: string
  road: boolean
  mesh: M3
  mat: import('three').MeshBasicMaterial
}

export interface PontWorld {
  wood: import('three').Texture
  deck: import('three').Texture
  waterMap: import('three').Texture
  geo: {
    road: import('three').BufferGeometry
    railPost: import('three').BufferGeometry
    railBar: import('three').BufferGeometry
    beam: import('three').BufferGeometry
    cap: import('three').BufferGeometry
    pin: import('three').BufferGeometry
  }
  mats: Record<
    'cliff' | 'grass' | 'dirt' | 'water' | 'waterSide' | 'foam' | 'bed'
    | 'pin' | 'bolt' | 'nut' | 'rail' | 'bracket'
    | 'dot' | 'ring' | 'cand' | 'glow' | 'ghostRoad' | 'ghostBeam',
    import('three').Material
  >
  sweat: { geo: import('three').BufferGeometry; mat: import('three').Material; shineGeo: import('three').BufferGeometry; shine: import('three').Material }
  decor: { g: G3; side: -1 | 1; dx: number }[]
  clouds: { g: G3; speed: number; baseX: number }[]
  tractor: G3
  tractorWheels: import('three').Object3D[]
  ghost: { road: G3; beam: G3 }
  cands: M3[]
  glow: M3
  river: G3 | null
  dots: Map<string, G3>
  guides: GuideMesh[]
  reeds: M3[]
  fish: { g: G3; t: number; nextAt: number; x0: number }
  plankGroup(road: boolean, mat: import('three').Material, shadow: boolean): G3
  buildRiver(n: number, lat: Lattice): void
  animateEnv(dt: number, t: number, n: number): void
  dispose(): void
}

export async function createPontWorld(stage: Stage): Promise<PontWorld | null> {
  const T = stage.T
  const kit = await pieceKit(T, stage)
  if (!stage.alive) return null

  const cliff = stage.keep(cliffTex(T))
  const wood = stage.keep(woodTex(T, '#D8AD74'))
  wood.wrapS = wood.wrapT = T.RepeatWrapping
  const deck = stage.keep(deckTex(T))
  const waterMap = stage.keep(waterTex(T))
  const keepMat = <M extends import('three').Material>(m: M) => { stage.keep(m); return m }

  const mats: PontWorld['mats'] = {
    cliff: keepMat(new T.MeshStandardMaterial({ map: cliff, roughness: 0.94 })),
    grass: keepMat(new T.MeshStandardMaterial({ color: 0x62A840, roughness: 0.88 })),
    dirt: keepMat(new T.MeshStandardMaterial({ color: 0xC6A270, roughness: 0.95 })),
    water: keepMat(new T.MeshStandardMaterial({ map: waterMap, color: 0x5CC8F5, roughness: 0.14, metalness: 0.08, transparent: true, opacity: 0.88 })),
    waterSide: keepMat(new T.MeshStandardMaterial({ color: 0x2084C2, roughness: 0.2, transparent: true, opacity: 0.78 })),
    foam: keepMat(new T.MeshBasicMaterial({ color: 0xEEFAFF, transparent: true, opacity: 0.85 })),
    bed: keepMat(new T.MeshStandardMaterial({ color: 0x5B5146, roughness: 1 })),
    pin: keepMat(new T.MeshStandardMaterial({ color: 0x4E5560, metalness: 0.55, roughness: 0.35 })),
    bolt: keepMat(new T.MeshStandardMaterial({ color: 0x58626E, metalness: 0.65, roughness: 0.3 })),
    nut: keepMat(new T.MeshStandardMaterial({ color: 0xFFD04A, emissive: 0x9E6E10, emissiveIntensity: 0.35, metalness: 0.35, roughness: 0.35 })),
    rail: keepMat(new T.MeshStandardMaterial({ color: 0x9C6B3B, roughness: 0.72 })),
    bracket: keepMat(new T.MeshStandardMaterial({ color: 0x565E68, metalness: 0.6, roughness: 0.4 })),
    dot: keepMat(new T.MeshBasicMaterial({ color: 0xFFFDF2, transparent: true, opacity: 0.92, depthWrite: false })),
    ring: keepMat(new T.MeshBasicMaterial({ color: 0xFFE27A, transparent: true, opacity: 0.65, depthWrite: false })),
    cand: keepMat(new T.MeshBasicMaterial({ color: 0xFFD34D, transparent: true, opacity: 0.85, depthWrite: false })),
    glow: keepMat(new T.MeshBasicMaterial({ color: 0xFFE66D, transparent: true, opacity: 0.98, depthWrite: false })),
    ghostRoad: keepMat(new T.MeshStandardMaterial({ map: deck, color: 0xFFE184, transparent: true, opacity: 0.78, emissive: 0x8F6412, roughness: 0.7 })),
    ghostBeam: keepMat(new T.MeshStandardMaterial({ map: wood, color: 0xFFE8A3, transparent: true, opacity: 0.74, emissive: 0x7A5410, roughness: 0.7 }))
  }

  const pinGeo = stage.keep(new T.CylinderGeometry(0.088, 0.088, 0.08, 16))
  pinGeo.rotateX(Math.PI / 2); pinGeo.translate(0, 0, 0.66)
  const geo: PontWorld['geo'] = {
    road: stage.keep(new T.BoxGeometry(L * 0.99, H, 1.32)),
    railPost: stage.keep(new T.BoxGeometry(0.06, 0.24, 0.06)),
    railBar: stage.keep(new T.BoxGeometry(L * 0.98, 0.045, 0.045)),
    beam: stage.keep(new T.BoxGeometry(L * 0.96, 0.11, 0.13)),
    cap: stage.keep(new T.BoxGeometry(0.14, 0.14, 0.15)),
    pin: pinGeo
  }

  // Goutte de sueur du « Ouf ! »
  const tear = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * (1 - i / 16)
    return new T.Vector2(Math.max(0.0005, 0.16 * Math.sin(a) * Math.sin(a / 2)), 0.16 * Math.cos(a))
  })
  const sweat: PontWorld['sweat'] = {
    geo: stage.keep(new T.LatheGeometry(tear, 24)),
    mat: keepMat(new T.MeshStandardMaterial({ color: 0x5BB8F5, emissive: 0x1F6FB0, emissiveIntensity: 0.45, roughness: 0.2 })),
    shineGeo: stage.keep(new T.SphereGeometry(0.035, 12, 8)),
    shine: keepMat(new T.MeshBasicMaterial({ color: 0xFFFFFF }))
  }

  // Grand pré vallonné à l'horizon (strictement DERRIÈRE la rivière : bord avant à z = -27.18)
  const far = new T.Mesh(stage.keep(new T.PlaneGeometry(220, 120)), keepMat(new T.MeshStandardMaterial({ color: 0x70B248, roughness: 0.98 })))
  far.rotation.x = -Math.PI / 2; far.position.set(2, H / 2 - 0.04, 0.82 - 28 - 60)
  stage.scene.add(far)

  const hillGeo = stage.keep(new T.SphereGeometry(1, 24, 14))
  for (const [x, z, r, h, c] of [
    [-16, -42, 16, 4.6, 0x7EC05A], [5, -54, 24, 6.8, 0x8AD06B],
    [24, -40, 15, 4.4, 0x7AB856], [-30, -56, 20, 5.8, 0x84C864]
  ] as [number, number, number, number, number][]) {
    const hill = new T.Mesh(hillGeo, keepMat(new T.MeshStandardMaterial({ color: c, roughness: 1 })))
    hill.scale.set(r, h, r * 0.55); hill.position.set(x, -0.6, z)
    stage.scene.add(hill)
  }

  const cloudGeo = stage.keep(new T.SphereGeometry(1, 14, 10))
  const cloudMat = keepMat(new T.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 1, emissive: 0xDDEEFF, emissiveIntensity: 0.35 }))
  const clouds: PontWorld['clouds'] = []
  for (const [bx, y, z, s, spd] of [
    [-9, 3.8, -22, 0.85, 0.22], [2.5, 4.4, -26, 1.0, 0.16], [12, 3.6, -21, 0.8, 0.25], [-19, 4.2, -25, 0.95, 0.19]
  ]) {
    const cg = new T.Group()
    for (const [ox, oy, rx, ry] of [[-0.9, -0.1, 0.95, 0.65], [0, 0.2, 1.3, 0.9], [1.0, -0.05, 0.9, 0.65]]) {
      const puff = new T.Mesh(cloudGeo, cloudMat)
      puff.position.set(ox, oy, 0); puff.scale.set(rx, ry, 0.7)
      cg.add(puff)
    }
    cg.scale.setScalar(s)
    cg.position.set(bx, y, z)
    stage.scene.add(cg)
    clouds.push({ g: cg, speed: spd, baseX: bx })
  }

  // Décor de ferme vivant de chaque côté de la rivière
  const decor: PontWorld['decor'] = []
  const put = (id: PieceId, side: -1 | 1, dx: number, z: number, s: number, ry = 0) => {
    const p = kit.make(id)
    p.g.position.set(0, H / 2, z); p.g.scale.setScalar(s); p.g.rotation.y = ry
    stage.scene.add(p.g)
    decor.push({ g: p.g, side, dx })
  }
  put('appleTree', -1, -4.4, -3.1, 0.66, 0.4)
  put('bush', -1, -1.6, -3.4, 0.44, 1)
  put('bush', -1, -6.4, -2.1, 0.5, 2)
  put('haystack', 1, 3.6, -3.1, 0.52, 0.6)
  put('barn', 1, 6.4, -8.0, 0.68, -0.5)
  put('appleTree', 1, 1.5, -6.2, 0.58, 1.3)
  put('bush', 1, 1.6, -2.5, 0.4, 0.2)

  // Le tracteur de la ferme : on récupère ses roues pour les faire tourner pour de vrai !
  const tractor = new T.Group()
  const model = kit.make('tractor').g
  model.scale.setScalar(0.56)
  model.position.y = -0.56
  const tractorWheels: import('three').Object3D[] = []
  model.traverse(o => {
    const m = o as M3
    if (m.isMesh && m.geometry.type === 'CylinderGeometry') {
      const bb = new T.Box3().setFromObject(m)
      const sz = bb.getSize(new T.Vector3())
      if (sz.y > 0.22 && sz.x > 0.22) tractorWheels.push(m)
    }
  })
  tractor.add(model)
  stage.scene.add(tractor)

  // Petit poisson doré qui saute de temps en temps dans la rivière
  const fishG = new T.Group()
  const fishMat = keepMat(new T.MeshStandardMaterial({ color: 0xFF9E3B, roughness: 0.35 }))
  const fishBody = new T.Mesh(stage.keep(new T.SphereGeometry(0.11, 12, 8)), fishMat)
  fishBody.scale.set(1.5, 0.85, 0.6)
  const fishTail = new T.Mesh(stage.keep(new T.ConeGeometry(0.08, 0.14, 6)), fishMat)
  fishTail.rotation.z = Math.PI / 2; fishTail.position.x = -0.17
  fishG.add(fishBody, fishTail)
  fishG.visible = false
  stage.scene.add(fishG)
  const fish = { g: fishG, t: -1, nextAt: 2.5, x0: 1 }

  function plankGroup(road: boolean, mat: import('three').Material, shadow: boolean): G3 {
    const g = new T.Group()
    if (road) {
      const m = new T.Mesh(geo.road, mat)
      m.castShadow = m.receiveShadow = shadow
      g.add(m)
      // Garde-corps bas en bois au fond (côté -z) : on reconnaît la ROUTE instantanément sans gêner la vue
      const bar = new T.Mesh(geo.railBar, mats.rail)
      bar.position.set(0, H / 2 + 0.2, -0.62)
      bar.castShadow = shadow
      g.add(bar)
      for (const px of [-L * 0.38, L * 0.38]) {
        const post = new T.Mesh(geo.railPost, mats.rail)
        post.position.set(px, H / 2 + 0.12, -0.62)
        post.castShadow = shadow
        g.add(post)
      }
    } else {
      for (const z of [-0.58, 0.58]) {
        const m = new T.Mesh(geo.beam, mat)
        m.position.z = z
        m.castShadow = shadow
        g.add(m)
      }
    }
    return g
  }

  const ghost = {
    road: plankGroup(true, mats.ghostRoad, false),
    beam: plankGroup(false, mats.ghostBeam, false)
  }
  ghost.road.visible = ghost.beam.visible = false
  stage.scene.add(ghost.road, ghost.beam)

  const candGeo = stage.keep(new T.RingGeometry(0.11, 0.17, 28))
  const cands = Array.from({ length: 6 }, () => { const m = new T.Mesh(candGeo, mats.cand); m.visible = false; stage.scene.add(m); return m })
  const glow = new T.Mesh(stage.keep(new T.RingGeometry(0.15, 0.27, 32)), mats.glow)
  glow.visible = false
  stage.scene.add(glow)

  const dots = new Map<string, G3>()
  const guides: GuideMesh[] = []
  let reeds: M3[] = []
  let river: G3 | null = null

  const guideRoadGeo = stage.keep(new T.BoxGeometry(L * 0.78, 0.12, 0.04))
  const guideBeamGeo = stage.keep(new T.BoxGeometry(L * 0.76, 0.08, 0.04))
  const rockGeo = stage.keep(new T.DodecahedronGeometry(0.24, 1))
  const reedGeo = stage.keep(new T.CylinderGeometry(0.014, 0.025, 0.62, 6))
  reedGeo.translate(0, 0.31, 0)
  const reedMat = keepMat(new T.MeshStandardMaterial({ color: 0x4E8E36, roughness: 0.85 }))
  const rockMat = keepMat(new T.MeshStandardMaterial({ color: 0x8F8A82, roughness: 0.9 }))
  const lilyGeo = stage.keep(new T.CylinderGeometry(0.2, 0.2, 0.02, 16, 1, false, 0.3, Math.PI * 1.82))
  const lilyMat = keepMat(new T.MeshStandardMaterial({ color: 0x4CA44B, roughness: 0.7 }))
  const lotusGeo = stage.keep(new T.SphereGeometry(0.065, 8, 6))
  const lotusMat = keepMat(new T.MeshStandardMaterial({ color: 0xFF8EB8, roughness: 0.5 }))

  function buildRiver(n: number, lat: Lattice) {
    if (river) {
      stage.scene.remove(river)
      river.traverse(o => {
        const m = o as M3
        if (m.isMesh && m.userData.ownGeo) m.geometry.dispose()
      })
    }
    for (const g of guides) g.mat.dispose()
    guides.length = 0
    reeds = []

    const grp = new T.Group()
    const DEPTH = 28, FRONT = 0.82

    // Berges sculptées en pierre + rebord d'herbe épais + chemin de terre vers le pont
    for (const dir of [1, -1] as const) {
      const x0 = dir === 1 ? 0 : n * L
      const pts: [number, number][] = [[-16, H / 2], [0, H / 2], [0.05, -0.08], [0.5, -0.87], [0.62, -1.85], [0.8, -6.2], [-16, -6.2]]
      const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x0 + dir * x, y)))
      const gBank = new T.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false })
      const bank = new T.Mesh(gBank, [mats.cliff, mats.cliff])
      bank.userData.ownGeo = true
      bank.position.z = FRONT - DEPTH
      bank.receiveShadow = true; bank.castShadow = true
      grp.add(bank)

      // Tapis d'herbe rebondi sur le dessus de la berge
      const topGeo = new T.BoxGeometry(16.1, 0.22, DEPTH + 0.16)
      const top = new T.Mesh(topGeo, mats.grass)
      top.userData.ownGeo = true
      top.position.set(x0 - dir * 8.02, H / 2 - 0.08, FRONT - DEPTH / 2 + 0.04)
      top.receiveShadow = true
      grp.add(top)

      // Chemin de terre qui amène les roues du tracteur droit sur le pont
      const pathGeo = new T.BoxGeometry(15.8, 0.04, 1.38)
      const path = new T.Mesh(pathGeo, mats.dirt)
      path.userData.ownGeo = true
      path.position.set(x0 - dir * 7.92, H / 2 + 0.025, 0)
      path.receiveShadow = true
      grp.add(path)

      // Quelques galets ronds et touffes de roseaux près de la berge (loin des boulons d'ancrage)
      for (const [rx, ry, rz, s] of [
        [0.14, -0.18, -0.85, 0.65], [0.54, -0.98, -1.1, 0.75], [0.58, -1.88, -1.5, 0.9],
        [-0.35, 0.04, -1.35, 0.55], [0.45, -1.85, -3.5, 1.1]
      ]) {
        const rock = new T.Mesh(rockGeo, rockMat)
        rock.position.set(x0 + dir * rx, ry, rz)
        rock.scale.set(s * 1.2, s * 0.75, s)
        rock.rotation.set(rx, rz, ry)
        grp.add(rock)
      }
      for (const [rx, rz] of [[-0.25, -1.1], [-0.45, -1.35], [-0.15, -2.4], [-0.35, -2.6]]) {
        const reed = new T.Mesh(reedGeo, reedMat)
        reed.position.set(x0 + dir * rx, H / 2, rz)
        reed.rotation.z = (Math.random() - 0.5) * 0.16
        grp.add(reed)
        reeds.push(reed)
      }
    }

    // Rivière turquoise vivante (surface animée + coupe avant propre + lit caillouteux)
    const wSpan = Math.max(0.8, n * L - 0.9)
    const waterTopGeo = new T.PlaneGeometry(wSpan, DEPTH)
    waterTopGeo.rotateX(-Math.PI / 2)
    const waterTop = new T.Mesh(waterTopGeo, mats.water)
    waterTop.userData.ownGeo = true
    waterTop.position.set(n * L / 2, WATER, FRONT - DEPTH / 2)
    grp.add(waterTop)

    const waterFrontGeo = new T.PlaneGeometry(wSpan, 2.2)
    const waterFront = new T.Mesh(waterFrontGeo, mats.waterSide)
    waterFront.userData.ownGeo = true
    waterFront.position.set(n * L / 2, WATER - 1.1, FRONT + 0.01)
    grp.add(waterFront)

    const foamGeo = new T.BoxGeometry(wSpan, 0.045, 0.06)
    const foam = new T.Mesh(foamGeo, mats.foam)
    foam.userData.ownGeo = true
    foam.position.set(n * L / 2, WATER + 0.01, FRONT)
    grp.add(foam)

    const bedGeo = new T.BoxGeometry(n * L + 1, 3.6, DEPTH)
    const bed = new T.Mesh(bedGeo, mats.bed)
    bed.userData.ownGeo = true
    bed.position.set(n * L / 2, WATER - 2.9, FRONT - DEPTH / 2)
    grp.add(bed)

    // Nénuphars flottants dans le fond de la rivière
    for (let i = 0; i < Math.min(4, n); i++) {
      const pad = new T.Mesh(lilyGeo, lilyMat)
      const lx = 0.6 + (i + 0.5) * (n * L - 1.2) / Math.min(4, n)
      const lz = -2.2 - (i % 2) * 2.4
      pad.position.set(lx, WATER + 0.02, lz)
      pad.rotation.y = i * 1.7
      if (i % 2 === 0) {
        const fl = new T.Mesh(lotusGeo, lotusMat)
        fl.position.y = 0.05; fl.scale.set(1, 0.65, 1)
        pad.add(fl)
      }
      grp.add(pad)
    }

    // Boulons d'ancrage bien visibles (dorés sur platine acier)
    const boltGeo = new T.CylinderGeometry(0.17, 0.17, 0.09, 6); boltGeo.rotateX(Math.PI / 2)
    const nutGeo = new T.CylinderGeometry(0.085, 0.085, 0.13, 16); nutGeo.rotateX(Math.PI / 2)
    for (const p of lat.anchors) {
      const q = pegPos(...p)
      const b = new T.Mesh(boltGeo, mats.bolt); b.userData.ownGeo = true; b.position.set(q.x, q.y, 0.85); grp.add(b)
      const u = new T.Mesh(nutGeo, mats.nut); u.userData.ownGeo = true; u.position.set(q.x, q.y, 0.89); grp.add(u)
    }

    // Chevilles libres (ronds doux bien lisibles)
    dots.clear()
    const dotGeo = new T.CircleGeometry(0.082, 20), ringGeo = new T.RingGeometry(0.11, 0.155, 28)
    const anchors = new Set(lat.anchors.map(pegKey))
    for (const p of lat.pegs) {
      if (anchors.has(pegKey(p))) continue
      const q = pegPos(...p)
      const g = new T.Group()
      const dm = new T.Mesh(dotGeo, mats.dot); dm.userData.ownGeo = true
      const rm = new T.Mesh(ringGeo, mats.ring); rm.userData.ownGeo = true
      g.add(dm, rm)
      g.position.set(q.x, q.y, Z_PEG)
      grp.add(g)
      dots.set(pegKey(p), g)
    }

    // Guides de construction interactifs (tous les segments du treillis : 1 clic = pose !)
    const seen = new Set<string>()
    for (const a of lat.pegs) {
      const pa = pegPos(...a)
      for (const b of lat.pegs) {
        const pb = pegPos(...b)
        if (Math.abs(Math.hypot(pa.x - pb.x, pa.y - pb.y) - L) > 1e-6) continue
        const sp: Span = [a, b]
        const key = spanKey(sp)
        if (seen.has(key)) continue
        seen.add(key)
        const road = isRoad(sp)
        const gMat = new T.MeshBasicMaterial({
          color: road ? 0xFFF2A6 : 0xFFFFFF,
          transparent: true, opacity: 0.25, depthWrite: false
        })
        const mesh = new T.Mesh(road ? guideRoadGeo : guideBeamGeo, gMat)
        const r = restOf(sp)
        mesh.position.set(r.x, r.y, Z_PEG - 0.04)
        mesh.rotation.z = r.a
        grp.add(mesh)
        guides.push({ span: sp, key, road, mesh, mat: gMat })
      }
    }

    stage.scene.add(grp)
    river = grp
    for (const d of decor) d.g.position.x = d.side < 0 ? d.dx : n * L + d.dx
    if (stage.sun) {
      stage.sun.position.set(-2.5 + n / 2, 11, 9)
      stage.sun.target.position.set(n / 2, -0.5, 0)
      stage.sun.target.updateMatrixWorld()
    }
  }

  function animateEnv(dt: number, t: number, n: number) {
    // Courant de l'eau
    waterMap.offset.y = (waterMap.offset.y - dt * 0.22) % 1
    // Nuages doux
    for (const cl of clouds) {
      cl.g.position.x += cl.speed * dt
      if (cl.g.position.x > 26) cl.g.position.x = -26
    }
    // Roseaux qui bougent au vent
    for (let i = 0; i < reeds.length; i++) {
      reeds[i].rotation.z = Math.sin(t * 2.1 + i * 1.3) * 0.09
    }
    // Petit poisson qui saute dans la rivière
    if (fish.t < 0) {
      fish.nextAt -= dt
      if (fish.nextAt <= 0) {
        fish.t = 0
        fish.x0 = 0.6 + Math.random() * Math.max(0.6, n * L - 1.2)
        fish.g.visible = true
      }
    } else {
      fish.t += dt * 1.35
      if (fish.t >= 1) {
        fish.t = -1; fish.nextAt = 4 + Math.random() * 5; fish.g.visible = false
      } else {
        const u = fish.t
        fish.g.position.set(fish.x0 + (u - 0.5) * 0.65, WATER - 0.1 + Math.sin(u * Math.PI) * 0.68, -1.6)
        fish.g.rotation.z = Math.cos(u * Math.PI) * 0.9
      }
    }
  }

  return {
    wood, deck, waterMap, geo, mats, sweat, decor, clouds, tractor, tractorWheels,
    ghost, cands, glow,
    get river() { return river },
    dots, guides,
    get reeds() { return reeds },
    fish,
    plankGroup,
    buildRiver,
    animateEnv,
    dispose() {
      for (const g of guides) g.mat.dispose()
    }
  }
}
