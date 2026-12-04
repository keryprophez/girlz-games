/* @version 2026-12-04 21:53 */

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

  /** `neuf` : une ligne neuve même près d'un bout ; `tete` : la ligne part de ce domino (les branches du cœur). */
  constructor(private readonly c: Cascade, x: number, z: number, private readonly p: Pinceau, o: { neuf?: boolean; tete?: number } = {}) {
    const b = o.tete !== undefined && c.d[o.tete] ? { i: o.tete, a: c.d[o.tete].a, avant: null } : o.neuf ? null : bout(c, x, z)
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

/* ---------- Les motifs ---------- */

export type Motif = 'spirale' | 'coeur' | 'vague'
export const MOTIFS: readonly Motif[] = ['spirale', 'coeur', 'vague']

type Pt = { x: number; z: number }
/** Un arc de cercle de centre (cx, cz), du rayon r, de l'angle a0 à a1, un point tous les 5 cm. */
function arc(cx: number, cz: number, r: number, a0: number, a1: number): Pt[] {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / 0.05))
  return Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a) } })
}
/** Un segment, un point tous les 5 cm. */
function segment(a: Pt, b: Pt): Pt[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.05))
  return Array.from({ length: n + 1 }, (_, k) => ({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n }))
}
/** Centré sur son milieu (la boîte qui l'entoure). */
function centre(ls: Pt[][]): Pt[][] {
  const all = ls.flat()
  const mx = (Math.min(...all.map(p => p.x)) + Math.max(...all.map(p => p.x))) / 2
  const mz = (Math.min(...all.map(p => p.z)) + Math.max(...all.map(p => p.z))) / 2
  return ls.map(l => l.map(p => ({ x: p.x - mx, z: p.z - mz })))
}

/** Le chemin d'un motif, centré en (0, 0), le haut de l'écran vers -z : une ou plusieurs lignes
    (le cœur : la tige, puis deux branches qui partent de son dernier domino). */
export function tracerMotif(m: Motif): Pt[][] {
  if (m === 'spirale') {
    // Du rayon 3,2 vers le rayon 1 ; les bras à 0,9 m (plus qu'un domino couché)
    const pts: Pt[] = []
    for (let th = 0; ; th += 0.01) {
      const r = 3.2 - 0.9 * th / (2 * Math.PI)
      if (r < 1) break
      pts.push({ x: r * Math.cos(th), z: r * Math.sin(th) })
    }
    return [pts]
  }
  if (m === 'vague') {
    // Amplitude 0,5 m, longueur d'onde 4 m, sur 10 m : le rayon le plus serré, 0,81 m (0,61 réduit à 0,75)
    return [Array.from({ length: 201 }, (_, k) => { const x = -5 + k * 0.05; return { x, z: 0.5 * Math.sin(2 * Math.PI * x / 4) } })]
  }
  /* Le cœur : un carré tourné de 45° (la pointe en bas, l'encoche en haut) et
     un demi-cercle sur chacun de ses côtés hauts. La tige monte du dedans jusqu'à
     l'encoche ; chaque branche fait son lobe puis descend à la pointe. En
     coordonnées de l'écran : x à droite, y vers le haut (z = -y). */
  const a = 2.2, s2 = Math.SQRT2
  const N = { x: 0, y: a * s2 }, R = { x: a / s2, y: a / s2 }, T = { x: 0, y: 0 }
  const M = { x: a / (2 * s2), y: 3 * a / (2 * s2) }
  const yz = (l: { x: number; y: number }[]) => l.map(p => ({ x: p.x, z: -p.y }))
  const tige = yz(segment({ x: 0, z: N.y - 1.4 }, { x: 0, z: N.y }).map(p => ({ x: p.x, y: p.z })))
  // Le lobe droit : de l'encoche N à R par l'extérieur (le centre M, le rayon a/2), puis la pointe
  const a0 = Math.atan2(N.y - M.y, N.x - M.x)
  const lobe = arc(M.x, M.y, a / 2, a0, a0 - Math.PI).map(p => ({ x: p.x, y: p.z }))
  const droite = yz([...lobe, ...segment({ x: R.x, z: R.y }, { x: T.x, z: T.y }).slice(1).map(p => ({ x: p.x, y: p.z }))])
  const gauche = droite.map(p => ({ x: -p.x, z: p.z }))
  return centre([tige, droite, gauche])
}

/** Pose un motif centré en (x, z), tourné de `yaw` ; réduit (0,75 au plus) puis rentré pour tenir sur la table. */
export function poserMotif(c: Cascade, m: Motif, x: number, z: number, yaw: number, p: Pinceau): number {
  const ls = tracerMotif(m)
  const r = Math.max(...ls.flat().map(q => Math.hypot(q.x, q.z)))
  const place = BORD - 0.2
  const d = Math.hypot(x, z)
  const k = Math.max(0.75, Math.min(1, (place - d) / r))
  if (d + r * k > place && d > 0) { const nd = Math.max(0, place - r * k); x = x / d * nd; z = z / d * nd }
  const co = Math.cos(yaw), si = Math.sin(yaw)
  const monde = (q: Pt) => ({ x: x + (q.x * co - q.z * si) * k, z: z + (q.x * si + q.z * co) * k })
  const avant = c.d.length
  let tete = -1
  ls.forEach((l, j) => {
    const w = l.map(monde)
    const t = j > 0 && tete >= 0 ? new Traceur(c, w[0].x, w[0].z, p, { tete }) : new Traceur(c, w[0].x, w[0].z, p, { neuf: true })
    for (const q of w.slice(1)) t.move(q.x, q.z)
    t.fin(false, 0)
    // Le dernier de la tige : les branches partent de lui
    if (j === 0 && c.d.length > avant) tete = c.d.length - 1
  })
  return c.d.length - avant
}

/* ---------- La gomme, les bêtes, les clochettes ---------- */

/** Retire les dominos à moins de `r` du doigt et les bêtes à moins de `r` + 0,25 : combien. */
export function gommer(c: Cascade, x: number, z: number, r = 0.45): number {
  const n = c.d.length + c.a.length
  c.d = c.d.filter(d => Math.hypot(d.x - x, d.z - z) >= r)
  c.a = c.a.filter(b => Math.hypot(b.x - x, b.z - z) >= r + 0.25)
  return n - c.d.length - c.a.length
}

/** Pose une bête : sur la table, à l'écart des dominos et des autres bêtes, six au plus. */
export function poserBete(c: Cascade, k: Animal, x: number, z: number, r: number): boolean {
  if (c.a.length >= MAX_ANIMAUX || Math.hypot(x, z) > BORD) return false
  if (c.d.some(d => Math.hypot(d.x - x, d.z - z) < PRES_BETE)) return false
  if (c.a.some(b => Math.hypot(b.x - x, b.z - z) < 1)) return false
  c.a.push({ k, x, z, r })
  return true
}

/** Le domino sous le doigt devient une clochette d'or, ou le redevient pas : false si aucun. */
export function clochette(c: Cascade, x: number, z: number): boolean {
  let best = -1, bd = 0.35
  c.d.forEach((d, i) => { const e = Math.hypot(d.x - x, d.z - z); if (e < bd) { bd = e; best = i } })
  if (best < 0) return false
  c.d[best].g = !c.d[best].g
  return true
}

/* ---------- Annuler ---------- */

const copie = (c: Cascade): Cascade => ({ d: c.d.map(d => ({ ...d })), a: c.a.map(b => ({ ...b })) })

/** Les 30 derniers états d'avant un geste. */
export class Historique {
  private pile: Cascade[] = []
  /** À appeler AVANT chaque geste qui change la cascade. */
  avant(c: Cascade) {
    this.pile.push(copie(c))
    if (this.pile.length > 30) this.pile.shift()
  }
  /** Remet l'état d'avant le dernier geste, en place ; false : rien à défaire. */
  annuler(c: Cascade): boolean {
    const p = this.pile.pop()
    if (!p) return false
    c.d = p.d; c.a = p.a
    return true
  }
  vider() { this.pile = [] }
}

/** Le premier domino (celui que Pousser fait tomber) : le plus ancien qui reste ; -1 : aucun. */
export const premier = (c: Cascade): number => c.d.length ? 0 : -1

/* ---------- La sauvegarde (`ferme:dominos:<qui>`) ---------- */

const arrondi = (v: number, n: number) => Math.round(v * 10 ** n) / 10 ** n
export function ecrire(c: Cascade): { v: 1; d: number[][]; a: (string | number)[][] } {
  return {
    v: 1,
    d: c.d.map(d => [arrondi(d.x, 2), arrondi(d.z, 2), arrondi(d.a, 3), d.c, d.g ? 1 : 0]),
    a: c.a.map(b => [b.k, arrondi(b.x, 2), arrondi(b.z, 2), arrondi(b.r, 3)])
  }
}

const fini = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** Relit une sauvegarde : une forme inconnue ou abîmée se relit vide, un domino abîmé est écarté. */
export function lire(o: unknown): Cascade {
  const c = vide()
  if (!o || typeof o !== 'object' || (o as { v?: unknown }).v !== 1) return c
  const { d, a } = o as { d?: unknown; a?: unknown }
  if (Array.isArray(d)) for (const q of d) {
    if (c.d.length >= MAX_DOMINOS) break
    if (!Array.isArray(q)) continue
    const [x, z, an, co, g] = q as unknown[]
    if (!fini(x) || !fini(z) || !fini(an) || !Number.isInteger(co) || (co as number) < 0 || (co as number) >= COULEURS.length) continue
    if (Math.hypot(x, z) > BORD + 0.05) continue
    c.d.push({ x, z, a: an, c: co as number, g: g === 1 || g === true })
  }
  if (Array.isArray(a)) for (const q of a) {
    if (c.a.length >= MAX_ANIMAUX) break
    if (!Array.isArray(q)) continue
    const [k, x, z, r] = q as unknown[]
    if (!(ANIMAUX as readonly unknown[]).includes(k) || !fini(x) || !fini(z) || !fini(r)) continue
    c.a.push({ k: k as Animal, x, z, r })
  }
  return c
}

export const estVide = (c: Cascade) => !c.d.length && !c.a.length

/* ---------- Relever, les clochettes ---------- */

/** Le film à l'envers dure 2,5 s ; chaque domino se relève en 0,35 s. */
export const RELEVER_S = 2.5, RELEVER_UN_S = 0.35

/** Quand chaque domino commence à se relever (s) : le dernier tombé d'abord ; resté debout : 0. */
export function delaisRelever(chute: (number | null)[]): number[] {
  const out = chute.map(() => 0)
  const tombes = chute.map((t, i) => ({ t, i })).filter((q): q is { t: number; i: number } => q.t !== null).sort((p, q) => q.t - p.t)
  const n = tombes.length
  tombes.forEach((q, k) => { out[q.i] = k * (RELEVER_S - RELEVER_UN_S) / Math.max(1, n - 1) })
  return out
}

/** La gamme pentatonique des clochettes (MIDI), montée puis descente. */
const GAMME = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]
export function noteClochette(k: number): number {
  const per = 2 * (GAMME.length - 1), j = ((k % per) + per) % per
  return GAMME[j < GAMME.length ? j : per - j]
}
