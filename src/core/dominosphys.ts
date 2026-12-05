/* @version 2026-12-05 20:53 */
import { DOM, type Cascade } from './dominos'

/* 🁢 LA CHUTE DES DOMINOS — la vraie physique (cannon-es), sans aucune aide :
   ce qu'on voit tomber, c'est elle. Le module cannon est passé en paramètre
   (chargé à la demande dans le jeu, importé tel quel dans les tests Node).

   Les réglages viennent des essais de la maquette (`.maquette/dominos/`) :
   - frottement NUL entre dominos : à 0,05 déjà, deux dominos s'arc-boutent
     et la vague s'arrête ; contre la table, 0,6 ; aucun rebond ;
   - gravité 22 (une chute vive à l'échelle de la table), 12 itérations ;
   - un domino debout DORT jusqu'à ce qu'on le touche, un domino couché se
     rendort : seul le front de la vague coûte (140 corps tous éveillés :
     7,21 ms par pas sur le PC) ;
   - penché à plus de 60°, un domino a déjà poussé le suivant : il prend du
     frottement (0,5) pour ne plus glisser sur lui, et le seuil du sommeil est
     de 0,3 m/s. Sans ça, sans frottement, les couchés glissent sans fin et
     ne dorment jamais (200 en spirale, dans Node : 2,3 ms par pas, pire 6,5,
     tous éveillés ; avec : 0,25 ms, pire 1,1, 35 éveillés au plus). */

type Cannon = typeof import('cannon-es')
type Body = import('cannon-es').Body

export const PHYS = {
  G: 22, ITER: 12, F_SOL: 0.6, F_DOM: 0, POUSSEE: 4.5,
  /** Le pas de la physique (s). */
  PAS_S: 1 / 120,
  /** Penché de plus de ~20° (le haut sous 0,94) : il vient de toucher le suivant (le « tac »). */
  SEUIL_CHUTE: 0.94,
  /** Couché (le haut sous 0,7). */
  SEUIL_TOMBE: 0.7,
  /** Penché de plus de ~5° : la vague l'a atteint (le dernier appuyé contre une bête ne se couche pas). */
  SEUIL_ATTEINT: 0.996,
  /** Penché de plus de 60° : il prend du frottement (il a déjà poussé le suivant). */
  SEUIL_COUCHE: 0.5, F_COUCHE: 0.5,
  /** Sous cette vitesse (m/s) pendant 0,6 s, un corps s'endort. */
  SOMMEIL_V: 0.3,
  /** La cascade finit au plus tard ; plus aucun domino ne bascule depuis tant : c'est la fin
      (les couchés qui glissent encore un peu ne comptent pas : une ligne de 5 n'était « immobile »
      qu'au bout de 5 s, la spirale au bout de 36). */
  FIN_S: 90, CALME_S: 1.2
} as const

/** Ce qui vient d'arriver pendant un pas : un domino qui bascule (sa vitesse de rotation), une bête bousculée. */
export type Evt = { t: 'chute'; i: number; v: number } | { t: 'bete'; k: number }

export interface Chute {
  readonly corps: Body[]
  /** L'heure de la chute de chaque domino (s), null : encore debout. */
  readonly chute: (number | null)[]
  /** Le temps simulé depuis la poussée (s). */
  readonly temps: number
  pousser(i: number): void
  /** Un pas de PAS_S ; ce qui vient d'arriver. */
  pas(): Evt[]
  tombe(i: number): boolean
  /** Plus aucun domino n'a basculé depuis CALME_S, ou la cascade dure depuis FIN_S. */
  calme(): boolean
  /** Le milieu des dominos en train de tomber (penchés entre 10° et 80°, tournant vite) ; null : aucun. */
  front(): { x: number; z: number } | null
  /** Chaque domino atteint par la vague (penché de plus de ~5°) : la fête. */
  toutTombe(): boolean
  /** Les corps éveillés (la mesure). */
  actifs(): number
}

/** Le monde physique d'une cascade debout : tout dort, rien ne bouge avant `pousser`. */
export function chute(C: Cannon, c: Cascade): Chute {
  const world = new C.World({ gravity: new C.Vec3(0, -PHYS.G, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  world.allowSleep = true
  ;(world.solver as import('cannon-es').GSSolver).iterations = PHYS.ITER
  const mSol = new C.Material('sol'), mDom = new C.Material('dom'), mCou = new C.Material('couche'), mBete = new C.Material('bete')
  const contact = (a: import('cannon-es').Material, b: import('cannon-es').Material, friction: number) =>
    world.addContactMaterial(new C.ContactMaterial(a, b, { friction, restitution: 0 }))
  contact(mSol, mDom, PHYS.F_SOL)
  contact(mSol, mCou, PHYS.F_SOL)
  contact(mDom, mDom, PHYS.F_DOM)
  contact(mDom, mCou, PHYS.F_COUCHE)
  contact(mCou, mCou, PHYS.F_COUCHE)
  contact(mBete, mDom, 0.3)
  contact(mBete, mCou, 0.3)
  const sol = new C.Body({ mass: 0, material: mSol })
  sol.addShape(new C.Plane())
  sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(sol)

  const forme = new C.Box(new C.Vec3(DOM.T / 2, DOM.H / 2, DOM.W / 2))
  const corps = c.d.map(d => {
    const b = new C.Body({ mass: 1, material: mDom, sleepSpeedLimit: PHYS.SOMMEIL_V, sleepTimeLimit: 0.6 })
    b.addShape(forme)
    b.position.set(d.x, DOM.H / 2, d.z)
    b.quaternion.setFromEuler(0, -d.a, 0)
    world.addBody(b)
    b.sleep()
    return b
  })
  const estDomino = new Set<Body>(corps)

  // Les bêtes : des corps fixes ; le premier domino qui les touche les fait sauter (une fois)
  const touchee = c.a.map(() => false)
  const recu: Evt[] = []
  c.a.forEach((bt, k) => {
    const b = new C.Body({ mass: 0, material: mBete })
    b.addShape(new C.Cylinder(0.45, 0.45, 1, 12))
    b.position.set(bt.x, 0.5, bt.z)
    b.addEventListener('collide', (e: { body: Body }) => {
      if (touchee[k] || !estDomino.has(e.body)) return
      touchee[k] = true
      recu.push({ t: 'bete', k })
    })
    world.addBody(b)
  })

  const chutes: (number | null)[] = c.d.map(() => null)
  const haut = new C.Vec3(), y = new C.Vec3(0, 1, 0)
  const hautY = (b: Body) => { b.quaternion.vmult(y, haut); return haut.y }
  let temps = 0
  /** La dernière bascule (ou la poussée). */
  let derniere = 0

  return {
    corps,
    chute: chutes,
    get temps() { return temps },
    pousser(i: number) {
      const b = corps[i], d = c.d[i]
      if (!b || !d) return
      b.wakeUp()
      b.angularVelocity.set(Math.sin(d.a) * PHYS.POUSSEE, 0, -Math.cos(d.a) * PHYS.POUSSEE)
      derniere = temps
    },
    pas() {
      world.step(PHYS.PAS_S)
      temps += PHYS.PAS_S
      const out = recu.splice(0)
      corps.forEach((b, i) => {
        if (b.sleepState === C.Body.SLEEPING) return
        const h = hautY(b)
        if (chutes[i] === null && h < PHYS.SEUIL_CHUTE) {
          chutes[i] = temps
          derniere = temps
          out.push({ t: 'chute', i, v: b.angularVelocity.length() })
        }
        if (b.material === mDom && h < PHYS.SEUIL_COUCHE) b.material = mCou
      })
      return out
    },
    tombe: (i: number) => !!corps[i] && hautY(corps[i]) < PHYS.SEUIL_TOMBE,
    calme: () => temps > PHYS.FIN_S || temps - derniere >= PHYS.CALME_S,
    front() {
      let x = 0, z = 0, n = 0
      corps.forEach(b => {
        if (b.sleepState === C.Body.SLEEPING) return
        const h = hautY(b)
        if (h < 0.985 && h > 0.17 && b.angularVelocity.length() > 0.5) { x += b.position.x; z += b.position.z; n++ }
      })
      return n ? { x: x / n, z: z / n } : null
    },
    toutTombe: () => corps.every(b => hautY(b) < PHYS.SEUIL_ATTEINT),
    actifs: () => corps.filter(b => b.sleepState !== C.Body.SLEEPING).length
  }
}
