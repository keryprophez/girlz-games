import { describe, expect, it } from 'vitest'
import { emptyMemory, memoryKey, packMemory, record, mulKey, addKey, divFact } from './facts'
import { apprendreSummary, clearUsage, potagerReport, readUsage, recordPlay, storageUsageKB, USAGE_KEY } from './parent'

function memStore() {
  const m = new Map<string, string>()
  return {
    m,
    s: {
      get length() { return m.size },
      key: (i: number) => [...m.keys()][i] ?? null,
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => { m.set(k, v) },
      removeItem: (k: string) => { m.delete(k) }
    }
  }
}

describe('Coin parent : usage local', () => {
  it('compte les parties, ignore le corrompu et se remet à zéro', () => {
    const { m, s } = memStore()
    expect(readUsage(s)).toEqual({})
    recordPlay('potager', 1000, s)
    recordPlay('potager', 2000, s)
    recordPlay('courrier', 3000, s)
    expect(readUsage(s)).toEqual({ potager: { n: 2, at: 2000 }, courrier: { n: 1, at: 3000 } })
    expect(storageUsageKB(s)).toBeGreaterThanOrEqual(0)
    clearUsage(s)
    expect(readUsage(s)).toEqual({})
    m.set(USAGE_KEY, '{invalide')
    expect(readUsage(s)).toEqual({})
  })
})

describe('Coin parent : synthèse du Potager et d’Apprendre', () => {
  it('classe les calculs (par cœur, su, à revoir) et trie les plus durs d’abord', () => {
    const mem = emptyMemory()
    mem.games = 4
    // 7 × 8 raté deux fois → à revoir
    const f1 = { key: mulKey(7, 8), a: 7, b: 8, op: 'mul' as const }
    record(mem, { fact: f1, kind: 'learn' }, { ok: false, fast: false })
    record(mem, { fact: f1, kind: 'learn' }, { ok: false, fast: false })
    // 2 × 3 su du premier coup et vite → su (lv 3), puis confirmé vite → par cœur (lv 4)
    const f2 = { key: mulKey(2, 3), a: 2, b: 3, op: 'mul' as const }
    record(mem, { fact: f2, kind: 'probe' }, { ok: true, fast: true })
    expect(potagerReport(mem, 'mul').cells[1][2].state).toBe('known')
    record(mem, { fact: f2, kind: 'review' }, { ok: true, fast: true })
    // 4 + 5 vu
    const f3 = { key: addKey(4, 5), a: 4, b: 5, op: 'add' as const }
    record(mem, { fact: f3, kind: 'probe' }, { ok: true, fast: true })
    // 14 ÷ 2
    const f4 = divFact(2, 7)
    record(mem, { fact: f4, kind: 'learn' }, { ok: false, fast: false })

    const mul = potagerReport(mem, 'mul')
    expect(mul.games).toBe(4)
    expect(mul.seen).toBe(2)
    expect(mul.known).toBe(1)
    expect(mul.hard.map(h => h.key)).toEqual(['7x8'])
    expect(mul.cells[1][2].state).toBe('heart') // 2 × 3
    expect(mul.cells[6][7].state).toBe('hard') // 7 × 8

    const div = potagerReport(mem, 'div')
    expect(div.cells[0][0].label).toBe('') // pas de ÷ 1
    expect(div.hard.map(h => h.key)).toEqual(['14:2'])
  })

  it('résume les autres mémoires Apprendre sans rien modifier', () => {
    const { m, s } = memStore()
    const clockMem = emptyMemory()
    clockMem.games = 2
    clockMem.facts['3:00'] = { lv: 3, last: 1, gap: 2, seen: 2 }
    clockMem.facts['3:30'] = { lv: 1, last: 2, gap: 0, seen: 3 }
    m.set(memoryKey('clock'), packMemory(clockMem))

    const sum = apprendreSummary(s)
    const cl = sum.find(x => x.id === 'clock')!
    expect(cl).toEqual({ id: 'clock', name: 'Quelle heure ?', games: 2, seen: 2, known: 1, hard: 1 })
    expect(sum.find(x => x.id === 'echecs')?.seen).toBe(0)
  })
})
