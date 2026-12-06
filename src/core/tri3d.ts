/* @version 2026-12-05 20:47 */
/* ♻️ Le Tri des déchets (5/12) — les quatre poubelles en 3D, construites
   en formes rondes comme les animaux de la ferme : le bac jaune et le bac
   gris (bacs roulants), la colonne à verre (l'igloo vert), le composteur en
   bois. Chacune porte sur le devant une pastille blanche avec un petit
   dessin (une bouteille et un carton, une bouteille et un bocal, un trognon
   et une feuille, un sac noué) : rien à lire. Puis la carte de l'objet (sa
   photo bordée de blanc) et la fleur qui pousse sur le composteur à la fin.
   Venues de la maquette validée par le père (`docs/superpowers/specs/
   maquettes-tri/`). La logique est dans `tri.ts`, le jeu dans `games/tri.ts`. */
import type { T3 } from './three3d'
import type { Flux } from './tri'

type RBox = typeof import('three/examples/jsm/geometries/RoundedBoxGeometry.js')['RoundedBoxGeometry']
type Keep = <R extends { dispose(): void }>(r: R) => R

export interface Poubelle {
  flux: Flux
  g: import('three').Group
  /** Le couvercle (ou les lèvres de l'igloo), à ouvrir : 0 fermé, 1 ouvert. */
  open(k: number): void
  /** Le point où l'objet entre (repère de la poubelle). */
  mouth: [number, number, number]
}

/* ---------- Les pastilles du devant (une toile, des formes pleines) ---------- */
function sticker(T: T3, flux: Flux) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#FFFDF6'
  g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill()
  g.lineWidth = 10
  g.strokeStyle = { jaune: '#E0A400', verre: '#2E8B3E', compost: '#8A5A2B', gris: '#4B545C' }[flux]
  g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke()
  const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  if (flux === 'jaune') {
    // Une bouteille en plastique (striée) et un carton
    g.fillStyle = '#3D9BF0'; rr(58, 92, 56, 112, 18); rr(72, 62, 28, 36, 8)
    g.fillStyle = '#1F6FC0'; rr(70, 50, 32, 16, 5)
    g.fillStyle = 'rgba(255,255,255,.55)'; for (const y of [118, 140, 162]) rr(64, y, 44, 6, 3)
    g.fillStyle = '#C98A4B'; rr(128, 120, 76, 84, 6)
    g.fillStyle = '#A86E36'; g.beginPath(); g.moveTo(128, 120); g.lineTo(150, 98); g.lineTo(226, 98); g.lineTo(204, 120); g.fill()
    g.fillStyle = '#E8C48F'; rr(158, 130, 16, 30, 3)
  } else if (flux === 'verre') {
    // Une bouteille et un bocal
    g.fillStyle = '#2E8B3E'; rr(56, 104, 58, 104, 16); rr(74, 54, 22, 60, 8)
    g.fillStyle = '#1E5E2A'; rr(72, 46, 26, 14, 4)
    g.fillStyle = 'rgba(255,255,255,.45)'; rr(64, 116, 10, 70, 5)
    g.fillStyle = '#9FD8E8'; rr(128, 118, 74, 90, 18)
    g.fillStyle = '#E8574C'; rr(124, 100, 82, 22, 6)
    g.fillStyle = 'rgba(255,255,255,.6)'; rr(138, 130, 10, 56, 5)
  } else if (flux === 'compost') {
    // Un trognon de pomme et une feuille
    g.fillStyle = '#E8574C'
    g.beginPath(); g.ellipse(96, 86, 34, 22, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(96, 186, 34, 22, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#F4E3B5'; rr(80, 84, 32, 104, 14)
    g.fillStyle = '#5A3A1E'; rr(93, 52, 6, 24, 3)
    g.beginPath(); g.ellipse(90, 128, 4, 7, 0, 0, Math.PI * 2); g.ellipse(102, 146, 4, 7, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#41A350'
    g.beginPath(); g.moveTo(140, 196); g.quadraticCurveTo(140, 96, 214, 72); g.quadraticCurveTo(222, 168, 140, 196); g.fill()
    g.strokeStyle = '#2C7A39'; g.lineWidth = 5
    g.beginPath(); g.moveTo(144, 190); g.quadraticCurveTo(170, 140, 206, 86); g.stroke()
  } else {
    // Un sac poubelle noué : un sac haut, à fond plat, le nœud et ses deux oreilles
    g.fillStyle = '#3A3F45'
    g.beginPath(); g.moveTo(114, 104)
    g.bezierCurveTo(58, 126, 50, 196, 70, 214); g.lineTo(186, 214)
    g.bezierCurveTo(206, 196, 198, 126, 142, 104); g.closePath(); g.fill()
    g.beginPath(); g.ellipse(106, 70, 14, 26, -0.7, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(152, 70, 14, 26, 0.7, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#5E666E'; rr(110, 90, 38, 16, 8)
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(120, 116); g.quadraticCurveTo(102, 150, 98, 198); g.stroke()
    g.beginPath(); g.moveTo(138, 116); g.quadraticCurveTo(152, 160, 150, 200); g.stroke()
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

const std = (T: T3, color: number, roughness = 0.55) => new T.MeshStandardMaterial({ color, roughness, metalness: 0 })

/* ---------- Le bac roulant (jaune ou gris) ---------- */
function bac(T: T3, RoundedBoxGeometry: RBox, flux: 'jaune' | 'gris', keep: Keep): Poubelle {
  const body = flux === 'jaune' ? 0xD9A000 : 0x56606A
  const lidC = flux === 'jaune' ? 0xE8B000 : 0x3F474F
  const g = new T.Group()
  const W = 1.0, H = 1.18, D = 0.92
  // La cuve : une boîte arrondie, plus étroite en bas
  const geo = new RoundedBoxGeometry(W, H, D, 3, 0.07)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const k = 0.84 + 0.16 * ((p.getY(i) + H / 2) / H)
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  const cuve = new T.Mesh(geo, std(T, body))
  cuve.position.y = H / 2 + 0.12
  cuve.castShadow = cuve.receiveShadow = true
  g.add(cuve)
  // Le rebord du haut
  const rim = new T.Mesh(new RoundedBoxGeometry(W + 0.06, 0.08, D + 0.06, 2, 0.03), std(T, lidC))
  rim.position.y = H + 0.12
  rim.castShadow = true
  g.add(rim)
  // Les roues et l'essieu, à l'arrière
  const wheel = new T.CylinderGeometry(0.15, 0.15, 0.1, 18)
  const black = std(T, 0x23262A, 0.8)
  for (const x of [-0.42, 0.42]) {
    const w = new T.Mesh(wheel, black)
    w.rotation.z = Math.PI / 2
    w.position.set(x, 0.15, -D / 2 + 0.06)
    w.castShadow = true
    g.add(w)
    const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.11, 12), std(T, 0xBFC5CA, 0.4))
    hub.rotation.z = Math.PI / 2
    hub.position.copy(w.position)
    g.add(hub)
  }
  // Le couvercle : pivot à l'arrière, poignée devant
  const hinge = new T.Group()
  hinge.position.set(0, H + 0.16, -D / 2 - 0.02)
  g.add(hinge)
  const lid = new T.Mesh(new RoundedBoxGeometry(W + 0.1, 0.09, D + 0.1, 3, 0.04), std(T, lidC, 0.45))
  lid.position.set(0, 0.02, D / 2 + 0.03)
  lid.castShadow = true
  hinge.add(lid)
  const grip = new T.Mesh(new RoundedBoxGeometry(0.4, 0.06, 0.08, 2, 0.025), std(T, lidC, 0.45))
  grip.position.set(0, -0.02, D + 0.1)
  hinge.add(grip)
  const bar = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, W - 0.1, 10), std(T, lidC, 0.45))
  bar.rotation.z = Math.PI / 2
  bar.position.set(0, H - 0.05, -D / 2 - 0.06)
  g.add(bar)
  // La pastille, sur la face avant (penchée comme elle)
  const st = new T.Mesh(new T.CircleGeometry(0.3, 40), new T.MeshStandardMaterial({ map: keep(sticker(T, flux)), roughness: 0.6 }))
  st.position.set(0, 0.72, D / 2 * 0.925 + 0.02)
  st.rotation.x = Math.atan2(0.16 * D / 2, H)
  g.add(st)
  return {
    flux, g, mouth: [0, H + 0.3, 0.1],
    open(k: number) { hinge.rotation.x = -k * 1.9 }
  }
}

/* ---------- La colonne à verre (l'igloo vert) ---------- */
function igloo(T: T3, keep: Keep): Poubelle {
  const g = new T.Group()
  const green = std(T, 0x237A33, 0.5)
  // Le profil de la cloche, de la base au sommet
  const pts: import('three').Vector2[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const r = 0.74 * Math.cos(t * Math.PI / 2) ** 0.55
    pts.push(new T.Vector2(Math.max(0.001, r), 0.08 + t * 1.38))
  }
  const dome = new T.Mesh(new T.LatheGeometry(pts, 48), green)
  dome.castShadow = dome.receiveShadow = true
  g.add(dome)
  const socle = new T.Mesh(new T.CylinderGeometry(0.78, 0.8, 0.1, 48), std(T, 0x1A5C27, 0.6))
  socle.position.y = 0.05
  socle.receiveShadow = true
  g.add(socle)
  // L'anneau de levage, en haut
  const ring = new T.Mesh(new T.TorusGeometry(0.12, 0.035, 10, 24), std(T, 0x9AA3AA, 0.35))
  ring.position.y = 1.52
  g.add(ring)
  // Le trou rond (caoutchouc noir) sur le devant, et sa collerette
  const hy = 1.0
  const hr = 0.74 * Math.cos(((hy - 0.08) / 1.38) * Math.PI / 2) ** 0.55
  const hole = new T.Group()
  hole.position.set(0, hy, hr - 0.02)
  hole.rotation.x = -0.55
  g.add(hole)
  const rubber = new T.Mesh(new T.CircleGeometry(0.15, 32), std(T, 0x16181A, 0.9))
  rubber.position.z = 0.02
  hole.add(rubber)
  const lip = new T.Mesh(new T.TorusGeometry(0.16, 0.035, 10, 32), std(T, 0x2E9440, 0.45))
  lip.position.z = 0.03
  hole.add(lip)
  // Les lèvres de caoutchouc, qui s'écartent quand une bouteille passe
  const flaps: import('three').Mesh[] = []
  for (const s of [-1, 1]) {
    const f = new T.Mesh(new T.CircleGeometry(0.15, 24, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), std(T, 0x2A2E32, 0.85))
    f.position.z = 0.035
    hole.add(f)
    flaps.push(f)
  }
  // La pastille, au-dessus du socle
  const st = new T.Mesh(new T.CircleGeometry(0.25, 40), new T.MeshStandardMaterial({ map: keep(sticker(T, 'verre')), roughness: 0.6 }))
  const sy = 0.5
  const sr = 0.74 * Math.cos(((sy - 0.08) / 1.38) * Math.PI / 2) ** 0.55
  st.position.set(0, sy, sr + 0.015)
  st.rotation.x = -0.18
  g.add(st)
  return {
    flux: 'verre', g, mouth: [0, hy, hr],
    open(k: number) { flaps.forEach((f, i) => { f.rotation.y = (i ? -1 : 1) * k * 1.2 }) }
  }
}

/* ---------- Le composteur en bois ---------- */
function composteur(T: T3, RoundedBoxGeometry: RBox, wood: import('three').Texture, keep: Keep): Poubelle {
  const g = new T.Group()
  const W = 1.16, H = 1.02, D = 1.0
  const plank = new T.MeshStandardMaterial({ map: wood, color: 0xB07A45, roughness: 0.75 })
  const dark = new T.MeshStandardMaterial({ map: wood, color: 0x7E5430, roughness: 0.8 })
  const N = 5, gap = 0.035, ph = (H - 0.06 - gap * (N - 1)) / N
  const board = (w: number, d: number) => new RoundedBoxGeometry(w, ph, d, 2, 0.015)
  for (let i = 0; i < N; i++) {
    const y = 0.06 + ph / 2 + i * (ph + gap)
    for (const s of [-1, 1]) {
      const fb = new T.Mesh(board(W, 0.05), i % 2 ? dark : plank)
      fb.position.set(0, y, s * (D / 2))
      fb.castShadow = fb.receiveShadow = true
      g.add(fb)
      const sb = new T.Mesh(board(0.05, D), i % 2 ? plank : dark)
      sb.position.set(s * (W / 2), y, 0)
      sb.castShadow = sb.receiveShadow = true
      g.add(sb)
    }
  }
  // Les poteaux d'angle
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const post = new T.Mesh(new RoundedBoxGeometry(0.09, H + 0.06, 0.09, 2, 0.02), dark)
    post.position.set(x * W / 2, (H + 0.06) / 2, z * D / 2)
    post.castShadow = true
    g.add(post)
  }
  // La terre et les épluchures dedans (vues couvercle ouvert)
  const soil = new T.Mesh(new T.BoxGeometry(W - 0.06, 0.04, D - 0.06), std(T, 0x4A2F1C, 0.95))
  soil.position.y = H - 0.18
  g.add(soil)
  for (const [x, z, c] of [[-0.2, 0.1, 0xE88A2A], [0.25, -0.15, 0x7FB342], [0.05, 0.25, 0xD9C27A]] as const) {
    const bit = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), std(T, c, 0.7))
    bit.scale.set(1.4, 0.5, 1)
    bit.position.set(x, H - 0.15, z)
    g.add(bit)
  }
  // Le couvercle de planches, pivot à l'arrière
  const hinge = new T.Group()
  hinge.position.set(0, H + 0.04, -D / 2 - 0.03)
  g.add(hinge)
  for (let i = 0; i < 4; i++) {
    const lp = new T.Mesh(new RoundedBoxGeometry(W + 0.14, 0.06, (D + 0.08) / 4 - 0.02, 2, 0.02), i % 2 ? dark : plank)
    lp.position.set(0, 0.0, 0.03 + (i + 0.5) * (D + 0.08) / 4)
    lp.castShadow = true
    hinge.add(lp)
  }
  const knob = new T.Mesh(new T.SphereGeometry(0.06, 12, 10), dark)
  knob.position.set(0, 0.06, D)
  hinge.add(knob)
  // Une pousse qui sort du coin, la marque d'un composteur vivant
  const sprout = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), std(T, 0x3E9A46, 0.6))
  sprout.scale.set(1.6, 0.5, 0.9)
  sprout.position.set(W / 2 - 0.02, 0.16, D / 2 + 0.06)
  sprout.rotation.z = 0.5
  g.add(sprout)
  // La pastille, sur la planche du milieu
  const st = new T.Mesh(new T.CircleGeometry(0.26, 40), new T.MeshStandardMaterial({ map: keep(sticker(T, 'compost')), roughness: 0.6 }))
  st.position.set(0, 0.6, D / 2 + 0.03)
  g.add(st)
  return {
    flux: 'compost', g, mouth: [0, H + 0.2, 0],
    open(k: number) { hinge.rotation.x = -k * 1.75 }
  }
}

/** Les quatre poubelles, dans l'ordre de `FLUX` (RoundedBox chargé à la
    demande, comme la ferme : three reste hors du paquet de l'accueil). */
export async function poubelles(T: T3, wood: import('three').Texture, keep: Keep): Promise<Poubelle[]> {
  const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
  return [bac(T, RoundedBoxGeometry, 'jaune', keep), igloo(T, keep), composteur(T, RoundedBoxGeometry, wood, keep), bac(T, RoundedBoxGeometry, 'gris', keep)]
}

/* ---------- La carte de l'objet : la photo, bordée de blanc, coins ronds ----------
   Une seule carte pour toute la partie : sa toile est redessinée à chaque objet. */
export interface Carte {
  mesh: import('three').Mesh
  /** Pose la photo `src` sur la carte (attend qu'elle soit décodée). */
  montrer(src: string): Promise<void>
}

export function carte(T: T3, keep: Keep): Carte {
  const S = 512, B = 26, R = 40
  const c = document.createElement('canvas')
  c.width = c.height = S
  const g = c.getContext('2d')!
  const tex = keep(new T.CanvasTexture(c))
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  const mesh = new T.Mesh(keep(new T.PlaneGeometry(1, 1)), keep(new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })))
  return {
    mesh,
    async montrer(src: string) {
      const img = new Image()
      img.src = src
      g.clearRect(0, 0, S, S)
      g.fillStyle = '#FFFDF6'
      g.beginPath(); g.roundRect(0, 0, S, S, R); g.fill()
      // Une photo qui ne vient pas : la carte reste blanche (jamais invisible)
      try { await img.decode() } catch (e) { tex.needsUpdate = true; throw e }
      g.save()
      g.beginPath(); g.roundRect(B, B, S - 2 * B, S - 2 * B, R - B / 2); g.clip()
      const s = Math.min(img.naturalWidth, img.naturalHeight)
      g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, B, B, S - 2 * B, S - 2 * B)
      g.restore()
      tex.needsUpdate = true
    }
  }
}

/* ---------- La fleur qui pousse sur le composteur, à la fin ---------- */
export function fleur(T: T3): import('three').Group {
  const g = new T.Group()
  const tige = new T.Mesh(new T.CylinderGeometry(0.025, 0.03, 0.42, 8), std(T, 0x3E9A46, 0.6))
  tige.position.y = 0.21
  g.add(tige)
  const feuille = new T.Mesh(new T.SphereGeometry(0.07, 10, 8), std(T, 0x41A350, 0.6))
  feuille.scale.set(1.6, 0.4, 0.8)
  feuille.position.set(0.08, 0.16, 0)
  feuille.rotation.z = 0.5
  g.add(feuille)
  const tete = new T.Group()
  tete.position.y = 0.44
  g.add(tete)
  const petale = new T.SphereGeometry(0.075, 12, 10)
  const rose = std(T, 0xE85A8A, 0.5)
  for (let i = 0; i < 6; i++) {
    const p = new T.Mesh(petale, rose)
    const a = i / 6 * Math.PI * 2
    p.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0)
    p.scale.set(1, 1, 0.45)
    tete.add(p)
  }
  const coeur = new T.Mesh(new T.SphereGeometry(0.06, 12, 10), std(T, 0xF2C230, 0.5))
  coeur.scale.z = 0.6
  coeur.position.z = 0.02
  tete.add(coeur)
  g.traverse(o => { o.castShadow = true })
  return g
}
