/* @version 2026-12-04 21:42 */

/* 🁢 LA CASCADE DE DOMINOS, DEBOUT — ce que le doigt pose sur la table ronde,
   sans three ni cannon (testé dans Node) : le tracé (un domino tous les
   0,45 m, tourné dans le sens du doigt), le toucher, les bouts de ligne
   qu'un tracé continue. La chute est dans core/dominosphys.ts, la scène
   dans core/dominos3d.ts, le jeu dans games/dominos.ts. */

/** Un domino (m) : la hauteur, la largeur, l'épaisseur. */
export const DOM = { H: 0.92, W: 0.44, T: 0.15 } as const
/** L'écart du tracé ; jamais plus près d'un autre ; jamais plus loin du centre ; la table. */
export const PAS = 0.45, ECART = 0.32, BORD = 5.7, TABLE_R = 6.2
export const MAX_DOMINOS = 200, MAX_ANIMAUX = 6
/** Un doigt posé à moins de ça du bout d'une ligne la continue. */
export const PRES_DU_BOUT = 0.7
/** Rien à moins de ça d'une bête (son corps, plus un demi-domino). */
const PRES_BETE = 0.6

export const COULEURS: readonly string[] = ['#FF6B81', '#FFA94D', '#FFD43B', '#5EC97B', '#4FB8E7', '#B197FC', '#F58FB8']
export const OR = '#F5BE32'
/** Les dix animaux de la ferme qui ont leur vraie voix (`CRY` de core/sfx.ts). */
export const ANIMAUX = ['cow', 'pig', 'hen', 'duck', 'sheep', 'dog', 'rooster', 'goat', 'horse', 'cat'] as const
export type Animal = typeof ANIMAUX[number]

/** `a` : la direction de la ligne (le domino tombe vers elle) ; `c` : sa couleur (0 à 6) ; `g` : une clochette. */
export interface Domino { x: number; z: number; a: number; c: number; g: boolean }
export interface Bete { k: Animal; x: number; z: number; r: number }
export interface Cascade { d: Domino[]; a: Bete[] }
/** L'arc-en-ciel, ou une des sept couleurs. */
export type Pinceau = 'arc' | number

export const vide = (): Cascade => ({ d: [], a: [] })

/** Une place libre : sur la table, à l'écart des dominos (sauf `sauf`) et des bêtes. */
export function libre(c: Cascade, x: number, z: number, sauf = -1): boolean {
  if (Math.hypot(x, z) > BORD) return false
  for (let i = 0; i < c.d.length; i++) if (i !== sauf && Math.hypot(c.d[i].x - x, c.d[i].z - z) < ECART) return false
  return c.a.every(b => Math.hypot(b.x - x, b.z - z) >= PRES_BETE)
}

/** Les voisins d'un domino dans sa ligne. */
const voisins = (c: Cascade, i: number) => {
  const out: number[] = []
  for (let j = 0; j < c.d.length; j++) if (j !== i && Math.hypot(c.d[j].x - c.d[i].x, c.d[j].z - c.d[i].z) < PAS * 1.4) out.push(j)
  return out
}

/** Le bout de ligne le plus proche de (x, z), et la direction qui sort de la ligne ; null : aucun assez près. */
export function bout(c: Cascade, x: number, z: number): { i: number; a: number; avant: number | null } | null {
  let best: { i: number; a: number; avant: number | null } | null = null, bd = PRES_DU_BOUT
  for (let i = 0; i < c.d.length; i++) {
    const d = c.d[i], e = Math.hypot(d.x - x, d.z - z)
    if (e >= bd) continue
    const v = voisins(c, i)
    if (v.length > 1) continue
    let a: number
    if (v.length === 1) a = Math.atan2(d.z - c.d[v[0]].z, d.x - c.d[v[0]].x)
    else a = (x - d.x) * Math.cos(d.a) + (z - d.z) * Math.sin(d.a) < 0 ? d.a + Math.PI : d.a
    best = { i, a: Math.atan2(Math.sin(a), Math.cos(a)), avant: v[0] ?? null }
    bd = e
  }
  return best
}

/** La couleur du prochain domino : l'arc-en-ciel enchaîne les sept. */
export const couleurSuivante = (c: Cascade, p: Pinceau): number => p === 'arc' ? c.d.length % COULEURS.length : p

/** Un tracé au doigt : il pose les dominos dans la cascade, en place. */
export class Traceur {
  private ax: number
  private az: number
  /** Le premier domino attend que la direction soit connue (un tracé neuf). */
  private attend: boolean
  /** Les deux derniers de la ligne (le dernier reçoit l'angle de la corde quand le suivant arrive). */
  private dernier: number | null = null
  private avant: number | null = null
  private poses = 0
  /** La direction qui sort de la ligne continuée. */
  private sortie = 0

  constructor(private readonly c: Cascade, x: number, z: number, private readonly p: Pinceau) {
    const b = bout(c, x, z)
    if (b) {
      this.ax = c.d[b.i].x; this.az = c.d[b.i].z
      this.dernier = b.i; this.avant = b.avant
      this.sortie = b.a
      this.attend = false
    } else {
      this.ax = x; this.az = z
      this.attend = true
    }
  }

  /** Un domino de plus, s'il a sa place ; l'ancre avance de toute façon. */
  private poser(x: number, z: number, a: number): boolean {
    const c = this.c
    if (c.d.length >= MAX_DOMINOS || !libre(c, x, z)) return false
    const n = c.d.push({ x, z, a, c: couleurSuivante(c, this.p), g: false }) - 1
    if (this.dernier !== null && this.avant !== null) {
      const p = c.d[this.avant]
      c.d[this.dernier].a = Math.atan2(z - p.z, x - p.x)
    }
    this.avant = this.dernier
    this.dernier = n
    this.poses++
    return true
  }

  /** Le doigt est en (x, z) : les dominos qu'il a semés. */
  move(x: number, z: number): number {
    const avant = this.poses
    if (this.attend) {
      if (Math.hypot(x - this.ax, z - this.az) < PAS / 2) return 0
      this.attend = false
      this.poser(this.ax, this.az, Math.atan2(z - this.az, x - this.ax))
    }
    for (let k = 0; k < MAX_DOMINOS * 2; k++) {
      const dx = x - this.ax, dz = z - this.az, e = Math.hypot(dx, dz)
      if (e < PAS) break
      const nx = this.ax + dx / e * PAS, nz = this.az + dz / e * PAS
      // Sauté (un obstacle, le bord), la ligne reprend après : on ne raccorde pas l'angle par-dessus le trou
      if (!this.poser(nx, nz, Math.atan2(dz, dx))) { this.dernier = null; this.avant = null }
      this.ax = nx; this.az = nz
    }
    return this.poses - avant
  }

  /** Le doigt se lève : un toucher (rien semé) pose un domino, au bout d'une ligne ou face à la caméra (`yaw`). */
  fin(tap: boolean, yaw: number): number {
    if (!tap || this.poses) return 0
    if (!this.attend) {
      // Au bout d'une ligne : le suivant, dans sa direction
      const a = this.sortie
      return this.poser(this.ax + Math.cos(a) * PAS, this.az + Math.sin(a) * PAS, a) ? 1 : 0
    }
    return this.poser(this.ax, this.az, yaw) ? 1 : 0
  }
}
