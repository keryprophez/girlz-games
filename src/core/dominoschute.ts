/* @version 2026-12-07 07:26 */
import { DOM, type Cascade } from './dominos'

/* 🁢 LA CHUTE DES DOMINOS — scriptée, sans moteur physique (la vraie
   physique, cannon-es, coûtait 5 ms par pas sur un processeur ralenti six
   fois, deux pas par image, et s'arrêtait au moindre trou ou virage d'une
   ligne d'enfant).

   La vague : Pousser pousse chaque TÊTE de ligne en même temps (le plus
   petit indice que la vague n'atteint pas, puis le suivant…). Un domino qui
   tombe atteint chaque domino devant lui jusqu'à PORTEE (un trou d'un
   domino est franchi) et COTE sur le côté ; celui-ci part quand le haut du
   premier le touche, vers l'avant de sa ligne ou vers l'arrière, du côté
   opposé au choc. Tout est calculé d'avance, une fois : l'heure où chacun
   est heurté, son sens, ce sur quoi il va s'appuyer.

   Le mouvement : chaque domino tourne autour de son arête avant (la chute
   libre d'une planche, θ'' = 3g/2h · sin θ, avec l'élan du choc) et
   s'arrête sur ce qu'il touche — la géométrie exacte de deux planches :
   appuyé sur un domino penché de φ à s devant lui, il ne dépasse pas
   φ + asin((s cos φ − e) / h) (e l'épaisseur). Une chaîne finit donc
   couchée à ~70° (cos φ = e / s), le dernier à plat ou contre une bête,
   comme la physique mesurée. L'angle ne dépend que du temps : le même à
   10 ou à 240 images par seconde. */

export const CHUTE = {
  /** La gravité de la table (m/s²) : une chute vive à l'échelle des dominos. */
  G: 22,
  /** L'élan d'un domino poussé ou heurté (rad/s) : ~12 dominos par seconde. */
  W0: 4,
  /** Il atteint un domino jusqu'à tant devant son centre (m) et tant sur le côté. */
  PORTEE: 1.0, COTE: DOM.W,
  /** Le rayon d'une bête (son corps). */
  BETE_R: 0.45,
  /** Le calme après le dernier couché, puis c'est la fin ; au plus tard FIN_S. */
  CALME_S: 0.6, FIN_S: 120
} as const

/** Ce qui arrive : un domino heurté (le « tac », `k` son rang dans la vague), une bête touchée. */
export type Evt = { t: 'tac'; i: number; k: number } | { t: 'bete'; k: number }

type V3 = { x: number; y: number; z: number }
type Q4 = { x: number; y: number; z: number; w: number }

const DEMI_PI = Math.PI / 2
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/* La chute libre d'une planche autour de son arête, de θ = 0 avec l'élan
   W0 : un échantillon par milliseconde jusqu'à plat. */
const K = 3 * CHUTE.G / (2 * DOM.H)
const LIBRE: Float64Array = (() => {
  const out = [0]
  let th = 0, w: number = CHUTE.W0
  const h = 1e-4
  for (let k = 1; th < DEMI_PI && k < 1e6; k++) {
    w += K * Math.sin(th) * h
    th += w * h
    if (k % 10 === 0) out.push(Math.min(th, DEMI_PI))
  }
  if (out[out.length - 1] < DEMI_PI) out.push(DEMI_PI)
  return Float64Array.from(out)
})()
/** L'angle après τ secondes de chute libre. */
function libre(tau: number): number {
  if (tau <= 0) return 0
  const f = tau * 1000, k = Math.floor(f)
  if (k >= LIBRE.length - 1) return DEMI_PI
  return LIBRE[k] + (LIBRE[k + 1] - LIBRE[k]) * (f - k)
}
/** Le temps de chute libre jusqu'à l'angle θ (s). */
function tempsPour(th: number): number {
  if (th <= 0) return 0
  let lo = 0, hi = LIBRE.length - 1
  if (th >= LIBRE[hi]) return hi / 1000
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (LIBRE[m] < th) lo = m; else hi = m }
  return (lo + (th - LIBRE[lo]) / (LIBRE[hi] - LIBRE[lo])) / 1000
}
/** Appuyé sur un domino penché de φ, à s devant lui (centre à centre) : l'angle qu'il ne dépasse pas. */
const borne = (phi: number, s: number) => Math.min(DEMI_PI, phi + Math.asin(clamp((s * Math.cos(phi) - DOM.T) / DOM.H, -1, 1)))
/** Le haut du domino touche une bête dont le corps commence à `d` de son arête avant : l'angle ; null, trop loin. */
const contreBete = (d: number) => d / DOM.H >= 1 ? null : Math.asin(clamp(d / DOM.H, 0, 1))

interface Plan {
  tetes: number[]
  /** L'heure du choc (s) ; null : jamais atteint. */
  debut: (number | null)[]
  /** +1 : il tombe vers l'avant de sa ligne (son angle a) ; −1 : vers l'arrière. */
  sens: Int8Array
  /** Les dominos sur lesquels il peut s'appuyer (les trois plus proches devant lui), et la bête. */
  appuis: { j: number; s: number }[][]
  bete: (number | null)[]
  /** Du dernier heurté au premier : l'ordre du calcul des angles. */
  ordre: number[]
  evts: { t: number; e: Evt }[]
  fin: number
}

/** Les voisins à portée de chaque domino (une grille de cases de 1,1 m). */
function voisinage(c: Cascade): number[][] {
  const R = Math.hypot(CHUTE.PORTEE, CHUTE.COTE) + 0.01, cell = R
  const grille = new Map<number, number[]>()
  const cle = (cx: number, cz: number) => (cx + 64) * 128 + (cz + 64)
  c.d.forEach((d, i) => {
    const k = cle(Math.floor(d.x / cell), Math.floor(d.z / cell))
    const l = grille.get(k)
    if (l) l.push(i); else grille.set(k, [i])
  })
  return c.d.map((d, i) => {
    const out: number[] = []
    const cx = Math.floor(d.x / cell), cz = Math.floor(d.z / cell)
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const j of grille.get(cle(cx + a, cz + b)) ?? []) if (j !== i && Math.hypot(c.d[j].x - d.x, c.d[j].z - d.z) <= R) out.push(j)
    }
    return out
  })
}

function planifier(c: Cascade): Plan {
  const n = c.d.length
  const nb = voisinage(c)
  const t = new Float64Array(n).fill(Infinity)
  const sens = new Int8Array(n).fill(1)
  const file = new Set<number>()
  // Le domino i tombe : chaque domino devant lui, à portée, est heurté quand son haut le touche
  const heurte = (i: number) => {
    const d = c.d[i], dx = Math.cos(d.a) * sens[i], dz = Math.sin(d.a) * sens[i]
    for (const j of nb[i]) {
      const rx = c.d[j].x - d.x, rz = c.d[j].z - d.z
      const s = rx * dx + rz * dz, lat = Math.abs(rx * dz - rz * dx)
      if (s <= 0.05 || s > CHUTE.PORTEE || lat >= CHUTE.COTE) continue
      const tj = t[i] + tempsPour(borne(0, s))
      if (tj < t[j] - 1e-9) {
        t[j] = tj
        sens[j] = Math.cos(c.d[j].a) * dx + Math.sin(c.d[j].a) * dz < 0 ? -1 : 1
        file.add(j)
      }
    }
  }
  const tetes: number[] = []
  for (let u = 0; u < n; u++) {
    if (t[u] !== Infinity) continue
    tetes.push(u)
    t[u] = 0; sens[u] = 1
    file.add(u)
    while (file.size) {
      let i = -1
      for (const q of file) if (i < 0 || t[q] < t[i]) i = q
      file.delete(i)
      heurte(i)
    }
  }

  // Ce sur quoi chacun s'appuie, dans son sens : les trois dominos les plus proches devant lui, la bête
  const appuis: { j: number; s: number }[][] = []
  const bete: (number | null)[] = []
  const evts: { t: number; e: Evt }[] = []
  const toucheeA = c.a.map(() => Infinity)
  for (let i = 0; i < n; i++) {
    const d = c.d[i], dx = Math.cos(d.a) * sens[i], dz = Math.sin(d.a) * sens[i]
    const ap: { j: number; s: number }[] = []
    for (const j of nb[i]) {
      const rx = c.d[j].x - d.x, rz = c.d[j].z - d.z
      const s = rx * dx + rz * dz, lat = Math.abs(rx * dz - rz * dx)
      if (s > 0.05 && s <= CHUTE.PORTEE && lat < CHUTE.COTE) ap.push({ j, s })
    }
    ap.sort((p, q) => p.s - q.s)
    appuis.push(ap.slice(0, 3))
    // La bête la plus proche devant lui, si son haut l'atteint avant tout domino
    let bk: number | null = null, bth = Infinity
    c.a.forEach((b, k) => {
      const rx = b.x - d.x, rz = b.z - d.z
      const s = rx * dx + rz * dz, lat = Math.abs(rx * dz - rz * dx)
      if (s <= 0 || lat >= CHUTE.BETE_R + DOM.W / 2) return
      const th = contreBete(s - CHUTE.BETE_R - DOM.T / 2)
      if (th !== null && th < bth) { bth = th; bk = k }
    })
    const premierDomino = ap.length ? borne(0, ap[0].s) : Infinity
    if (bk !== null && bth <= premierDomino && t[i] !== Infinity) {
      bete.push(bth)
      toucheeA[bk] = Math.min(toucheeA[bk], t[i] + tempsPour(bth))
    } else bete.push(null)
  }

  const debut = Array.from(t, v => v === Infinity ? null : v)
  const ordre = c.d.map((_, i) => i).filter(i => debut[i] !== null).sort((p, q) => (debut[p]! - debut[q]!) || p - q)
  ordre.forEach((i, k) => evts.push({ t: debut[i]!, e: { t: 'tac', i, k } }))
  toucheeA.forEach((tt, k) => { if (tt < Infinity) evts.push({ t: tt, e: { t: 'bete', k } }) })
  evts.sort((p, q) => p.t - q.t)
  ordre.reverse()
  const dernier = ordre.length ? debut[ordre[0]]! : 0
  return { tetes, debut, sens, appuis, bete, ordre, evts, fin: n ? dernier + tempsPour(DEMI_PI) + CHUTE.CALME_S : 0 }
}

/** Les têtes de ligne : les dominos que Pousser pousse (le fanion). */
export const tetes = (c: Cascade): number[] => planifier(c).tetes

export interface Chute {
  readonly tetes: number[]
  /** L'heure où chaque domino est heurté (s) ; null : jamais. */
  readonly debut: (number | null)[]
  /** Le temps depuis la poussée (s). */
  readonly temps: number
  /** Le temps avance de dt (s) : ce qui vient d'arriver, dans l'ordre. */
  avance(dt: number): Evt[]
  /** L'angle du domino i depuis la verticale (rad). */
  angle(i: number): number
  /** Où est le domino i (son centre, repère de la table) et comment il est tourné. */
  pose(i: number, p: V3, q: Q4): void
  /** Penché de plus de 45°. */
  tombe(i: number): boolean
  /** Tout est couché depuis CALME_S (ou FIN_S passé). Pousser pousse chaque domino que la vague
      n'atteint pas : tout finit toujours couché, ou appuyé sur une bête. */
  fini(): boolean
}

/** La cascade poussée : chaque tête part à l'instant 0. */
export function chute(c: Cascade): Chute {
  const P = planifier(c)
  const ang = new Float64Array(c.d.length)
  let temps = 0, prochain = 0
  return {
    tetes: P.tetes,
    debut: P.debut,
    get temps() { return temps },
    avance(dt: number) {
      temps += Math.max(0, dt)
      for (const i of P.ordre) {
        const ti = P.debut[i]!
        if (temps <= ti) continue
        let th = libre(temps - ti)
        for (const a of P.appuis[i]) { const b = borne(ang[a.j], a.s); if (b < th) th = b }
        const bt = P.bete[i]
        if (bt !== null && bt < th) th = bt
        if (th > ang[i]) ang[i] = th
      }
      const out: Evt[] = []
      while (prochain < P.evts.length && P.evts[prochain].t <= temps + 1e-9) out.push(P.evts[prochain++].e)
      return out
    },
    angle: (i: number) => ang[i] ?? 0,
    pose(i: number, p: V3, q: Q4) {
      const d = c.d[i], th = ang[i] ?? 0, sens = P.sens[i] < 0 ? -1 : 1
      const av = sens * (DOM.T / 2 * (1 - Math.cos(th)) + DOM.H / 2 * Math.sin(th))
      p.x = d.x + Math.cos(d.a) * av
      p.y = DOM.T / 2 * Math.sin(th) + DOM.H / 2 * Math.cos(th)
      p.z = d.z + Math.sin(d.a) * av
      // Tourné de −a autour de la verticale (le lacet de sa place debout : Relever ne le fait pas
      // tournoyer), puis penché de θ vers l'avant ou l'arrière (autour de son z) — le domino est
      // symétrique, tombé à l'envers il est le même
      const s1 = Math.sin(-d.a / 2), c1 = Math.cos(-d.a / 2), s2 = Math.sin(-sens * th / 2), c2 = Math.cos(-sens * th / 2)
      q.x = s1 * s2; q.y = s1 * c2; q.z = c1 * s2; q.w = c1 * c2
    },
    tombe: (i: number) => (ang[i] ?? 0) > Math.PI / 4,
    fini: () => temps >= P.fin || temps > CHUTE.FIN_S
  }
}
