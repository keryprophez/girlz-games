/* @version 2026-12-05 11:04 */
import type { Stage, T3 } from './three3d'
import { woodTex } from './three3d'
import { critterKit, type Critter } from './critters'
import { COULEURS, DOM, MAX_DOMINOS, OR, TABLE_R, premier, type Animal, type Cascade } from './dominos'

/* 🁢 LA CASCADE DE DOMINOS, LA SCÈNE — l'herbe du pré, la grande table ronde
   en bois et son boudin crème (la maquette `.maquette/dominos/`), les dominos
   dessinés d'un coup (un `InstancedMesh`, une instance par domino, l'or pour
   une clochette), leurs grelots (une instance par domino, à zéro pour les
   autres), le fanion vert à côté du premier, les bêtes de la ferme.

   Tout ce qui est sur la table vit dans `groupe`, qui tourne sous deux
   doigts : les coordonnées de la cascade sont celles de la table. */

type V3 = { x: number; y: number; z: number }
type Q4 = { x: number; y: number; z: number; w: number }

export interface Plateau {
  /** La table et tout ce qui est dessus (tourne autour de la verticale). */
  groupe: import('three').Group
  /** La table (le doigt la vise). */
  table: import('three').Mesh
  /** Les bêtes, dans l'ordre de la cascade. */
  betes: { obj: import('three').Object3D; k: Animal }[]
  /** Tout debout, d'après la cascade (les bêtes recréées si elles ont changé). */
  poser(c: Cascade): void
  /** Un domino là où la physique le met (repère de la table). */
  bouger(i: number, p: V3, q: Q4): void
  /** Après des `bouger` : les instances à redessiner. */
  fin(): void
  /** Le bond de la bête k, t de 0 (posée) à 1 (reposée). */
  sauter(k: number, t: number): void
  /** Les yeux qui clignent, le fanion qui flotte. */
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

  // Les dominos et leurs grelots : une instance par domino
  const dominos = new T.InstancedMesh(new RB.RoundedBoxGeometry(DOM.T, DOM.H, DOM.W, 3, 0.03), new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.04 }), MAX_DOMINOS)
  dominos.castShadow = true
  dominos.receiveShadow = true
  dominos.count = 0
  const grelots = new T.InstancedMesh(new T.SphereGeometry(0.11, 16, 12), new T.MeshStandardMaterial({ color: 0xFFD95A, metalness: 0.7, roughness: 0.25 }), MAX_DOMINOS)
  grelots.castShadow = true
  grelots.count = 0
  groupe.add(dominos, grelots)

  // Le fanion vert, planté à côté du premier domino
  const fanion = new T.Group()
  const mat = new T.Mesh(new T.CylinderGeometry(0.025, 0.03, 1.25, 8), new T.MeshStandardMaterial({ color: 0xF4EAE0, roughness: 0.6 }))
  mat.position.y = 0.62
  mat.castShadow = true
  const toile = new T.BufferGeometry()
  toile.setAttribute('position', new T.Float32BufferAttribute([0, 1.22, 0, 0, 0.9, 0, 0.42, 1.06, 0], 3))
  toile.computeVertexNormals()
  const drapeau = new T.Mesh(toile, new T.MeshStandardMaterial({ color: 0x5EC97B, roughness: 0.6, side: T.DoubleSide }))
  drapeau.castShadow = true
  fanion.add(mat, drapeau)
  fanion.visible = false
  groupe.add(fanion)

  const kit = stage.keep(critterKit(T))
  let betes: (Critter & { k: Animal })[] = []
  let signature = ''

  const o = new T.Object3D(), col = new T.Color(), haut = new T.Vector3()
  let chimes: boolean[] = []

  const placer = (i: number, p: V3, q: Q4) => {
    o.position.set(p.x, p.y, p.z)
    o.quaternion.set(q.x, q.y, q.z, q.w)
    o.scale.setScalar(1)
    o.updateMatrix()
    dominos.setMatrixAt(i, o.matrix)
    if (chimes[i]) {
      haut.set(0, DOM.H / 2 + 0.13, 0).applyQuaternion(o.quaternion)
      o.position.add(haut)
    } else o.scale.setScalar(0)
    o.updateMatrix()
    grelots.setMatrixAt(i, o.matrix)
  }
  const debout = new T.Quaternion(), axeY = new T.Vector3(0, 1, 0)

  const fin = () => {
    dominos.instanceMatrix.needsUpdate = true
    grelots.instanceMatrix.needsUpdate = true
    dominos.computeBoundingSphere()
    grelots.computeBoundingSphere()
  }
  let t = 0
  return {
    groupe,
    table,
    get betes() { return betes.map(b => ({ obj: b.obj, k: b.k })) },
    poser(c: Cascade) {
      chimes = c.d.map(d => d.g)
      dominos.count = grelots.count = c.d.length
      c.d.forEach((d, i) => {
        debout.setFromAxisAngle(axeY, -d.a)
        placer(i, { x: d.x, y: DOM.H / 2, z: d.z }, debout)
        dominos.setColorAt(i, col.set(d.g ? OR : COULEURS[d.c] ?? COULEURS[0]))
      })
      fin()
      if (dominos.instanceColor) dominos.instanceColor.needsUpdate = true
      // Le fanion : à côté du premier, un peu en arrière et sur le côté
      const p = premier(c)
      fanion.visible = p >= 0
      if (p >= 0) {
        const d = c.d[p], ca = Math.cos(d.a), sa = Math.sin(d.a)
        fanion.position.set(d.x - ca * 0.25 - sa * 0.34, 0, d.z - sa * 0.25 + ca * 0.34)
        fanion.rotation.y = -d.a + Math.PI / 2
      }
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
    bouger(i: number, p: V3, q: Q4) { placer(i, p, q) },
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
      drapeau.rotation.y = 0.18 * Math.sin(t * 2.6)
    }
  }
}
