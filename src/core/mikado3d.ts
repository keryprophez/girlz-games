/* @version 2026-12-06 10:18 */
/* Le Mikado — la scène (three seul) : les baguettes peintes, la table de la
   ferme dans le pré, la boîte où la récolte s'aligne. Le look A choisi par
   le père sur maquettes (`.maquette/mikado/`, 5/12) : une couleur franche
   par baguette, deux bagues blanches (trois sur les bleues et les vertes),
   la dorée à spirale bleu nuit. */
import type { Stage, T3 } from './three3d'
import { woodTex } from './three3d'
import { decor } from './scene3d'
import { L, R, type Sorte, type V3 } from './mikado'

/** La longueur de la pointe taillée. */
const TIP = 0.07
const COUL: Record<Sorte, string> = { rouge: '#B5301E', bleu: '#1E5CAD', vert: '#2C8543', jaune: '#D2930F', or: '#B88A1A' }

/** La table : son plateau, où tombe le tas, et où est la boîte. Une baguette
    tombée finit à une longueur au plus du centre du tas : le coin de la boîte
    est au-delà (1,01), aucune ne tombe dessus. */
export const TABLE = { w: 3.5, d: 2.35 }
export const CENTRE = { x: -0.1, z: 0 }
export const BOITE = { x: 1.08, z: -0.99 }
const BOITE_L = 1.1, BOITE_W = 0.3, BOITE_E = 0.03, BOITE_H = 0.09

/** Une baguette pointue aux deux bouts, couchée le long de X (u autour, v le long). */
export function geoBaguette(T: T3): import('three').BufferGeometry {
  const h = L / 2
  const pts = [[0, -h], [R * 0.45, -h + TIP * 0.4], [R, -h + TIP], [R, h - TIP], [R * 0.45, h - TIP * 0.4], [0, h]]
    .map(([x, y]) => new T.Vector2(x, y))
  const geo = new T.LatheGeometry(pts, 12)
  const pos = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) + h) / L)
  geo.rotateZ(-Math.PI / 2)
  return geo
}

/** La peinture d'une baguette. */
export function matBaguette(stage: Stage, s: Sorte): import('three').MeshStandardMaterial {
  const T = stage.T
  const c = document.createElement('canvas')
  c.width = 64; c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = COUL[s]; g.fillRect(0, 0, 64, 512)
  if (s === 'or') {
    // La dorée : une spirale bleu nuit, comme le vrai Mikado
    g.fillStyle = '#1B2C66'
    for (let y = 0; y < 512; y++) { const o = (y * 2.2) % 64; g.fillRect(o, y, 18, 1); g.fillRect(o - 64, y, 18, 1) }
  } else {
    const bague = (v: number) => { g.fillStyle = '#F4EEDF'; g.fillRect(0, v * 512 - 7, 64, 14) }
    bague(0.14); bague(0.86)
    if (s === 'bleu' || s === 'vert') bague(0.5)
  }
  const t = stage.keep(new T.CanvasTexture(c))
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return new T.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: s === 'or' ? 0.45 : 0 })
}

/** La table de la ferme (plateau de planches, pieds), l'herbe, le pré, la boîte. */
export function decorTable(stage: Stage): { boite: import('three').Group } {
  const { T, scene } = stage
  const wood = stage.keep(woodTex(T, '#8C6136', 1.6))
  const top = new T.Mesh(new T.BoxGeometry(TABLE.w, 0.12, TABLE.d), new T.MeshStandardMaterial({ map: wood, roughness: 0.7 }))
  top.position.y = -0.06; top.receiveShadow = true; top.castShadow = true
  scene.add(top)
  const legMat = new T.MeshStandardMaterial({ color: 0x5E3E22, roughness: 0.8 })
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = new T.Mesh(new T.BoxGeometry(0.14, 0.86, 0.14), legMat)
    leg.position.set(x * (TABLE.w / 2 - 0.2), -0.55, z * (TABLE.d / 2 - 0.2)); leg.castShadow = true
    scene.add(leg)
  }
  const grass = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshStandardMaterial({ color: 0x4F7F38, roughness: 0.95 }))
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.98; grass.receiveShadow = true
  scene.add(grass)
  void decor(stage, [
    { model: 'nature/fence_planks', x: -1.6, z: -3.1, size: 0.9, rot: 0, shade: 0.75 },
    { model: 'nature/fence_planks', x: 0.2, z: -3.2, size: 0.9, rot: 0.05, shade: 0.75 },
    { model: 'nature/fence_planks', x: 2.0, z: -3.0, size: 0.9, rot: -0.08, shade: 0.75 },
    { model: 'nature/tree_oak', x: -3.6, z: -4.6, size: 3.6, shade: 0.7 },
    { model: 'nature/tree_default', x: 3.9, z: -5.2, size: 3.2, shade: 0.7 },
    { model: 'nature/plant_bushLarge', x: -2.5, z: -2.3, size: 0.75, shade: 0.7 },
    { model: 'nature/plant_bush', x: 2.6, z: -2.1, size: 0.55, shade: 0.7 },
    { model: 'nature/flower_redA', x: -1.9, z: -1.9, size: 0.3 },
    { model: 'nature/flower_yellowA', x: 1.0, z: -2.0, size: 0.28 },
    { model: 'nature/flower_purpleA', x: 2.2, z: -1.85, size: 0.3 },
    { model: 'nature/grass_large', x: -0.6, z: -1.95, size: 0.3 }
  ]).then(gr => { gr.position.y = -0.98 })

  // La boîte, au fond de la table : on y voit sa récolte s'aligner
  const boite = new T.Group()
  const mat = new T.MeshStandardMaterial({ map: wood, color: 0xF2C48A, roughness: 0.6 })
  const part = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true
    boite.add(m)
  }
  const E = BOITE_E, IL = BOITE_L, IW = BOITE_W, H = BOITE_H
  part(IL + 2 * E, 0.02, IW + 2 * E, 0, 0.01, 0)
  part(IL + 2 * E, H, E, 0, H / 2, -(IW + E) / 2); part(IL + 2 * E, H, E, 0, H / 2, (IW + E) / 2)
  part(E, H, IW, -(IL + E) / 2, H / 2, 0); part(E, H, IW, (IL + E) / 2, H / 2, 0)
  boite.position.set(BOITE.x, 0, BOITE.z)
  scene.add(boite)
  return { boite }
}

/** La place de la k-ième baguette dans la boîte : six par rang, les rangs empilés. */
export function placeBoite(k: number): { p: V3; ry: number } {
  const rang = Math.floor(k / 6), col = k % 6
  const jitter = ((k * 7919) % 13) / 13 - 0.5
  return {
    p: { x: BOITE.x + jitter * 0.03, y: 0.02 + R + rang * R * 1.9, z: BOITE.z + (col - 2.5) * 0.047 + (rang % 2 ? 0.006 : -0.006) },
    ry: jitter * 0.03
  }
}
