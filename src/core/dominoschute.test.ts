/* @version 2026-12-07 07:28 */
import { describe, expect, it } from 'vitest'
import { DOM, MAX_DOMINOS, MOTIFS, PAS, Traceur, depart, gommer, poserMotif, vide, type Cascade } from './dominos'
import { CHUTE, chute, tetes, type Chute, type Evt } from './dominoschute'

/* La chute de la Cascade de Dominos, scriptée : chaque domino tourne autour
   de son arête avant et s'appuie sur ce qu'il touche ; la vague va d'un
   domino à ceux qu'il atteint. Tout se vérifie dans Node, sans navigateur. */

/** Une ligne tracée au doigt le long des points donnés. */
function trace(c: Cascade, pts: { x: number; z: number }[], neuf = true) {
  const t = new Traceur(c, pts[0].x, pts[0].z, 0, { neuf })
  for (const p of pts.slice(1)) t.move(p.x, p.z)
  t.fin(false, 0)
  return c
}
const droite = (x0: number, z0: number, x1: number, z1: number, pas = 0.05) => {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / pas))
  return Array.from({ length: n + 1 }, (_, k) => ({ x: x0 + (x1 - x0) * k / n, z: z0 + (z1 - z0) * k / n }))
}
/** n dominos en ligne le long de x, à partir de (x0, z0). */
const ligne = (n: number, x0 = -4, z0 = 0, c = vide()) => trace(c, droite(x0, z0, x0 + PAS * (n - 1) + 0.05, z0))
const deg = (r: number) => r * 180 / Math.PI

/** Laisse tomber jusqu'à la fin, image par image (60 par seconde) : les événements. */
function laisseTomber(c: Cascade, dt = 1 / 60) {
  const ch = chute(c)
  const evts: Evt[] = []
  for (let k = 0; !ch.fini() && k < 60 / dt; k++) evts.push(...ch.avance(dt))
  return { ch, evts }
}
/** Les dominos qui ne sont pas couchés à la fin (penchés de moins de 45°). (Ne pas tester « atteints
    par la vague » : Pousser pousse chaque domino que la vague n'atteint pas, tous le sont.) */
const pasCouches = (c: Cascade, ch: Chute) => c.d.map((_, i) => i).filter(i => !ch.tombe(i))
/** La vague va jusqu'au bout de la ligne : le dernier domino est le dernier heurté. */
const jusquAuBout = (c: Cascade, ch: Chute) => ch.debut[c.d.length - 1] === Math.max(...ch.debut.map(t => t ?? -1))

describe('la chute scriptée', () => {
  it('avant la poussée, tout est debout ; une table vide finit tout de suite', () => {
    const c = ligne(10), ch = chute(c)
    expect(c.d.every((_, i) => ch.angle(i) === 0)).toBe(true)
    expect(chute(vide()).fini()).toBe(true)
  })

  it('une ligne droite de 25 tombe dans l\'ordre, d\'un pas régulier, le dernier à plat', () => {
    const c = ligne(25, -5.4)
    expect(c.d.length).toBe(25)
    const { ch } = laisseTomber(c)
    expect(ch.tetes).toEqual([0])
    expect(pasCouches(c, ch)).toEqual([])
    for (let i = 1; i < 25; i++) {
      const pas = ch.debut[i]! - ch.debut[i - 1]!
      expect(pas, 'domino ' + i).toBeGreaterThan(0.05)
      expect(pas, 'domino ' + i).toBeLessThan(0.12)
    }
    // Couchés les uns sur les autres à ~70° (la géométrie d'une vraie chaîne), le dernier à plat
    for (let i = 0; i < 22; i++) { expect(deg(ch.angle(i))).toBeGreaterThan(66); expect(deg(ch.angle(i))).toBeLessThan(76) }
    expect(deg(ch.angle(24))).toBeCloseTo(90, 0)
  })

  it('un domino ne traverse jamais celui qu\'il pousse : son haut reste derrière la face du suivant', () => {
    const c = ligne(12, -3), ch = chute(c)
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }
    for (let k = 0; k < 200 && !ch.fini(); k++) {
      ch.avance(1 / 120)
      for (let i = 0; i < 11; i++) {
        // Le coin haut-avant du domino i et la face arrière du domino i+1, le long de x
        const a = ch.angle(i), b = ch.angle(i + 1)
        const haut = c.d[i].x + DOM.T / 2 + DOM.H * Math.sin(a)
        const yHaut = DOM.H * Math.cos(a)
        // La face arrière de i+1 à la hauteur yHaut (droite inclinée de b, passant par son coin arrière-bas)
        const px = c.d[i + 1].x + DOM.T / 2, bx = px - DOM.T * Math.cos(b), by = DOM.T * Math.sin(b)
        const face = bx + (yHaut - by) * Math.tan(b)
        if (yHaut > by) expect(haut, `t=${ch.temps.toFixed(3)} domino ${i}`).toBeLessThanOrEqual(face + 0.01)
      }
      ch.pose(3, p, q)
      expect(p.y).toBeGreaterThan(0)
    }
  })

  it('debout, sa pose est sa place ; couché à plat, il repose sur la table', () => {
    const c = vide()
    expect(new Traceur(c, 0, 0, 0).fin(true, 0.3)).toBe(1)
    const ch = chute(c)
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }
    ch.pose(0, p, q)
    expect(p.x).toBeCloseTo(c.d[0].x); expect(p.y).toBeCloseTo(DOM.H / 2); expect(p.z).toBeCloseTo(c.d[0].z)
    while (!ch.fini()) ch.avance(1 / 60)
    ch.pose(0, p, q)
    expect(deg(ch.angle(0))).toBeCloseTo(90, 0)
    expect(p.y).toBeCloseTo(DOM.T / 2, 2)
    // Il est tombé vers l'avant de sa ligne (son angle a)
    const a = c.d[0].a
    expect((p.x - c.d[0].x) * Math.cos(a) + (p.z - c.d[0].z) * Math.sin(a)).toBeGreaterThan(DOM.H / 3)
  })

  it('chaque domino sonne une fois (son « tac »), dans l\'ordre de la vague, numéroté', () => {
    const c = ligne(20, -4)
    const { evts } = laisseTomber(c)
    const tacs = evts.filter((e): e is Extract<Evt, { t: 'tac' }> => e.t === 'tac')
    expect(tacs.map(e => e.i)).toEqual(c.d.map((_, i) => i))
    expect(tacs.map(e => e.k)).toEqual(c.d.map((_, i) => i))
  })

  it('le pas des images ne change rien : à 10 images par seconde comme à 240, la même cascade', () => {
    const c = ligne(15, -4)
    c.a.push({ k: 'cow', x: c.d[14].x + 0.8, z: 0, r: 0 })
    const lent = laisseTomber(c, 0.1), vite = laisseTomber(c, 1 / 240)
    expect(lent.evts.map(e => e.t === 'tac' ? e.i : 'b' + e.k)).toEqual(vite.evts.map(e => e.t === 'tac' ? e.i : 'b' + e.k))
    for (let i = 0; i < 15; i++) expect(lent.ch.angle(i)).toBeCloseTo(vite.ch.angle(i), 3)
  })
})

describe('Pousser pousse chaque tête de ligne', () => {
  it('deux lignes séparées tombent ensemble, chacune depuis son début', () => {
    const c = ligne(8, -4, -2)
    ligne(8, -4, 2, c)
    expect(tetes(c)).toEqual([0, 8])
    const { ch } = laisseTomber(c)
    expect(ch.debut[0]).toBe(0)
    expect(ch.debut[8]).toBe(0)
    expect(pasCouches(c, ch)).toEqual([])
  })

  it('un domino gommé au milieu : la vague franchit le trou ; trois gommés : la suite part de son côté', () => {
    const c = ligne(14, -4)
    gommer(c, c.d[6].x, 0, 0.2)
    expect(c.d.length).toBe(13)
    expect(tetes(c)).toEqual([0])
    const c3 = ligne(14, -4)
    for (const x of [c3.d[5].x, c3.d[6].x, c3.d[7].x]) gommer(c3, x, 0, 0.2)
    expect(c3.d.length).toBe(11)
    expect(tetes(c3)).toEqual([0, 5])
    expect(pasCouches(c3, laisseTomber(c3).ch)).toEqual([])
  })

  it('une ligne qui longe une autre à 0,6 m ne la fait pas tomber de côté', () => {
    const c = ligne(10, -3, 0)
    ligne(10, -3, 0.6, c)
    expect(tetes(c)).toEqual([0, 10])
  })
})

/* Les gestes d'une enfant de 6 ans : chaque trait continu fait une seule
   vague, qui va jusqu'à son bout. */
describe('les lignes d\'une enfant', () => {
  const unTrait = (nom: string, pts: { x: number; z: number }[]) => {
    const c = trace(vide(), pts)
    expect(c.d.length, nom).toBeGreaterThan(6)
    expect(tetes(c), nom).toEqual([0])
    const { ch } = laisseTomber(c)
    expect(pasCouches(c, ch), nom).toEqual([])
    expect(jusquAuBout(c, ch), nom).toBe(true)
    return c
  }

  it('un trait qui tremble (±12 cm, vite) tombe en une vague', () => {
    const pts = Array.from({ length: 141 }, (_, k) => { const x = -3.5 + k * 0.05; return { x, z: 0.12 * Math.sin(k * 1.7) + 0.06 * Math.sin(k * 4.3) } })
    unTrait('tremblé', pts)
  })

  it('un trait rapide (trois points en tout) comme un trait lent', () => {
    unTrait('rapide', [{ x: -4, z: -1 }, { x: 0, z: 1 }, { x: 4, z: -1 }])
    unTrait('lent', droite(-4, -1, 4, -1, 0.005))
  })

  it('les virages : un demi-tour serré, un coin droit, un zigzag, un cercle, un S', () => {
    const arc = (cx: number, cz: number, r: number, a0: number, a1: number) => Array.from({ length: 61 }, (_, k) => { const a = a0 + (a1 - a0) * k / 60; return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a) } })
    unTrait('demi-tour de 0,6', [...droite(-3, 0, 0, 0), ...arc(0, 0.6, 0.6, -Math.PI / 2, Math.PI / 2).slice(1), ...droite(0, 1.2, -3, 1.2).slice(1)])
    unTrait('coin droit', [...droite(-3, 0, 0, 0), ...droite(0, 0, 0, 3).slice(1)])
    unTrait('zigzag', [...droite(-4, 0, -2, 1.5), ...droite(-2, 1.5, 0, 0).slice(1), ...droite(0, 0, 2, 1.5).slice(1), ...droite(2, 1.5, 4, 0).slice(1)])
    unTrait('cercle', arc(0, 0, 2.5, 0, 2 * Math.PI * 0.95))
    unTrait('S', [...arc(0, -1.5, 1.5, Math.PI, 0), ...arc(3, -1.5, 1.5, Math.PI, 2 * Math.PI).slice(1)])
  })

  it('un toucher, puis un tracé qui part de lui (ou d\'à côté) : une seule vague', () => {
    for (const dx of [0, 0.4]) {
      const c = vide()
      expect(new Traceur(c, -3, 0, 0).fin(true, -Math.PI / 2)).toBe(1)
      trace(c, droite(-3 + dx, 0, 1.5, 0), false)
      expect(tetes(c), 'départ à ' + dx).toEqual([0])
      const { ch } = laisseTomber(c)
      expect(pasCouches(c, ch), 'départ à ' + dx).toEqual([])
      expect(jusquAuBout(c, ch), 'départ à ' + dx).toBe(true)
    }
  })

  it('une ligne prolongée par son début : une seule vague, depuis le nouveau bout', () => {
    const c = ligne(8, -1)
    trace(c, droite(-1, 0, -4.2, 0), false)
    expect(tetes(c)).toEqual([0])
    expect(c.d[0].x).toBeLessThan(-3.5)
    expect(pasCouches(c, laisseTomber(c).ch)).toEqual([])
  })

  it('chaque motif, au milieu ou au bord de la table, tombe en une vague', () => {
    const places: [number, number, number][] = [[0, 0, 0], [3.4, 0, 0], [5, 0, 0], [0, -5, 1.2], [-4, 3, 2.5]]
    for (const m of MOTIFS) for (const [x, z, yaw] of places) {
      const c = vide()
      expect(poserMotif(c, m, x, z, yaw, 0)).toBeGreaterThan(14)
      expect(tetes(c), `${m} en (${x} ; ${z})`).toEqual([0])
      expect(pasCouches(c, laisseTomber(c).ch), `${m} en (${x} ; ${z})`).toEqual([])
    }
  })
})

describe('les bêtes', () => {
  it('la vache au bout (0,7 à 1,3 m) est touchée une fois ; le dernier s\'appuie sur elle', () => {
    for (const e of [0.7, 0.9, 1.3]) {
      const c = ligne(12, -4), fin = c.d[11]
      c.a.push({ k: 'cow', x: fin.x + e, z: fin.z + 0.2, r: 0 })
      const { ch, evts } = laisseTomber(c)
      expect(evts.filter(v => v.t === 'bete'), 'à ' + e).toEqual([{ t: 'bete', k: 0 }])
      expect(deg(ch.angle(11)), 'à ' + e).toBeLessThan(80)
      expect(deg(ch.angle(11)), 'à ' + e).toBeGreaterThan(5)
      // Elle saute quand le dernier la touche, pas avant
      const kb = evts.findIndex(v => v.t === 'bete'), kt = evts.findIndex(v => v.t === 'tac' && v.i === 11)
      expect(kb, 'à ' + e).toBeGreaterThan(kt)
    }
  })

  it('une vache à 2 m du bout n\'est pas touchée, le dernier tombe à plat', () => {
    const c = ligne(12, -4)
    c.a.push({ k: 'cow', x: c.d[11].x + 2, z: 0, r: 0 })
    const { ch, evts } = laisseTomber(c)
    expect(evts.filter(v => v.t === 'bete')).toEqual([])
    expect(deg(ch.angle(11))).toBeCloseTo(90, 0)
  })
})

describe('la cascade de départ (une table neuve)', () => {
  it('tombe en une vague jusqu\'à la vache, avec ses clochettes', () => {
    const c = depart()
    expect(c.d.length).toBeGreaterThan(16)
    expect(c.d.filter(d => d.g).length).toBeGreaterThanOrEqual(2)
    expect(c.a.length).toBe(1)
    expect(tetes(c)).toEqual([0])
    const { ch, evts } = laisseTomber(c)
    expect(jusquAuBout(c, ch)).toBe(true)
    // Couchés, sauf les derniers, appuyés sur la vache (penchés, pas debout)
    const n = c.d.length
    for (const i of pasCouches(c, ch)) { expect(i, 'domino ' + i).toBeGreaterThanOrEqual(n - 3); expect(deg(ch.angle(i)), 'domino ' + i).toBeGreaterThan(15) }
    expect(evts.filter(v => v.t === 'bete').length).toBe(1)
  })
})

describe('le coût (la tablette est ~5 fois plus lente que le PC)', () => {
  it('200 dominos en spirale : le plan et chaque image restent sous la milliseconde', () => {
    const pts: { x: number; z: number }[] = []
    for (let th = 0; ; th += 0.01) { const r = 5.5 - 0.9 * th / (2 * Math.PI); if (r < 1) break; pts.push({ x: r * Math.cos(th), z: r * Math.sin(th) }) }
    const c = trace(vide(), pts)
    expect(c.d.length).toBe(MAX_DOMINOS)
    // Le code chaud d'abord (le JIT), puis la mesure
    for (let k = 0; k < 3; k++) laisseTomber(c)
    let t = performance.now()
    const ch = chute(c)
    const plan = performance.now() - t
    let pire = 0, total = 0, n = 0
    const durees: number[] = []
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }
    while (!ch.fini() && n < 6000) {
      t = performance.now()
      ch.avance(1 / 60)
      for (let i = 0; i < c.d.length; i++) ch.pose(i, p, q)
      const ms = performance.now() - t
      pire = Math.max(pire, ms); total += ms; n++; durees.push(ms)
    }
    // Le 99e centile, pas le pire : sur la machine partagée de la CI, un ramasse-miettes isolé
    // passe une image au-delà de 2 ms (2,08 mesuré) sans rien dire du coût de la chute
    durees.sort((a, b) => a - b)
    const p99 = durees[Math.floor(durees.length * 0.99)]
    console.log(`[dominos] 200 en spirale : plan ${plan.toFixed(2)} ms, ${n} images, image moyenne ${(total / n).toFixed(3)} ms, 99e centile ${p99.toFixed(3)} ms, pire ${pire.toFixed(2)} ms, ${ch.temps.toFixed(1)} s`)
    expect(ch.tetes).toEqual([0])
    expect(pasCouches(c, ch)).toEqual([])
    expect(plan).toBeLessThan(5)
    expect(total / n).toBeLessThan(0.2)
    expect(p99).toBeLessThan(1)
    expect(ch.temps).toBeLessThan(CHUTE.FIN_S)
  })
})

/* Relever : chaque domino repart de sa pose vers sa place debout (un slerp). Sa pose
   doit garder le lacet de sa place debout, sinon il tournoie en se relevant. */
describe('relever sans pirouette', () => {
  /** L'angle (rad) entre la pose du domino i et sa place debout (tourné de −a autour de la verticale). */
  const ecartDebout = (c: Cascade, ch: Chute, i: number) => {
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }
    ch.pose(i, p, q)
    const h = -c.d[i].a / 2, dot = q.y * Math.sin(h) + q.w * Math.cos(h)
    return 2 * Math.acos(Math.min(1, Math.abs(dot)))
  }

  it("un domino heurté par sa face tombe à l'envers : sa pose ne diffère de debout que par sa pente", () => {
    const c = vide()
    c.d.push({ x: -1, z: 0, a: 0, c: 0, g: false }, { x: -0.55, z: 0, a: Math.PI, c: 1, g: false })
    const { ch } = laisseTomber(c)
    expect(ch.tetes).toEqual([0])
    expect(ch.tombe(1)).toBe(true)
    for (const i of [0, 1]) expect(ecartDebout(c, ch, i), 'domino ' + i).toBeCloseTo(ch.angle(i), 4)
  })

  it('deux lignes face à face, la courte heurte la longue par sa face : aucun ne tourne sur lui-même', () => {
    const c = ligne(4, -2)
    trace(c, droite(4.8, 0.05, -0.3, 0.05), true)
    const { ch } = laisseTomber(c)
    // Des dominos de la longue tombent à l'envers (vers +x alors qu'ils regardent vers −x)
    const p = { x: 0, y: 0, z: 0 }, q = { x: 0, y: 0, z: 0, w: 1 }
    const envers = c.d.map((_, i) => i).filter(i => { ch.pose(i, p, q); return ch.tombe(i) && (p.x - c.d[i].x) * Math.cos(c.d[i].a) < 0 })
    expect(envers.length).toBeGreaterThan(0)
    for (let i = 0; i < c.d.length; i++) expect(ecartDebout(c, ch, i), 'domino ' + i).toBeCloseTo(ch.angle(i), 4)
  })
})
