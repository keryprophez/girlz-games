/* @version 2026-12-06 10:18 */
import type { GameContext, GameDef } from '../core/types'
import { $ } from '../core/utils'
import { createStage, fixedStep, loader, loadPhysics, type Stage, type T3 } from '../core/three3d'
import { arcade, type Arcade } from '../core/arcade'
import { particles, camShake, toScreen, type Particles, type CamShake } from '../core/scene3d'
import { impact } from '../core/impact'
import { sfx, preloadSfx } from '../core/sfx'
import { confetti } from '../core/fx'
import { ICON } from '../core/icons'
import { onPause } from '../core/session'
import { seeded } from '../core/labyrinth'
import {
  LEVEE, LEVER_S, NIVEAUX, TAS_PARTIE, FRISSON, MAX_BAGUETTES, tailleTas, inclinaison, etoiles, points, sorteDe, faisceau,
  analyser, aPrendre, pireVoisine, juger, sortie, trajet, type Sorte, type V3
} from '../core/mikado'
import * as P from '../core/mikadophys'
import { geoBaguette, matBaguette, decorTable, placeBoite, BOITE, CENTRE } from '../core/mikado3d'

/* Le Mikado (5/12) — un vrai tas de baguettes en 3D sur la table de la ferme.
   Il faut LIRE qui est posée sur qui, puis retirer une baguette sans faire
   bouger les autres : le doigt la soulève, l'emmène hors du tas, et elle
   file dans la boîte au fond de la table (+1, la dorée +3). Une voisine qui
   frémit s'allume en orange et tremble, le cœur bat (le frisson) ; si elle
   bouge trop, ralenti, un cœur part et la manche s'arrête : le tas est
   regroupé et relancé. Tas vidé : fête, le suivant a 3 baguettes de plus,
   plus serré. Quatre tas vidés, ou plus de cœurs : fin.

   Choisi par le père sur maquettes (`.maquette/mikado/`, look A) ; la
   physique mesurée avant d'écrire le jeu (`core/mikadophys.ts`, PIEGES.md).
   Spec : `docs/superpowers/specs/2026-12-05-mikado-design.md`. */

const STEP = 1 / 60
const VOL_S = 0.45
const REGROUPE_S = 0.9
/** Temps SIMULÉ du raté (le ralenti à 0,35 l'étire à ~1,9 s). */
const RATE_MS = 650
const OUTRO_MS = 1800
const FETE_MS = 1300
/** Un doigt de 6 ans : la baguette la plus proche à moins de ça (px) est prise. */
const PICK_PX = 30
/** La baguette suit le doigt sans sauter : au plus cette vitesse (m/s). */
const SUIT = 4
const ROUGE = 0xE0301E
/** La caméra : le look A des maquettes (plongée de 50°), reculée de 3,15 à 3,7
    et l'image descendue de 8 % pour que tout le tas (une longueur de baguette
    autour de son centre) et la boîte tiennent dans l'image, sous le score. */
const CAM = { pitch: 50, far: 3.7, tz: 0.1, descend: 0.08 }
const ORANGE = 0xFF6A00

const STICK_ICON = `<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M4 19 19 6M6 21 20 9M3 13 21 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`

type Phase = 'charge' | 'regroupe' | 'lacher' | 'equilibre' | 'jeu' | 'prise' | 'retombe' | 'rate' | 'fete' | 'fin'
type Mesh = import('three').Mesh
type Mat = import('three').MeshStandardMaterial

interface Vol {
  k: number
  p0: V3; q0: import('three').Quaternion
  p1: V3; q1: import('three').Quaternion
  t: number; dur: number; arc: number
  fin?: () => void
}

interface Me {
  ctx: GameContext
  stage: Stage
  T: T3
  game: Arcade
  m: P.Monde
  meshes: Mesh[]
  mats: Map<Sorte, Mat>
  /** Le matériau allumé (frisson, raté) de chaque baguette, créé à la demande. */
  glows: (Mat | null)[]
  rnd: () => number
  phase: Phase
  /** Tas vidés, baguettes du tas, rangées dans la boîte, ramassées en tout. */
  vides: number
  n: number
  boite: number
  ramassees: number
  poser: (() => boolean) | null
  eq: Generator<void, { glissees: number }> | null
  apresEq: (() => void) | null
  a: ReturnType<typeof analyser> | null
  prise: P.Prise | null
  /** La prise d'une baguette lâchée avant d'être sortie, le temps qu'elle retombe. */
  retombe: P.Prise | null
  retombeT: number
  doigt: number | null
  doigtXZ: { x: number; z: number }
  offset: { x: number; z: number }
  grab: V3
  cible: V3
  leveT: number
  auto: { dir: { x: number; z: number } } | null
  autoOn: boolean
  pire: number
  fautive: number
  frisson: boolean
  batT: number
  vols: Vol[]
  vit: number[]
  fx: Particles
  shake: CamShake
  camBase: { p: import('three').Vector3; look: import('three').Vector3 }
  camFocus: V3 | null
  camK: number
  outroT: number
}

let it: Me | null = null

const bot = () => !!(window as unknown as { __BOT?: boolean }).__BOT

/* ---------- Le tas ---------- */

/** Un nouveau tas de n baguettes : elles volent (de la table ou de la boîte)
    vers le faisceau debout au milieu, puis il s'ouvre. */
function nouveauTas(me: Me, n: number) {
  const { T } = me
  me.n = n
  me.boite = 0
  me.a = null
  const plan = faisceau(n, me.rnd, inclinaison(me.vides)).map(p => ({ ...p, x: p.x + CENTRE.x, z: p.z + CENTRE.z }))
  // Où sont les baguettes maintenant (sur la table, dans la boîte, ou cachées : dans la boîte)
  const avant = me.meshes.map((mesh, k) => mesh.visible
    ? { p: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z }, q: mesh.quaternion.clone() }
    : (() => { const b = placeBoite(k); return { p: b.p, q: new T.Quaternion().setFromEuler(new T.Euler(0, b.ry, 0)) } })())
  P.lacher(me.m, plan)
  me.vols = []
  me.meshes.forEach((mesh, k) => {
    unglow(me, k)
    mesh.visible = k < n
    if (k >= n) return
    const b = me.m.bodies[k]
    me.vols.push({
      k, p0: avant[k].p, q0: avant[k].q,
      p1: { x: b.position.x, y: b.position.y, z: b.position.z },
      q1: new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w),
      t: -k * 0.012, dur: REGROUPE_S, arc: 0.35
    })
  })
  me.vit = me.m.bodies.map(() => 0)
  me.phase = 'regroupe'
  sfx('whoosh', { vol: 0.45, rate: 0.8 })
}

/** Le faisceau est en place : il s'ouvre. */
function ouvrir(me: Me) {
  me.phase = 'lacher'
  me.poser = P.poseur(me.m)
}

/** Le tas (ou une partie) se met en équilibre, une baguette à la fois, puis `ensuite`. */
function equilibrer(me: Me, quelles: number[] | undefined, ensuite: () => void) {
  me.phase = 'equilibre'
  me.eq = P.equilibrer(me.m, quelles)
  me.apresEq = ensuite
}

function enJeu(me: Me) {
  me.a = analyser(P.segments(me.m))
  me.phase = 'jeu'
}

const surTable = (me: Me) => me.m.table.filter(Boolean).length

/* ---------- Le geste ---------- */

/** La baguette à prendre (main, mode auto) : son point de prise, et vers où la sortir. */
function geste(me: Me, laquelle?: number): { i: number; grab: V3; dir: { x: number; z: number }; out: V3 } | null {
  if (!me.a) return null
  const segs = P.segments(me.m)
  const i = laquelle ?? aPrendre(me.a, segs)
  if (i < 0) return null
  const [a, b] = segs[i]!
  // Le centre du tas : la moyenne des baguettes sur la table
  let cx = 0, cz = 0, nb = 0
  for (const s of segs) if (s) { cx += (s[0].x + s[1].x) / 2; cz += (s[0].z + s[1].z) / 2; nb++ }
  cx /= nb; cz /= nb
  const loin = Math.hypot(b.x - cx, b.z - cz) > Math.hypot(a.x - cx, a.z - cz)
  const far = loin ? b : a, near = loin ? a : b
  const grab = { x: near.x + (far.x - near.x) * 0.6, y: near.y + (far.y - near.y) * 0.6, z: near.z + (far.z - near.z) * 0.6 }
  const dn = Math.hypot(far.x - near.x, far.z - near.z) || 1
  const dir = { x: (far.x - near.x) / dn, z: (far.z - near.z) / dn }
  return { i, grab, dir, out: { x: grab.x + dir.x * 0.8, y: grab.y + LEVEE, z: grab.z + dir.z * 0.8 } }
}

/** La baguette sous le doigt (page px) : touchée en plein, sinon la plus proche à l'écran. */
function choisir(me: Me, cx: number, cy: number): { i: number; point: V3 } | null {
  const segs = P.segments(me.m)
  let best = -1, bestD = PICK_PX, bestS = 0, bestY = -1
  segs.forEach((s, i) => {
    if (!s) return
    const a = toScreen(me.stage, s[0]), b = toScreen(me.stage, s[1])
    const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1
    const t = Math.min(1, Math.max(0, ((cx - a.x) * vx + (cy - a.y) * vy) / l2))
    const d = Math.hypot(a.x + vx * t - cx, a.y + vy * t - cy)
    const y = s[0].y + (s[1].y - s[0].y) * t
    // À distance égale (deux baguettes croisées sous le doigt), celle du dessus
    if (d < bestD - 4 || (d < bestD + 4 && y > bestY && d <= PICK_PX)) { best = i; bestD = d; bestS = t; bestY = y }
  })
  if (best < 0) return null
  const [a, b] = segs[best]!
  return { i: best, point: { x: a.x + (b.x - a.x) * bestS, y: a.y + (b.y - a.y) * bestS, z: a.z + (b.z - a.z) * bestS } }
}

function commencer(me: Me, i: number, point: V3) {
  me.prise = P.prendre(me.m, i, point, me.a!.touche[i])
  me.grab = point
  me.cible = { ...point }
  me.leveT = 0
  me.pire = 0
  me.fautive = -1
  me.frisson = false
  me.batT = 0
  me.phase = 'prise'
  sfx('pluck', { vol: 0.5, rate: 1.2 })
}

/** Le doigt s'est levé avant que la baguette soit sortie : elle retombe, jugée pareil. */
function lacherAvant(me: Me) {
  if (!me.prise) return
  P.relacher(me.m, me.prise, false)
  me.retombe = me.prise
  me.prise = null
  me.retombeT = 0
  me.phase = 'retombe'
}

/** Le jugement : la voisine qui a le plus bougé depuis la prise. */
function juge(me: Me, pr: P.Prise) {
  const p = pireVoisine(pr.avant, P.segments(me.m), pr.voisines)
  if (p.d > me.pire) { me.pire = p.d; me.fautive = p.j }
  const seuil = NIVEAUX[me.ctx.tier].seuil
  const v = juger(me.pire, seuil)
  if (v === 'rate') return rate(me)
  if (v === 'frisson' && me.fautive >= 0) {
    me.frisson = true
    glow(me, me.fautive, ORANGE, 0.35 + 0.65 * Math.min(1, (me.pire - FRISSON) / (seuil - FRISSON)))
  }
}

/** Sortie du tas : elle file dans la boîte. */
function reussite(me: Me) {
  const pr = me.prise!
  me.prise = null
  P.relacher(me.m, pr)
  P.ranger(me.m, pr.i)
  unglowAll(me)
  const k = pr.i, s = sorteDe(k)
  me.ramassees++
  if (me.frisson) {
    // Ouf : la baguette est sortie, mais une voisine a frémi — le combo repart
    me.game.miss()
    me.game.hit(points(s))
    me.game.flash(ICON.heart, 'near')
  } else me.game.hit(points(s), { perfect: true })
  sfx('whoosh', { vol: 0.5 })
  const mesh = me.meshes[k], dest = placeBoite(me.boite++)
  me.vols.push({
    k, p0: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z }, q0: mesh.quaternion.clone(),
    p1: dest.p, q1: new me.T.Quaternion().setFromEuler(new me.T.Euler(0, dest.ry, 0)),
    t: 0, dur: VOL_S, arc: 0.4,
    fin: () => {
      sfx('drop', { vol: 0.45 })
      if (s === 'or') me.fx.burst({ x: dest.p.x, y: dest.p.y + 0.05, z: dest.p.z }, { count: 26, color: ['#FFD54A', '#FFF1A8'], speed: 1.6, life: 0.8, size: 0.05 })
    }
  })
  if (!surTable(me)) {
    me.phase = 'fete'
    me.game.after(VOL_S * 1000 + 150, () => { if (it === me) tasVide(me) })
    return
  }
  // Les voisines se remettent en équilibre (sans elle), puis on rejoue
  equilibrer(me, pr.voisines, () => enJeu(me))
}

function tasVide(me: Me) {
  me.vides++
  confetti()
  sfx('confirm', { vol: 0.8 })
  me.fx.burst({ x: BOITE.x, y: 0.2, z: BOITE.z }, { count: 60, color: ['#FFD54A', '#FF7A59', '#5BC0EB', '#9BE564'], speed: 2.2, life: 1.1, size: 0.06 })
  if (me.vides >= TAS_PARTIE) return fin(me, true)
  me.game.after(FETE_MS, () => { if (it === me) nouveauTas(me, tailleTas(me.ctx.tier, me.vides)) })
}

/** Une voisine a trop bougé : ralenti, la fautive en rouge, un cœur part, la manche s'arrête. */
function rate(me: Me) {
  if (me.phase === 'rate' || me.phase === 'fin') return
  if (me.prise) { P.relacher(me.m, me.prise); me.prise = null }
  if (me.retombe) { P.degelerTout(me.m); me.retombe = null }
  me.phase = 'rate'
  unglowAll(me)
  if (me.fautive >= 0) {
    glow(me, me.fautive, ROUGE, 0.9)
    const b = me.m.bodies[me.fautive]
    me.camFocus = { x: b.position.x, y: b.position.y, z: b.position.z }
  }
  me.stage.timeScale = 0.35
  me.shake.hit(0.25)
  impact(0.55, { matter: 'bois', noShake: true })
  const last = me.game.hurt()
  me.game.after(RATE_MS, () => {
    if (it !== me) return
    me.stage.timeScale = 1
    me.camFocus = null
    if (last) fin(me, false)
    else nouveauTas(me, me.n)
  })
}

function fin(me: Me, victoire: boolean) {
  me.phase = 'fin'
  me.outroT = 0
  const n = me.ramassees
  if (!victoire) {
    // Le tas s'effondre au ralenti, la caméra recule
    P.degelerTout(me.m)
    P.reveiller(me.m)
    me.m.bodies.forEach((b, k) => {
      if (!me.m.table[k]) return
      b.angularVelocity.set((me.rnd() - 0.5) * 6, (me.rnd() - 0.5) * 2, (me.rnd() - 0.5) * 6)
      b.velocity.set((me.rnd() - 0.5) * 0.8, 1 + me.rnd(), (me.rnd() - 0.5) * 0.8)
    })
    me.stage.timeScale = 0.45
    impact(0.8, { matter: 'bois', noShake: true })
  }
  me.game.end({
    title: victoire ? 'Quatre tas vidés !' : me.vides >= 2 ? 'Beau Mikado !' : 'Le tas a bougé !',
    msg: `Tu as ramassé ${n} baguette${n > 1 ? 's' : ''}` + (me.vides && !victoire ? ` et vidé ${me.vides} tas` : ''),
    outroMs: victoire ? FETE_MS : OUTRO_MS
  })
}

/* ---------- L'allumage d'une baguette (frisson, raté) ---------- */

function glow(me: Me, k: number, color: number, intensity: number) {
  let g = me.glows[k]
  if (!g) { g = me.mats.get(sorteDe(k))!.clone(); me.glows[k] = g }
  g.emissive.setHex(color)
  g.emissiveIntensity = intensity
  me.meshes[k].material = g
}
function unglow(me: Me, k: number) { me.meshes[k].material = me.mats.get(sorteDe(k))! }
function unglowAll(me: Me) { me.meshes.forEach((_, k) => unglow(me, k)) }

/* ---------- Chaque pas, chaque image ---------- */

function pasFixe(me: Me) {
  const { m } = me
  switch (me.phase) {
    case 'lacher': {
      if (me.poser!()) { me.poser = null; equilibrer(me, undefined, () => enJeu(me)) }
      // Le clac du bois : une baguette qui s'arrête net contre la table ou une autre
      let f = 0
      m.bodies.forEach((b, k) => {
        const v = b.velocity.length()
        if (me.vit[k] > 1.5 && v < me.vit[k] * 0.4) f = Math.max(f, me.vit[k])
        me.vit[k] = v
      })
      if (f) impact(Math.min(1, f / 7), { matter: 'bois', noShake: true })
      break
    }
    case 'prise': {
      const pr = me.prise!
      me.leveT += STEP
      let want: V3
      if (me.auto) want = trajet(me.grab, me.auto.dir, me.leveT, 2.6)
      else {
        const lift = Math.min(1, me.leveT / LEVER_S) * LEVEE
        const libre = me.leveT >= LEVER_S
        want = { x: libre ? me.doigtXZ.x + me.offset.x : me.grab.x, y: me.grab.y + lift, z: libre ? me.doigtXZ.z + me.offset.z : me.grab.z }
      }
      // La main suit sans sauter
      const dx = want.x - me.cible.x, dz = want.z - me.cible.z, d = Math.hypot(dx, dz), max = SUIT * STEP
      const k = d > max ? max / d : 1
      me.cible = { x: me.cible.x + dx * k, y: want.y, z: me.cible.z + dz * k }
      P.guider(m, me.cible)
      P.pas(m)
      juge(me, pr)
      if (me.phase === 'prise' && me.leveT >= LEVER_S && sortie(pr.depart, m.bodies[pr.i].position)) reussite(me)
      break
    }
    case 'retombe': {
      const pr = me.retombe!
      P.pas(m)
      me.retombeT += STEP
      juge(me, pr)
      if (me.phase !== 'retombe') break
      const calme = [pr.i, ...pr.voisines].every(k => m.bodies[k].sleepState === m.C.Body.SLEEPING || m.bodies[k].velocity.length() < 0.05)
      if ((me.retombeT > 0.3 && calme) || me.retombeT > 1.5) {
        me.retombe = null
        unglowAll(me)
        P.degelerTout(m)
        impact(0.25, { matter: 'bois', noShake: true })
        equilibrer(me, [pr.i, ...pr.voisines], () => enJeu(me))
      }
      break
    }
    case 'rate':
    case 'fin':
      P.pas(m)
      break
  }
}

/** La mise en équilibre, étalée : quelques millisecondes par image. */
function equilibre(me: Me) {
  if (!me.eq) return
  const t0 = performance.now(), budget = bot() ? 40 : 4
  let r = me.eq.next()
  while (!r.done && performance.now() - t0 < budget) r = me.eq.next()
  if (r.done) {
    me.eq = null
    const ensuite = me.apresEq
    me.apresEq = null
    ensuite?.()
  }
}

function vols(me: Me, dt: number) {
  const { T } = me
  for (let i = me.vols.length - 1; i >= 0; i--) {
    const v = me.vols[i]
    v.t += dt
    const u = Math.min(1, Math.max(0, v.t / v.dur)), e = u * u * (3 - 2 * u)
    const mesh = me.meshes[v.k]
    mesh.position.set(v.p0.x + (v.p1.x - v.p0.x) * e, v.p0.y + (v.p1.y - v.p0.y) * e + Math.sin(Math.PI * u) * v.arc, v.p0.z + (v.p1.z - v.p0.z) * e)
    mesh.quaternion.copy(v.q0).slerp(v.q1, e)
    if (u >= 1) { me.vols.splice(i, 1); v.fin?.() }
  }
  if (me.phase === 'regroupe' && !me.vols.length) ouvrir(me)
  void T
}

/** Les baguettes de la table suivent leur corps ; la fautive tremble. */
function sync(me: Me, now: number) {
  const volent = new Set(me.vols.map(v => v.k))
  me.m.bodies.forEach((b, k) => {
    if (!me.m.table[k] || volent.has(k) || me.phase === 'regroupe') return
    const mesh = me.meshes[k]
    mesh.position.set(b.position.x, b.position.y, b.position.z)
    mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
    if (me.frisson && k === me.fautive && (me.phase === 'prise' || me.phase === 'retombe')) {
      mesh.position.x += Math.sin(now * 0.07) * 0.004
      mesh.position.z += Math.cos(now * 0.09) * 0.004
    }
  })
}

function camera(me: Me, dt: number) {
  const cam = me.stage.camera, { p, look } = me.camBase
  if (me.phase === 'fin') me.outroT += dt
  const want = me.camFocus ? 0.4 : 0
  me.camK += (want - me.camK) * Math.min(1, dt * 4)
  const f = me.camFocus ?? { x: look.x, y: look.y, z: look.z }
  const back = me.phase === 'fin' ? Math.min(0.5, me.outroT * 0.4) : 0
  const lx = look.x + (f.x - look.x) * me.camK, ly = look.y + (f.y - look.y) * me.camK, lz = look.z + (f.z - look.z) * me.camK
  const k = 1 - me.camK * 0.45 + back
  cam.position.set(lx + (p.x - look.x) * k, ly + (p.y - look.y) * k, lz + (p.z - look.z) * k)
  cam.lookAt(lx, ly, lz)
}

/* ---------- Le jeu ---------- */

export const mikado: GameDef = {
  id: 'mikado', name: 'Le Mikado', icon: '🥢', sq: 'sq-peach', cat: 'action', music: 'meadow',
  subtitle: 'Retire une baguette sans faire bouger les autres !',
  // La main : prendre la baguette la plus dégagée et l'emmener hors du tas
  hand: () => {
    const me = it
    if (!me || me.phase !== 'jeu' || me.autoOn) return null
    const g = geste(me)
    return g ? { drag: [toScreen(me.stage, g.grab), toScreen(me.stage, g.out)] } : null
  },
  mount(c) {
    c.root.innerHTML = `<div class="arena mkd-arena" id="mkdArena"></div>`
    const arena = $('mkdArena')
    const hideLoader = loader(arena, 'mikado')
    preloadSfx(['pluck', 'whoosh', 'drop', 'tick', 'confirm', 'error'])
    let dead = false
    let offPause: (() => void) | null = null

    ;(async () => {
      const [T, C] = await loadPhysics()
      if (dead) return
      // Le cadrage du look A choisi sur maquettes : la table vue à 50°
      const pitch = CAM.pitch * Math.PI / 180
      const stage = await createStage(arena, {
        sky: '#BFE3F5', fog: [9, 26], fogColor: '#CFE8F2', fov: 34,
        cam: [0, CAM.far * Math.sin(pitch), CAM.far * Math.cos(pitch) + CAM.tz], target: [0, 0, CAM.tz],
        hemi: ['#E4F2FF', '#7E9A5C', 1.1],
        sun: { pos: [1.7, 5, 2.6], color: '#FFF2DC', intensity: 2.5, area: 2.3, far: 14 },
        fill: 0.45, exposure: 1.0, iblIntensity: 0.55
      })
      if (dead) { stage.dispose(); return }
      // L'image descendue (la maquette était servie dans une arène à marges,
      // 64 px en haut et 16 sur le côté ; sans elles, la boîte passait sous le score)
      const cadrer = () => {
        const w = Math.max(1, arena.clientWidth), h = Math.max(1, arena.clientHeight)
        stage.camera.setViewOffset(w, h, -0.0125 * w, -CAM.descend * h, w, h)
      }
      cadrer()
      stage.onResize = cadrer
      decorTable(stage)
      const geo = geoBaguette(T)
      const mats = new Map<Sorte, Mat>()
      for (const s of ['rouge', 'bleu', 'vert', 'jaune', 'or'] as Sorte[]) mats.set(s, matBaguette(stage, s))
      const meshes = Array.from({ length: 30 }, (_, k) => {
        const mesh = new T.Mesh(geo, mats.get(sorteDe(k))!)
        mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false
        stage.scene.add(mesh)
        return mesh
      })

      const game = arcade(c, {
        host: arena, lives: NIVEAUX[c.tier].coeurs, scoreIcon: STICK_ICON, plainScore: true, bigScore: true,
        stars: () => etoiles(me.vides)
      })
      const me: Me = {
        ctx: c, stage, T, game, m: P.creerMonde(C), meshes, mats, glows: meshes.map(() => null),
        rnd: seeded((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0),
        phase: 'charge', vides: 0, n: 0, boite: 0, ramassees: 0,
        poser: null, eq: null, apresEq: null, a: null, prise: null, retombe: null, retombeT: 0,
        doigt: null, doigtXZ: { x: 0, z: 0 }, offset: { x: 0, z: 0 }, grab: { x: 0, y: 0, z: 0 }, cible: { x: 0, y: 0, z: 0 },
        leveT: 0, auto: null, autoOn: false, pire: 0, fautive: -1, frisson: false, batT: 0,
        vols: [], vit: [], fx: particles(stage, 300), shake: camShake(stage),
        camBase: { p: stage.camera.position.clone(), look: new T.Vector3(0, 0, CAM.tz) }, camFocus: null, camK: 0, outroT: 0
      }
      it = me
      hideLoader()
      nouveauTas(me, tailleTas(c.tier, 0))

      /* Le doigt : un seul à la fois (on suit son pointerId) */
      const plan = new T.Plane(new T.Vector3(0, 1, 0), 0)
      const ray = new T.Raycaster(), ndc = new T.Vector2(), hit = new T.Vector3()
      const surPlan = (e: PointerEvent) => {
        const r = stage.renderer.domElement.getBoundingClientRect()
        ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, stage.camera)
        return ray.ray.intersectPlane(plan, hit)
      }
      const down = (e: PointerEvent) => {
        if (it !== me || me.phase !== 'jeu' || me.prise || me.doigt !== null || me.autoOn) return
        const ch = choisir(me, e.clientX, e.clientY)
        if (!ch) return
        plan.constant = -(ch.point.y + LEVEE)
        const f = surPlan(e)
        if (!f) return
        me.doigt = e.pointerId
        try { arena.setPointerCapture(e.pointerId) } catch { /* déjà levé */ }
        me.offset = { x: ch.point.x - f.x, z: ch.point.z - f.z }
        me.doigtXZ = { x: f.x, z: f.z }
        me.auto = null
        commencer(me, ch.i, ch.point)
      }
      const move = (e: PointerEvent) => {
        if (it !== me || e.pointerId !== me.doigt) return
        const f = surPlan(e)
        if (f) me.doigtXZ = { x: f.x, z: f.z }
      }
      const up = (e: PointerEvent) => {
        if (it !== me || e.pointerId !== me.doigt) return
        me.doigt = null
        if (me.phase === 'prise' && !me.auto) lacherAvant(me)
      }
      arena.addEventListener('pointerdown', down)
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', up)
      arena.addEventListener('lostpointercapture', up)
      // La pause (minuteur, onglet caché) pendant une prise : la baguette est lâchée
      offPause = onPause(p => {
        if (p && it === me && me.doigt !== null) { me.doigt = null; if (me.phase === 'prise' && !me.auto) lacherAvant(me) }
      })

      if (bot()) {
        // Accroche des bots et des affiches : l'état, une baguette libre à l'écran, le mode auto
        (window as unknown as { __mk: unknown }).__mk = {
          get phase() { return it?.phase ?? 'charge' },
          get sur() { return it ? surTable(it) : 0 },
          get vides() { return it?.vides ?? 0 },
          get score() { return it?.game.s.score ?? 0 },
          get leve() { return it && it.phase === 'prise' ? Math.min(1, it.leveT / LEVER_S) : 0 },
          libre() {
            const g = it && it.phase === 'jeu' ? geste(it) : null
            if (!it || !g) return null
            const a = toScreen(it.stage, g.grab), b = toScreen(it.stage, g.out)
            const n = Math.hypot(b.x - a.x, b.y - a.y) || 1
            return { x: a.x, y: a.y, dx: (b.x - a.x) / n, dy: (b.y - a.y) / n }
          },
          /** La baguette la plus recouverte (la vérification du raté) */
          coincee() {
            if (!it || it.phase !== 'jeu' || !it.a) return null
            const a = it.a
            let k = -1
            it.m.table.forEach((sur, i) => { if (sur && (k < 0 || a.dessus[i].length > a.dessus[k].length)) k = i })
            const g = k >= 0 ? geste(it, k) : null
            if (!g) return null
            const p = toScreen(it.stage, g.grab), q = toScreen(it.stage, g.out)
            const n = Math.hypot(q.x - p.x, q.y - p.y) || 1
            return { x: p.x, y: p.y, dx: (q.x - p.x) / n, dy: (q.y - p.y) / n, dessus: a.dessus[k].length }
          },
          /** Relance un tas de n baguettes (la mesure du plus gros tas) */
          tas(n: number) { if (it && it.phase === 'jeu') nouveauTas(it, Math.min(MAX_BAGUETTES, n)) },
          get auto() { return !!it?.autoOn },
          set auto(v: boolean) { if (it) it.autoOn = v }
        }
      }

      const step = fixedStep(STEP, bot() ? 30 : 4)
      stage.start((dt, now) => {
        if (it !== me) return
        game.tick(dt)
        // Le mode auto (bots, affiche) : il tire lui-même la baguette la plus dégagée
        if (me.autoOn && me.phase === 'jeu') {
          const g = geste(me)
          if (g) { me.auto = { dir: g.dir }; commencer(me, g.i, g.grab) }
        }
        step(dt, () => pasFixe(me))
        if (me.phase === 'equilibre') equilibre(me)
        vols(me, dt)
        sync(me, now)
        // Le battement de cœur pendant un frisson
        if (me.frisson && (me.phase === 'prise' || me.phase === 'retombe')) {
          me.batT += dt
          if (me.batT > 0.42) { me.batT = 0; sfx('tick', { vol: 0.5, rate: 0.7 }) }
        }
        // Le raté : la fautive clignote, rouge et blanc (du rouge seul ne se
        // verrait pas sur une baguette rouge)
        if ((me.phase === 'rate' || me.phase === 'fin') && me.fautive >= 0) {
          const g = me.glows[me.fautive]
          if (g && me.meshes[me.fautive].material === g) g.emissive.setHex(Math.sin(now * 0.02) > 0 ? ROUGE : 0xFFF4E8)
        }
        camera(me, dt)
        me.shake.apply(dt)
        me.fx.update(dt)
      })

      stage.keep({ dispose() {
        arena.removeEventListener('pointerdown', down)
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', up)
        arena.removeEventListener('lostpointercapture', up)
        me.glows.forEach(g => g?.dispose())
        me.fx.dispose()
        me.game.dispose()
      } })
    })().catch(err => { if (!dead) throw err })

    return () => {
      dead = true
      offPause?.()
      offPause = null
      if (it) {
        it.stage.dispose()
        it = null
      }
    }
  }
}
