/* @version 2026-12-05 20:53 */
import { describe, expect, it } from 'vitest'
import * as C from 'cannon-es'
import { MAX_DOMINOS, MOTIFS, PAS, Traceur, poserMotif, premier, vide, type Cascade } from './dominos'
import { PHYS, chute, type Evt } from './dominosphys'

/* La Cascade de Dominos tombe pour de vrai : cannon-es tourne dans Node,
   sans navigateur. Chaque cascade est chronométrée (pas, ms) et bornée à
   FIN_S simulées. */
const LONG = { timeout: 20000 }

/** Une ligne tracée au doigt le long des points donnés (un point tous les 5 cm). */
function trace(c: Cascade, pts: { x: number; z: number }[], neuf = true) {
  const t = new Traceur(c, pts[0].x, pts[0].z, 0, { neuf })
  for (const p of pts.slice(1)) t.move(p.x, p.z)
  t.fin(false, 0)
  return c
}
const droite = (x0: number, z0: number, x1: number, z1: number) => {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.05)
  return Array.from({ length: n + 1 }, (_, k) => ({ x: x0 + (x1 - x0) * k / n, z: z0 + (z1 - z0) * k / n }))
}
/** n dominos en ligne le long de x, à partir de (x0, z0). */
const ligne = (n: number, x0 = -4, z0 = 0, c = vide()) => trace(c, droite(x0, z0, x0 + PAS * (n - 1) + 0.05, z0))

/** Pousse le premier et laisse tomber jusqu'au calme : les événements, le nombre de pas, les ms. */
function laisseTomber(c: Cascade, nom: string) {
  const ch = chute(C, c)
  ch.pousser(premier(c))
  const evts: Evt[] = []
  const t0 = performance.now()
  let pas = 0
  while (!ch.calme() && pas < PHYS.FIN_S / PHYS.PAS_S + 10) { evts.push(...ch.pas()); pas++ }
  const ms = performance.now() - t0
  console.log(`[dominos] ${nom} : ${c.d.length} dominos, ${pas} pas, ${ms.toFixed(0)} ms, ${ch.temps.toFixed(1)} s simulées`)
  return { ch, evts, pas, ms }
}

describe('la vraie physique, sans aide', () => {
  it('debout, tout dort : rien ne tombe sans poussée', () => {
    const c = ligne(20), ch = chute(C, c)
    expect(ch.actifs()).toBe(0)
    const evts: Evt[] = []
    for (let k = 0; k < 2 / PHYS.PAS_S; k++) evts.push(...ch.pas())
    expect(evts).toEqual([])
    expect(ch.actifs()).toBe(0)
    expect(c.d.every((_, i) => !ch.tombe(i))).toBe(true)
  })

  it('une ligne droite de 25 (d\'un bord à l\'autre) tombe jusqu\'au dernier, dans l\'ordre', LONG, () => {
    const c = ligne(25, -5.4)
    expect(c.d.length).toBe(25)
    const { ch } = laisseTomber(c, 'ligne de 25')
    expect(ch.toutTombe()).toBe(true)
    expect(ch.chute[24]).not.toBeNull()
    for (let i = 1; i < 25; i++) expect(ch.chute[i]!).toBeGreaterThan(ch.chute[i - 1]!)
  })

  it('un demi-tour de rayon 0,6 passe', LONG, () => {
    const arc = Array.from({ length: 41 }, (_, k) => { const a = -Math.PI / 2 + Math.PI * k / 40; return { x: 0.6 * Math.cos(a), z: 0.6 + 0.6 * Math.sin(a) } })
    const c = trace(vide(), [...droite(-3, 0, 0, 0), ...arc.slice(1), ...droite(0, 1.2, -3, 1.2).slice(1)])
    expect(c.d.length).toBeGreaterThan(14)
    const { ch } = laisseTomber(c, 'demi-tour 0,6')
    expect(ch.toutTombe()).toBe(true)
  })

  it('chacun des trois motifs tombe en entier', LONG, () => {
    for (const m of MOTIFS) {
      const c = vide()
      poserMotif(c, m, 0, 0, 0, 0)
      const { ch } = laisseTomber(c, 'motif ' + m)
      const debout = c.d.map((_, i) => i).filter(i => !ch.tombe(i))
      expect(debout, m).toEqual([])
    }
  })

  it('un trou de 1 m arrête la vague', LONG, () => {
    const c = ligne(10, -5)
    const x0 = c.d[9].x + PAS + 1
    ligne(10, x0, 0, c)
    expect(c.d.length).toBe(20)
    const { ch } = laisseTomber(c, 'trou de 1 m')
    for (let i = 0; i < 10; i++) expect(ch.tombe(i), 'avant le trou ' + i).toBe(true)
    for (let i = 10; i < 20; i++) expect(ch.tombe(i), 'après le trou ' + i).toBe(false)
  })

  it('une bête au bout est touchée une fois', LONG, () => {
    const c = ligne(10, -3)
    const fin = c.d[9]
    c.a.push({ k: 'cow', x: fin.x + PAS + 0.35, z: fin.z, r: 0 })
    const { evts } = laisseTomber(c, 'la vache au bout')
    expect(evts.filter(e => e.t === 'bete')).toEqual([{ t: 'bete', k: 0 }])
  })

  it('chaque chute est annoncée une fois, avec sa vitesse', LONG, () => {
    const c = ligne(25, -5.4)
    const { evts } = laisseTomber(c, 'les chutes annoncées')
    const chutes = evts.filter((e): e is Extract<Evt, { t: 'chute' }> => e.t === 'chute')
    expect(chutes.length).toBe(25)
    expect(new Set(chutes.map(e => e.i)).size).toBe(25)
    for (const e of chutes) expect(e.v).toBeGreaterThan(0)
  })

  it('la cascade s\'arrête : calme bien avant 90 s', LONG, () => {
    const { ch } = laisseTomber(ligne(5), 'ligne de 5')
    expect(ch.calme()).toBe(true)
    expect(ch.temps).toBeLessThan(PHYS.FIN_S)
  })

  it('le front de la vague : entre les dominos qui tombent, rien au calme', LONG, () => {
    const c = ligne(20, -4), ch = chute(C, c)
    ch.pousser(0)
    for (let k = 0; k < 1.2 / PHYS.PAS_S; k++) ch.pas()
    const f = ch.front()
    expect(f).not.toBeNull()
    expect(f!.x).toBeGreaterThan(c.d[0].x)
    expect(f!.x).toBeLessThan(c.d[19].x)
    while (!ch.calme()) ch.pas()
    expect(ch.front()).toBeNull()
  })

  it('le coût : 200 dominos en spirale, le pire pas', LONG, () => {
    // Une spirale aux bras écartés de 0,9 m, du rayon 5,5 vers le centre : plus de 200 dominos, plafonnés
    const pts: { x: number; z: number }[] = []
    for (let th = 0; ; th += 0.01) { const r = 5.5 - 0.9 * th / (2 * Math.PI); if (r < 1) break; pts.push({ x: r * Math.cos(th), z: r * Math.sin(th) }) }
    const c = trace(vide(), pts)
    expect(c.d.length).toBe(MAX_DOMINOS)
    const ch = chute(C, c)
    ch.pousser(0)
    let pas = 0, pire = 0, total = 0, actifs = 0
    while (!ch.calme() && pas < PHYS.FIN_S / PHYS.PAS_S) {
      const t = performance.now()
      ch.pas()
      const ms = performance.now() - t
      pire = Math.max(pire, ms); total += ms; pas++
      actifs = Math.max(actifs, ch.actifs())
    }
    const tombes = c.d.filter((_, i) => ch.tombe(i)).length
    console.log(`[dominos] 200 en spirale : ${tombes} tombés, ${pas} pas, pas moyen ${(total / pas).toFixed(3)} ms, pire ${pire.toFixed(2)} ms, ${actifs} éveillés au plus, ${ch.temps.toFixed(1)} s simulées`)
    expect(tombes).toBe(MAX_DOMINOS)
    // Les couchés s'endorment : jamais plus de la moitié éveillés, et le calme vient bien avant 90 s
    expect(actifs).toBeLessThan(MAX_DOMINOS / 2)
    expect(ch.temps).toBeLessThan(40)
  })
})

/* Les gestes d'une enfant que la revue a trouvés : une ligne bien posée tombe en entier. */
describe('les lignes d\'une enfant', () => {
  it('un toucher, puis un tracé qui part de lui : toute la ligne tombe', LONG, () => {
    for (const dx of [0, 0.4]) {
      const c = vide()
      // Le domino seul, face à la caméra (la table pas tournée : rot − π/2)
      expect(new Traceur(c, -3, 0, 0).fin(true, -Math.PI / 2)).toBe(1)
      trace(c, droite(-3 + dx, 0, 1.5, 0), false)
      expect(c.d.length, 'départ à ' + dx).toBeGreaterThan(8)
      expect(c.d[premier(c)].x).toBeCloseTo(-3)
      const { ch } = laisseTomber(c, `un toucher puis un tracé (départ à ${dx} m)`)
      expect(c.d.map((_, i) => i).filter(i => !ch.tombe(i)), 'départ à ' + dx).toEqual([])
    }
  })

  it('prolonger une ligne par son début : toute la ligne tombe, le fanion au nouveau bout', LONG, () => {
    const c = ligne(8, -1)
    trace(c, droite(-1, 0, -4.2, 0), false)
    expect(c.d.length).toBeGreaterThan(13)
    expect(c.d[premier(c)].x).toBeLessThan(-3.5)
    const { ch } = laisseTomber(c, 'prolongée par le début')
    expect(c.d.map((_, i) => i).filter(i => !ch.tombe(i))).toEqual([])
    // Un toucher derrière le premier : un domino de plus, devant lui
    const c2 = ligne(8, -1)
    expect(new Traceur(c2, -1.3, 0.1, 0).fin(true, 0)).toBe(1)
    expect(c2.d.length).toBe(9)
    expect(c2.d[premier(c2)].x).toBeCloseTo(-1.45)
    const r2 = laisseTomber(c2, 'un toucher derrière le premier')
    expect(c2.d.map((_, i) => i).filter(i => !r2.ch.tombe(i))).toEqual([])
  })

  it('la vache juste au bout : touchée, et tout est tombé (la fête)', LONG, () => {
    for (const e of [0.7, 0.9]) {
      const c = ligne(14, -4), fin = c.d[13]
      c.a.push({ k: 'cow', x: fin.x + e, z: fin.z, r: 0 })
      const { ch, evts } = laisseTomber(c, `la vache à ${e} m du bout`)
      expect(evts.filter(v => v.t === 'bete').length, 'à ' + e).toBe(1)
      expect(ch.toutTombe(), 'à ' + e).toBe(true)
    }
  })

  it('chaque motif posé au bord de la table tombe en entier', LONG, () => {
    const places: [number, number, number][] = [[3.4, 0, 0], [5, 0, 0], [0, -5, 1.2], [-4, 3, 2.5]]
    for (const m of MOTIFS) for (const [x, z, yaw] of places) {
      const c = vide()
      expect(poserMotif(c, m, x, z, yaw, 0)).toBeGreaterThan(14)
      // Chacun a basculé (là où les deux branches du cœur se rejoignent, le dernier peut rester appuyé à 30°)
      const { ch } = laisseTomber(c, `${m} au bord (${x} ; ${z})`)
      expect(c.d.map((_, i) => i).filter(i => ch.chute[i] === null), `${m} en (${x} ; ${z})`).toEqual([])
      expect(ch.toutTombe(), `${m} en (${x} ; ${z})`).toBe(true)
    }
  })
})
