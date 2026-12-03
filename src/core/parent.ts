/* @version 2026-12-03 17:48 */
/* COIN PARENT — lecture seule des mémoires d'Apprendre (`core/facts.ts`) et
   compteur local des parties lancées (`ferme:usage`). 100 % local sur la
   tablette (règle 3 : rien ne part sur le réseau), caché derrière la question
   de grand (`MathGate`), jamais montré aux filles (règle 1). */

import {
  addKey, divFact, loadMemory, memoryKey, mulKey, recOf, subFact, unpackMemory,
  type FactRec, type Memory, type Op
} from './facts'
import type { Who } from './mine'

export const USAGE_KEY = 'ferme:usage'

export interface UsageEntry {
  /** Nombre de parties ouvertes sur cet appareil. */
  n: number
  /** Horodatage (ms) de la dernière ouverture. */
  at: number
}
export type UsageMap = Record<string, UsageEntry>

export interface StorageLike {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
  removeItem(k: string): void
}

const defaultStorage = (): StorageLike | null => {
  try { return localStorage } catch { return null }
}

/** Relit le compteur local d'usage ; renvoie `{}` si absent ou abîmé. */
export function readUsage(storage: StorageLike | null = defaultStorage()): UsageMap {
  if (!storage) return {}
  try {
    const raw = JSON.parse(storage.getItem(USAGE_KEY) || 'null') as unknown
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    const out: UsageMap = {}
    for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue
      const o = v as { n?: unknown; at?: unknown }
      if (typeof o.n === 'number' && Number.isFinite(o.n) && o.n > 0) {
        out[id] = { n: Math.floor(o.n), at: typeof o.at === 'number' && Number.isFinite(o.at) ? o.at : 0 }
      }
    }
    return out
  } catch {
    return {}
  }
}

/** Enregistre une partie lancée (silencieux si stockage plein ou bloqué). */
export function recordPlay(gameId: string, now = Date.now(), storage: StorageLike | null = defaultStorage()) {
  if (!storage || !gameId) return
  const map = readUsage(storage)
  const prev = map[gameId]
  map[gameId] = { n: (prev?.n ?? 0) + 1, at: now }
  try { storage.setItem(USAGE_KEY, JSON.stringify(map)) } catch { /* stockage plein */ }
}

export function clearUsage(storage: StorageLike | null = defaultStorage()) {
  if (!storage) return
  try { storage.removeItem(USAGE_KEY) } catch { /* rien */ }
}

/* ---------- Synthèse du Potager ---------- */

export type CellState = 'unseen' | 'hard' | 'work' | 'known' | 'heart'

export interface GridCell {
  row: number
  col: number
  key: string
  label: string
  state: CellState
  rec: FactRec
}

export interface PotagerReport {
  games: number
  cells: GridCell[][]
  seen: number
  known: number
  hard: { key: string; label: string; seen: number }[]
}

const stateOf = (rec: FactRec): CellState => {
  if (rec.seen === 0) return 'unseen'
  if (rec.lv <= 1) return 'hard'
  if (rec.lv === 2) return 'work'
  if (rec.lv === 3) return 'known'
  return 'heart'
}

/** Charge la mémoire du Potager pour Jade ou Joyce (sans jamais écrire). */
export function readPotagerMemory(who: Who): Memory {
  return loadMemory(`potager:${who}`, 'potager')
}

/** Construit la grille 10×10 d'une opération (+, −, ×, ÷) et liste les calculs qui coincent. */
export function potagerReport(mem: Memory, op: Op): PotagerReport {
  const cells: GridCell[][] = []
  const seenKeys = new Set<string>()
  const knownKeys = new Set<string>()
  const hardMap = new Map<string, { key: string; label: string; seen: number }>()

  for (let r = 1; r <= 10; r++) {
    const line: GridCell[] = []
    for (let c = 1; c <= 10; c++) {
      let key: string
      let label: string
      if (op === 'mul') {
        key = mulKey(r, c)
        label = `${r} × ${c}`
      } else if (op === 'add') {
        key = addKey(r, c)
        label = `${r} + ${c}`
      } else if (op === 'sub') {
        key = subFact(r, c).key
        label = `${r + c} − ${r}`
      } else {
        // Pas de ÷ 1 dans le Potager (r = 1 reste vide / non posé)
        key = r > 1 ? divFact(r, c).key : ''
        label = r > 1 ? `${r * c} ÷ ${r}` : ''
      }
      const rec = key ? recOf(mem, key) : { lv: 0 as const, last: -1, gap: 0, seen: 0 }
      const state = key ? stateOf(rec) : 'unseen'
      line.push({ row: r, col: c, key, label, state, rec })
      if (key && rec.seen > 0) {
        seenKeys.add(key)
        if (rec.lv >= 3) knownKeys.add(key)
        else if (rec.lv <= 1 && !hardMap.has(key)) hardMap.set(key, { key, label, seen: rec.seen })
      }
    }
    cells.push(line)
  }

  const hard = [...hardMap.values()].sort((a, b) => b.seen - a.seen).slice(0, 10)
  return { games: mem.games, cells, seen: seenKeys.size, known: knownKeys.size, hard }
}

/* ---------- Synthèse des autres jeux Apprendre ---------- */

export interface ApprendreItem {
  id: string
  name: string
  games: number
  seen: number
  known: number
  hard: number
}

const APPRENDRE_MEMS: readonly [string, string][] = [
  ['clock', 'Quelle heure ?'],
  ['gouter', 'Le Goûter'],
  ['letters', 'Chasse aux lettres'],
  ['market', 'Le Marché'],
  ['geo', 'Le Tour du Monde'],
  ['echecs', 'Les Échecs']
]

export function apprendreSummary(storage: Pick<Storage, 'getItem'> | null = defaultStorage()): ApprendreItem[] {
  return APPRENDRE_MEMS.map(([id, name]) => {
    const raw = storage ? (() => { try { return storage.getItem(memoryKey(id)) } catch { return null } })() : null
    const mem = unpackMemory(raw)
    const vals = Object.values(mem.facts).filter(f => f.seen > 0)
    return {
      id,
      name,
      games: mem.games,
      seen: vals.length,
      known: vals.filter(f => f.lv >= 3).length,
      hard: vals.filter(f => f.lv <= 1).length
    }
  })
}

/** Taille approximative du `localStorage` en Ko (UTF-16 : 2 octets par caractère). */
export function storageUsageKB(storage: Pick<Storage, 'length' | 'key' | 'getItem'> | null = (() => { try { return localStorage } catch { return null } })()): number {
  if (!storage) return 0
  let chars = 0
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (!k) continue
      chars += k.length + (storage.getItem(k)?.length ?? 0)
    }
  } catch { /* stockage refusé */ }
  return Math.round((chars * 2) / 1024)
}
