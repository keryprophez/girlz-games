/* @version 2026-12-07 17:45 */
import type { Tier } from './types'
import type { CritterKind } from './critters'

/* 🚂 LES AIGUILLAGES DE LA FERME (7/12, Jouer) — logique pure, testée.
   Un réseau ferroviaire en bois miniature (type Brio) : des trains colorés
   sortent du tunnel à gauche et rejoignent chacun leur gare-animal à droite.
   Chaque aiguillage a deux positions (0 = haut, 1 = bas) qu'on bascule d'un
   toucher. Un basculement juste avant l'aiguillage qui sauve le train donne
   un « presque ! » (near-miss). */

export type Pt2 = [number, number]

export interface StationDef {
  id: number
  animal: CritterKind
  color: string
  roof: string
  pos: Pt2
}

export interface SwitchDef {
  id: number
  pos: Pt2
  /** Les deux segments qui partent de cet aiguillage : [haut (0), bas (1)]. */
  out: [number, number]
}

export interface TrackSeg {
  id: number
  /** Points de contrôle Bézier quadratique [départ, contrôle, arrivée]. */
  pts: [Pt2, Pt2, Pt2]
  /** Longueur approximative en mètres. */
  len: number
  /** Prochain nœud au bout : un aiguillage ou une gare. */
  next: { kind: 'switch'; id: number } | { kind: 'station'; id: number }
}

export interface RailNet {
  tier: Tier
  entrySeg: number
  segs: TrackSeg[]
  switches: SwitchDef[]
  stations: StationDef[]
  totalTrains: number
  baseSpeed: number
  spawnEvery: number
  maxSimultaneous: number
}

export interface TrainState {
  id: number
  stationId: number
  segId: number
  /** Avancement le long du segment courant (0..seg.len). */
  dist: number
  speed: number
  /** Vrai si le joueur a basculé un aiguillage juste devant ce train (near-miss). */
  savedClose: boolean
  done: boolean
}

export type RailEvent =
  | { kind: 'arrive'; train: TrainState; station: StationDef; ok: boolean; nearMiss: boolean }
  | { kind: 'nearMiss'; train: TrainState; switchId: number }
  | { kind: 'spawn'; train: TrainState }

/** Évalue un point sur une courbe de Bézier quadratique (u ∈ [0, 1]). */
export function bezierAt(pts: [Pt2, Pt2, Pt2], u: number): Pt2 {
  const t = Math.max(0, Math.min(1, u)), m = 1 - t
  return [
    m * m * pts[0][0] + 2 * m * t * pts[1][0] + t * t * pts[2][0],
    m * m * pts[0][1] + 2 * m * t * pts[1][1] + t * t * pts[2][1]
  ]
}

/** Tangente normalisée sur une courbe de Bézier quadratique. */
export function bezierTan(pts: [Pt2, Pt2, Pt2], u: number): Pt2 {
  const t = Math.max(0, Math.min(1, u)), m = 1 - t
  const dx = 2 * m * (pts[1][0] - pts[0][0]) + 2 * t * (pts[2][0] - pts[1][0])
  const dz = 2 * m * (pts[1][1] - pts[0][1]) + 2 * t * (pts[2][1] - pts[1][1])
  const l = Math.hypot(dx, dz) || 1
  return [dx / l, dz / l]
}

function approxLen(pts: [Pt2, Pt2, Pt2]): number {
  let len = 0
  let prev = pts[0]
  for (let i = 1; i <= 24; i++) {
    const p = bezierAt(pts, i / 24)
    len += Math.hypot(p[0] - prev[0], p[1] - prev[1])
    prev = p
  }
  return len
}

function makeSeg(id: number, a: Pt2, c: Pt2, b: Pt2, next: TrackSeg['next']): TrackSeg {
  const pts: [Pt2, Pt2, Pt2] = [a, c, b]
  return { id, pts, len: approxLen(pts), next }
}

const STATIONS_3: StationDef[] = [
  { id: 0, animal: 'cow', color: '#D6453A', roof: '#B82E24', pos: [5.15, -2.5] },
  { id: 1, animal: 'pig', color: '#DF6494', roof: '#BD4272', pos: [5.15, 0.15] },
  { id: 2, animal: 'duck', color: '#E0A824', roof: '#BA8510', pos: [5.15, 2.7] }
]

const STATIONS_4: StationDef[] = [
  { id: 0, animal: 'cow', color: '#D6453A', roof: '#B82E24', pos: [5.25, -2.8] },
  { id: 1, animal: 'sheep', color: '#3988CC', roof: '#2269A8', pos: [5.25, -0.95] },
  { id: 2, animal: 'pig', color: '#DF6494', roof: '#BD4272', pos: [5.25, 0.95] },
  { id: 3, animal: 'duck', color: '#E0A824', roof: '#BA8510', pos: [5.25, 2.8] }
]

/** Construit le réseau adapté à la difficulté (longue ligne droite au départ pour voir le train). */
export function buildNetwork(tier: Tier): RailNet {
  if (tier === 'easy') {
    const pStart: Pt2 = [-5.85, 0.0]
    const pS0: Pt2 = [-0.55, 0.0]
    const pS1: Pt2 = [2.25, 1.35]
    const segs: TrackSeg[] = [
      makeSeg(0, pStart, [-3.2, 0.0], pS0, { kind: 'switch', id: 0 }),
      makeSeg(1, pS0, [1.8, -2.2], STATIONS_3[0].pos, { kind: 'station', id: 0 }),
      makeSeg(2, pS0, [0.85, 1.15], pS1, { kind: 'switch', id: 1 }),
      makeSeg(3, pS1, [3.6, 0.25], STATIONS_3[1].pos, { kind: 'station', id: 1 }),
      makeSeg(4, pS1, [3.6, 2.55], STATIONS_3[2].pos, { kind: 'station', id: 2 })
    ]
    return {
      tier, entrySeg: 0, segs,
      switches: [
        { id: 0, pos: pS0, out: [1, 2] },
        { id: 1, pos: pS1, out: [3, 4] }
      ],
      stations: STATIONS_3,
      totalTrains: 8, baseSpeed: 1.05, spawnEvery: 5.8, maxSimultaneous: 1
    }
  }
  // Éclair et Flamme : arbre équilibré à 4 gares et 3 aiguillages, longue approche avant le 1er aiguillage
  const pStart: Pt2 = [-5.9, 0.0]
  const pS0: Pt2 = [-0.95, 0.0]
  const pS1: Pt2 = [2.1, -1.8]
  const pS2: Pt2 = [2.1, 1.8]
  const segs: TrackSeg[] = [
    makeSeg(0, pStart, [-3.4, 0.0], pS0, { kind: 'switch', id: 0 }),
    makeSeg(1, pS0, [0.5, -1.65], pS1, { kind: 'switch', id: 1 }),
    makeSeg(2, pS0, [0.5, 1.65], pS2, { kind: 'switch', id: 2 }),
    makeSeg(3, pS1, [3.65, -2.85], STATIONS_4[0].pos, { kind: 'station', id: 0 }),
    makeSeg(4, pS1, [3.65, -0.95], STATIONS_4[1].pos, { kind: 'station', id: 1 }),
    makeSeg(5, pS2, [3.65, 0.95], STATIONS_4[2].pos, { kind: 'station', id: 2 }),
    makeSeg(6, pS2, [3.65, 2.85], STATIONS_4[3].pos, { kind: 'station', id: 3 })
  ]
  const exp = tier === 'exp'
  return {
    tier, entrySeg: 0, segs,
    switches: [
      { id: 0, pos: pS0, out: [1, 2] },
      { id: 1, pos: pS1, out: [3, 4] },
      { id: 2, pos: pS2, out: [5, 6] }
    ],
    stations: STATIONS_4,
    totalTrains: exp ? 14 : 11,
    baseSpeed: exp ? 1.48 : 1.22,
    spawnEvery: exp ? 4.3 : 5.4,
    maxSimultaneous: exp ? 3 : 2
  }
}

/** Retourne l'id de la gare atteinte depuis un segment donné selon les positions d'aiguillage actuelles. */
export function routeFrom(net: RailNet, segId: number, dirs: readonly number[]): number {
  let cur = net.segs[segId]
  for (let guard = 0; guard < 8; guard++) {
    if (cur.next.kind === 'station') return cur.next.id
    const sw = net.switches[cur.next.id]
    const nextSegId = sw.out[dirs[sw.id] ? 1 : 0]
    cur = net.segs[nextSegId]
  }
  return 0
}

/** Calcule les positions d'aiguillage nécessaires pour mener un train de `segId` vers `stationId`. */
export function neededDirs(net: RailNet, segId: number, stationId: number): Map<number, 0 | 1> {
  const out = new Map<number, 0 | 1>()
  const dfs = (sId: number): boolean => {
    const seg = net.segs[sId]
    if (seg.next.kind === 'station') return seg.next.id === stationId
    const sw = net.switches[seg.next.id]
    if (dfs(sw.out[0])) { out.set(sw.id, 0); return true }
    if (dfs(sw.out[1])) { out.set(sw.id, 1); return true }
    return false
  }
  dfs(segId)
  return out
}

/** Trouve le premier aiguillage à basculer pour corriger la route du train le plus proche (main fantôme / bot). */
export function nextSwitchToFlip(net: RailNet, train: TrainState, dirs: readonly number[]): number | null {
  const seg = net.segs[train.segId]
  if (seg.next.kind !== 'switch') return null
  const want = neededDirs(net, train.segId, train.stationId)
  // Parcours dans l'ordre du chemin du train
  let cur: TrackSeg = seg
  for (let g = 0; g < 6; g++) {
    if (cur.next.kind !== 'switch') return null
    const swId = cur.next.id
    const w = want.get(swId)
    if (w !== undefined && (dirs[swId] ? 1 : 0) !== w) return swId
    const sw = net.switches[swId]
    cur = net.segs[sw.out[dirs[swId] ? 1 : 0]]
  }
  return null
}

/** Position monde et orientation (rad) d'un train sur son segment. */
export function trainPose(net: RailNet, t: TrainState): { x: number; z: number; yaw: number } {
  const seg = net.segs[t.segId]
  const u = Math.max(0, Math.min(1, t.dist / seg.len))
  const [x, z] = bezierAt(seg.pts, u)
  const [tx, tz] = bezierTan(seg.pts, u)
  return { x, z, yaw: Math.atan2(tx, tz) }
}

export interface RailSim {
  net: RailNet
  dirs: number[]
  trains: TrainState[]
  spawned: number
  arrived: number
  nextId: number
  spawnClock: number
  lastStation: number
  /** Multiplicateur de rampe (1.0 .. 1.45), monté sur les séries sans faute. */
  ramp: number
}

export function createRailSim(tier: Tier): RailSim {
  const net = buildNetwork(tier)
  return {
    net,
    dirs: net.switches.map(() => 0),
    trains: [],
    spawned: 0,
    arrived: 0,
    nextId: 1,
    spawnClock: 0.5,
    lastStation: -1,
    ramp: 1
  }
}

/** Bascule l'aiguillage `swId` et renvoie d'éventuels événements de near-miss (« presque ! »). */
export function flipSwitch(sim: RailSim, swId: number): RailEvent[] {
  if (swId < 0 || swId >= sim.dirs.length) return []
  const prevDirs = sim.dirs.slice()
  sim.dirs[swId] = sim.dirs[swId] ? 0 : 1
  const events: RailEvent[] = []
  for (const t of sim.trains) {
    if (t.done) continue
    const seg = sim.net.segs[t.segId]
    if (seg.next.kind === 'switch' && seg.next.id === swId) {
      const rem = seg.len - t.dist
      const wasOk = routeFrom(sim.net, t.segId, prevDirs) === t.stationId
      const nowOk = routeFrom(sim.net, t.segId, sim.dirs) === t.stationId
      if (!wasOk && nowOk && rem > 0.05 && rem < 1.25 && !t.savedClose) {
        t.savedClose = true
        events.push({ kind: 'nearMiss', train: t, switchId: swId })
      }
    }
  }
  return events
}

/** Avance la simulation de `dt` secondes et renvoie les événements survenus. */
export function stepRailSim(sim: RailSim, dt: number, rng: () => number = Math.random): RailEvent[] {
  const events: RailEvent[] = []
  const { net } = sim

  // Apparition des trains (avec écart minimal sur le segment d'entrée)
  const active = sim.trains.filter(t => !t.done)
  if (sim.spawned < net.totalTrains && active.length < net.maxSimultaneous) {
    sim.spawnClock -= dt
    const entryBusy = active.some(t => t.segId === net.entrySeg && t.dist < 1.9)
    if (sim.spawnClock <= 0 && !entryBusy) {
      // Évite deux fois de suite la même gare si possible
      const pool = net.stations.filter(s => s.id !== sim.lastStation)
      const st = pool[Math.floor(rng() * pool.length) % pool.length]
      sim.lastStation = st.id
      const train: TrainState = {
        id: sim.nextId++,
        stationId: st.id,
        segId: net.entrySeg,
        dist: 0,
        speed: net.baseSpeed * sim.ramp,
        savedClose: false,
        done: false
      }
      sim.trains.push(train)
      sim.spawned++
      sim.spawnClock = Math.max(2.2, net.spawnEvery / sim.ramp)
      events.push({ kind: 'spawn', train })
    }
  }

  // Avance chaque train
  for (const t of sim.trains) {
    if (t.done) continue
    t.dist += t.speed * dt
    let seg = net.segs[t.segId]
    while (t.dist >= seg.len) {
      const over = t.dist - seg.len
      if (seg.next.kind === 'switch') {
        const sw = net.switches[seg.next.id]
        t.segId = sw.out[sim.dirs[sw.id] ? 1 : 0]
        t.dist = over
        seg = net.segs[t.segId]
      } else {
        t.done = true
        t.dist = seg.len
        sim.arrived++
        const st = net.stations[seg.next.id]
        const ok = st.id === t.stationId
        events.push({ kind: 'arrive', train: t, station: st, ok, nearMiss: ok && t.savedClose })
        break
      }
    }
  }
  sim.trains = sim.trains.filter(t => !t.done)
  return events
}
