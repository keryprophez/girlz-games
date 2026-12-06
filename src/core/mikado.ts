/* @version 2026-12-06 10:18 */
/* Le Mikado (5/12) — la logique du tas, sans physique ni 3D : testée sous
   Node (mikado.test.ts).

   Un faisceau de baguettes debout s'ouvre et tombe en tas sur la table ; il
   faut LIRE qui est posée sur qui, puis retirer une baguette sans faire
   bouger les autres. Une voisine qui frémit (de 0,06 au seuil du niveau) :
   le frisson ; au-delà, la manche s'arrête et un cœur part. Une baguette
   mesure 1 ; le déplacement d'une baguette est le plus grand de ceux de ses
   deux bouts. Choisi par le père sur maquettes (look A, déroulé de la spec
   `docs/superpowers/specs/2026-12-05-mikado-design.md`).

   Mesuré (spec § 5, mikadophys.test.ts) : sur 289 baguettes libres tirées
   (60 tas), 265 ne font rien bouger, aucune ne fait perdre, même à la
   flamme (la pire voisine a bougé de 0,135 : le frisson l'annonce) ; une
   coincée fait perdre environ une fois sur deux. */

export type Tier = 'easy' | 'med' | 'exp'
export type Sorte = 'rouge' | 'bleu' | 'vert' | 'jaune' | 'or'

/** Longueur et rayon d'une baguette. */
export const L = 1
export const R = 0.024
/** En dessous, une voisine n'a pas bougé ; au-dessus, elle frémit. */
export const FRISSON = 0.06
export const PAR_TAS = 3
export const TAS_PARTIE = 4
export const MAX_BAGUETTES = 30
/** Distance horizontale au-delà de laquelle la baguette est sortie du tas. */
export const SORTIE = 0.55
/** La levée : sa hauteur et sa durée (s). */
export const LEVEE = 0.25
export const LEVER_S = 0.3
/** Le geste scripté (test, mode auto) : jusqu'où il emmène la baguette. */
const TIRE = 1.3

export const NIVEAUX: Record<Tier, { premier: number; coeurs: number; seuil: number }> = {
  easy: { premier: 12, coeurs: 3, seuil: 0.30 },
  med: { premier: 16, coeurs: 3, seuil: 0.22 },
  exp: { premier: 20, coeurs: 2, seuil: 0.18 }
}

export interface V3 { x: number; y: number; z: number }
export type Seg = [V3, V3]

/** La taille du tas après `vides` tas vidés. */
export const tailleTas = (tier: Tier, vides: number): number =>
  Math.min(MAX_BAGUETTES, NIVEAUX[tier].premier + PAR_TAS * vides)

/** L'inclinaison des baguettes du faisceau (rad) : un tas plus serré à chaque tas vidé. */
export const inclinaison = (vides: number): [number, number] => [0.10, Math.max(0.16, 0.30 - 0.03 * vides)]

export const etoiles = (vides: number): 1 | 2 | 3 => vides >= TAS_PARTIE ? 3 : vides >= 2 ? 2 : 1

export const points = (s: Sorte): number => s === 'or' ? 3 : 1

const COULEURS: Sorte[] = ['rouge', 'bleu', 'vert', 'jaune']

/** La sorte de la baguette k : la 0 est la dorée (une par tas), les autres en cycle.
    Fixe : une baguette garde sa couleur d'un tas à l'autre ; c'est le faisceau qui mélange. */
export const sorteDe = (k: number): Sorte => k === 0 ? 'or' : COULEURS[(k - 1) % 4]

export interface Plan {
  /** Le pied de la baguette sur la table. */
  x: number
  z: number
  /** Le sens où elle penche (rad), et de combien. */
  dir: number
  tilt: number
  /** Sa rotation sur elle-même : les bagues ne s'alignent pas. */
  twist: number
}

/** Le faisceau : des pieds serrés en nid d'abeille, les plus proches du centre,
    mélangés (la dorée n'importe où) ; chaque baguette penche dans un sens au
    hasard (un vrai tas emmêlé), les sens répartis tout autour. */
export function faisceau(n: number, rnd: () => number, incl: [number, number]): Plan[] {
  const sp = 2 * R * 1.5, pts: [number, number][] = []
  for (let r = -8; r <= 8; r++) for (let c = -8; c <= 8; c++) pts.push([(c + (r % 2) * 0.5) * sp, r * sp * 0.866])
  pts.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))
  // Les sens de chute répartis autour du cercle, puis mélangés : chacune penche
  // n'importe où, mais le faisceau ne bascule pas d'un bloc (tirés au hasard
  // un par un, un tas sur trois tombait en éventail d'un seul côté)
  const dirs = pts.slice(0, n).map((_, k) => (k + rnd()) / n * Math.PI * 2)
  melanger(dirs, rnd)
  const plan = pts.slice(0, n).map(([x, z], k) => ({
    x, z, dir: dirs[k], tilt: incl[0] + rnd() * (incl[1] - incl[0]), twist: rnd() * Math.PI
  }))
  return melanger(plan, rnd)
}

function melanger<X>(a: X[], rnd: () => number): X[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z
const lerp = (a: V3, b: V3, t: number): V3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const dist = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/** Les points les plus proches de deux segments (Ericson, 5.1.9). */
export function closestST(p1: V3, q1: V3, p2: V3, q2: V3): { s: number; t: number; d: number; pa: V3; pb: V3 } {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2)
  const a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2)
  const den = a * e - b * b
  let s = den > 1e-12 ? clamp01((b * f - c * e) / den) : 0
  let t = e > 1e-12 ? (b * s + f) / e : 0
  if (t < 0) { t = 0; s = a > 1e-12 ? clamp01(-c / a) : 0 } else if (t > 1) { t = 1; s = a > 1e-12 ? clamp01((b - c) / a) : 0 }
  const pa = lerp(p1, q1, s), pb = lerp(p2, q2, t)
  return { s, t, d: dist(pa, pb), pa, pb }
}

/** `touche[i]` : les baguettes qui touchent i ; `dessus[i]` : celles posées SUR i.
    Une baguette `null` est rangée dans la boîte : elle ne compte plus. */
export function analyser(segs: (Seg | null)[]): { touche: number[][]; dessus: number[][] } {
  const touche: number[][] = segs.map(() => []), dessus: number[][] = segs.map(() => [])
  for (let i = 0; i < segs.length; i++) {
    const si = segs[i]
    if (!si) continue
    for (let j = i + 1; j < segs.length; j++) {
      const sj = segs[j]
      if (!sj) continue
      const c = closestST(si[0], si[1], sj[0], sj[1])
      if (c.d > 2 * R * 1.3) continue
      touche[i].push(j); touche[j].push(i)
      if (c.pa.y - c.pb.y > R * 0.6) dessus[j].push(i)
      else if (c.pb.y - c.pa.y > R * 0.6) dessus[i].push(j)
    }
  }
  return { touche, dessus }
}

/** Les baguettes de la table sur lesquelles rien n'est posé. */
export const libres = (a: ReturnType<typeof analyser>, segs: (Seg | null)[]): number[] =>
  segs.map((s, i) => s && a.dessus[i].length === 0 ? i : -1).filter(i => i >= 0)

const milieu = (s: Seg): V3 => lerp(s[0], s[1], 0.5)

/** La baguette à montrer (la main) ou à tirer (le mode auto) : la libre la plus
    au bord du tas ; sans libre (un cycle), celle qui en a le moins dessus. −1 : table vide. */
export function aPrendre(a: ReturnType<typeof analyser>, segs: (Seg | null)[]): number {
  const sur = segs.map((s, i) => s ? i : -1).filter(i => i >= 0)
  if (!sur.length) return -1
  const c = sur.reduce((m, i) => { const p = milieu(segs[i]!); return { x: m.x + p.x / sur.length, y: 0, z: m.z + p.z / sur.length } }, { x: 0, y: 0, z: 0 })
  const moins = Math.min(...sur.map(i => a.dessus[i].length))
  let best = -1, loin = -1
  for (const i of sur) {
    if (a.dessus[i].length !== moins) continue
    const p = milieu(segs[i]!), d = Math.hypot(p.x - c.x, p.z - c.z)
    if (d > loin) { loin = d; best = i }
  }
  return best
}

/** Le déplacement d'une baguette : le plus grand de ceux de ses deux bouts. */
export const deplacement = (avant: Seg, apres: Seg): number => Math.max(dist(avant[0], apres[0]), dist(avant[1], apres[1]))

/** La voisine qui a le plus bougé depuis le début de la prise. */
export function pireVoisine(avant: (Seg | null)[], apres: (Seg | null)[], voisines: number[]): { j: number; d: number } {
  let j = -1, d = 0
  for (const k of voisines) {
    const a = avant[k], s = apres[k]
    if (!a || !s) continue
    const dk = deplacement(a, s)
    if (dk > d) { d = dk; j = k }
  }
  return { j, d }
}

export function juger(d: number, seuil: number): 'propre' | 'frisson' | 'rate' {
  return d < FRISSON ? 'propre' : d > seuil ? 'rate' : 'frisson'
}

/** Sortie du tas : la baguette s'est éloignée de sa place (à l'horizontale). */
export const sortie = (depart: V3, ici: V3): boolean => Math.hypot(ici.x - depart.x, ici.z - depart.z) > SORTIE

/** Le geste scripté : levée de LEVEE en LEVER_S, puis vers l'extérieur (`dir`
    unitaire, à plat) à `vitesse`, jusqu'à 1,3 de sa place. */
export function trajet(depart: V3, dir: { x: number; z: number }, t: number, vitesse = TIRE / 0.8): V3 {
  const lift = Math.min(1, t / LEVER_S) * LEVEE
  const k = Math.min(TIRE, Math.max(0, t - LEVER_S) * vitesse)
  return { x: depart.x + dir.x * k, y: depart.y + lift, z: depart.z + dir.z * k }
}
