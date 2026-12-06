/* @version 2026-12-06 18:54 */
import type { Stage, T3 } from './three3d'
import { woodTex } from './three3d'
import { critterKit, type Critter } from './critters'
import { COULEURS, DOM, MAX_DOMINOS, TABLE_R, type Animal, type Cascade } from './dominos'

/* 🁢 LA CASCADE DE DOMINOS, LA SCÈNE — l'herbe du pré, la grande table ronde
   en bois et son boudin crème (la maquette `.maquette/dominos/`), les dominos
   dessinés d'un coup (un `InstancedMesh`, une instance par domino), les
   clochettes à part : un domino d'or métal (son propre maillage, il brille)
   coiffé d'une vraie cloche d'or — elle se voit d'en haut, l'or ne se confond
   plus avec le jaune de l'arc-en-ciel. Un fanion vert à côté de chaque tête
   de ligne (là où Pousser pousse), les bêtes de la ferme.

   Tout ce qui est sur la table vit dans `groupe`, qui tourne sous les
   doigts : les coordonnées de la cascade sont celles de la table. */

type V3 = { x: number; y: number; z: number }
type Q4 = { x: number; y: number; z: number; w: number }

/** Les fanions dessinés au plus (une table de dominos semés un par un n'en montre pas 200). */
const MAX_FANIONS = 12

export interface Plateau {
  /** La table et tout ce qui est dessus (tourne autour de la verticale). */
  groupe: import('three').Group
  /** La table (le doigt la vise). */
  table: import('three').Mesh
  /** Les bêtes, dans l'ordre de la cascade. */
  betes: { obj: import('three').Object3D; k: Animal }[]
  /** Tout debout, d'après la cascade (les bêtes recréées si elles ont changé) ; un fanion par tête. */
  poser(c: Cascade, tetes: number[]): void
  /** Un domino là où la chute le met (repère de la table). */
  bouger(i: number, p: V3, q: Q4): void
  /** Après des `bouger` : les instances à redessiner. */
  fin(): void
  /** Le bond de la bête k, t de 0 (posée) à 1 (reposée). */
  sauter(k: number, t: number): void
  /** Les yeux qui clignent, les fanions qui flottent. */
  anime(dt: number): void
}
/* Rien à libérer ici : `stage.dispose()` libère toute la scène, et le kit des
   bêtes (partagé par toutes, gardé par `stage.keep`). */

export async function plateau(stage: Stage, T: T3): Promise<Plateau> {
  const RB = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
  const scene = stage.scene

  // Le pré, sous la table (il ne tourne pas)
  const herbe = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x9BD26E, roughness: 0.95 }))
  herbe.rotation.x = -Math.PI / 2
  herbe.position.y = -0.34
  herbe.receiveShadow = true
  scene.add(herbe)

  const groupe = new T.Group()
  scene.add(groupe)
  const table = new T.Mesh(new T.CylinderGeometry(TABLE_R + 1.15, TABLE_R + 1.25, 0.34, 72), new T.MeshStandardMaterial({ map: woodTex(T, '#D8AE76', 3), roughness: 0.62 }))
  table.position.y = -0.17
  table.receiveShadow = true
  const boudin = new T.Mesh(new T.TorusGeometry(TABLE_R + 0.42, 0.14, 12, 72), new T.MeshStandardMaterial({ color: 0xFFF3D9, roughness: 0.5 }))
  boudin.rotation.x = Math.PI / 2
  boudin.position.y = 0.06
  boudin.castShadow = true
  groupe.add(table, boudin)

  // Les dominos de bois peint ; ceux d'or (les clochettes) et leurs cloches
  const forme = new RB.RoundedBoxGeometry(DOM.T, DOM.H, DOM.W, 3, 0.03)
  const dominos = new T.InstancedMesh(forme, new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.04 }), MAX_DOMINOS)
  const ors = new T.InstancedMesh(forme, new T.MeshStandardMaterial({ color: 0xF0B93A, metalness: 0.85, roughness: 0.24 }), MAX_DOMINOS)
  // La cloche : un profil tourné (du bord de la bouche au bouton du haut), 36 cm de large
  const profil = [[0.18, 0], [0.17, 0.02], [0.145, 0.06], [0.125, 0.13], [0.115, 0.2], [0.095, 0.255], [0.06, 0.285], [0.03, 0.295], [0.04, 0.315], [0.03, 0.335], [0, 0.345]]
  const cloches = new T.InstancedMesh(new T.LatheGeometry(profil.map(([r, y]) => new T.Vector2(r, y)), 20), new T.MeshStandardMaterial({ color: 0xFFCF3A, metalness: 0.9, roughness: 0.2 }), MAX_DOMINOS)
  for (const m of [dominos, ors, cloches]) { m.castShadow = true; m.receiveShadow = true; m.count = 0 }
  groupe.add(dominos, ors, cloches)

  // Les fanions verts, plantés à côté de chaque tête de ligne
  const mat = new T.MeshStandardMaterial({ color: 0xF4EAE0, roughness: 0.6 })
  const vert = new T.MeshStandardMaterial({ color: 0x5EC97B, roughness: 0.6, side: T.DoubleSide })
  const hampe = new T.CylinderGeometry(0.025, 0.03, 1.25, 8)
  const toile = new T.BufferGeometry()
  toile.setAttribute('position', new T.Float32BufferAttribute([0, 1.22, 0, 0, 0.9, 0, 0.42, 1.06, 0], 3))
  toile.computeVertexNormals()
  const fanions = Array.from({ length: MAX_FANIONS }, () => {
    const f = new T.Group()
    const h = new T.Mesh(hampe, mat)
    h.position.y = 0.62
    h.castShadow = true
    const drapeau = new T.Mesh(toile, vert)
    drapeau.castShadow = true
    f.add(h, drapeau)
    f.visible = false
    groupe.add(f)
    return { f, drapeau }
  })

  const kit = stage.keep(critterKit(T))
  let betes: (Critter & { k: Animal })[] = []
  let signature = ''

  const o = new T.Object3D(), col = new T.Color(), haut = new T.Vector3()
  /** La place de chaque domino : dans le bois ou dans l'or, et à quel rang. */
  let enOr: boolean[] = [], rang: number[] = []

  const placer = (i: number, p: V3, q: Q4) => {
    o.position.set(p.x, p.y, p.z)
    o.quaternion.set(q.x, q.y, q.z, q.w)
    o.updateMatrix()
    if (!enOr[i]) { dominos.setMatrixAt(rang[i], o.matrix); return }
    ors.setMatrixAt(rang[i], o.matrix)
    // La cloche posée sur le haut du domino, qui le suit dans sa chute
    haut.set(0, DOM.H / 2 - 0.01, 0).applyQuaternion(o.quaternion)
    o.position.add(haut)
    o.updateMatrix()
    cloches.setMatrixAt(rang[i], o.matrix)
  }
  const debout = new T.Quaternion(), axeY = new T.Vector3(0, 1, 0)

  const fin = () => {
    for (const m of [dominos, ors, cloches]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere() }
  }
  let t = 0
  return {
    groupe,
    table,
    get betes() { return betes.map(b => ({ obj: b.obj, k: b.k })) },
    poser(c: Cascade, tetes: number[]) {
      let nb = 0, no = 0
      enOr = c.d.map(d => d.g)
      rang = c.d.map(d => d.g ? no++ : nb++)
      dominos.count = nb
      ors.count = cloches.count = no
      c.d.forEach((d, i) => {
        debout.setFromAxisAngle(axeY, -d.a)
        placer(i, { x: d.x, y: DOM.H / 2, z: d.z }, debout)
        if (!d.g) dominos.setColorAt(rang[i], col.set(COULEURS[d.c] ?? COULEURS[0]))
      })
      fin()
      if (dominos.instanceColor) dominos.instanceColor.needsUpdate = true
      // Un fanion à côté de chaque tête : un peu en arrière et sur le côté
      fanions.forEach(({ f }, k) => {
        const d = c.d[tetes[k]]
        f.visible = !!d
        if (!d) return
        const ca = Math.cos(d.a), sa = Math.sin(d.a)
        f.position.set(d.x - ca * 0.25 - sa * 0.34, 0, d.z - sa * 0.25 + ca * 0.34)
        f.rotation.y = -d.a + Math.PI / 2
      })
      // Les bêtes : recréées seulement si elles ont changé
      const sig = c.a.map(b => `${b.k}:${b.x}:${b.z}:${b.r}`).join('|')
      if (sig !== signature) {
        signature = sig
        for (const b of betes) groupe.remove(b.obj)
        betes = c.a.map(b => {
          const cr = kit.make(b.k, 1.3)
          cr.obj.position.set(b.x, 0, b.z)
          cr.obj.rotation.y = b.r
          cr.obj.traverse(m => { m.castShadow = true })
          groupe.add(cr.obj)
          return { ...cr, k: b.k }
        })
      } else betes.forEach((b, k) => { b.obj.position.y = 0; b.obj.rotation.z = 0; b.obj.rotation.y = c.a[k].r })
    },
    bouger(i: number, p: V3, q: Q4) { if (i < rang.length) placer(i, p, q) },
    fin,
    sauter(k: number, s: number) {
      const b = betes[k]
      if (!b) return
      const u = Math.max(0, Math.min(1, s))
      b.obj.position.y = 0.75 * Math.sin(Math.PI * u)
      b.obj.rotation.z = 0.22 * Math.sin(2 * Math.PI * u)
    },
    anime(dt: number) {
      t += dt
      for (const b of betes) kit.blink(b, dt)
      fanions.forEach(({ f, drapeau }, k) => { if (f.visible) drapeau.rotation.y = 0.18 * Math.sin(t * 2.6 + k * 1.3) })
    }
  }
}
