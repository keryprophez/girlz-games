/* @version 2026-12-04 21:42 */
import { describe, expect, it } from 'vitest'
import { BORD, ECART, MAX_DOMINOS, PAS, Traceur, bout, libre, vide, type Cascade } from './dominos'

/* La Cascade de Dominos, debout : ce que le doigt pose sur la table. */
const ecartAngle = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
const dist = (p: { x: number; z: number }, q: { x: number; z: number }) => Math.hypot(p.x - q.x, p.z - q.z)

/** Le doigt glisse de (x0, z0) à (x1, z1) par pas de 5 cm. */
function glisse(t: Traceur, x0: number, z0: number, x1: number, z1: number) {
  const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.05)
  for (let i = 1; i <= n; i++) t.move(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)
}
/** Une ligne de 5 dominos de (0, 0) à (1,8, 0). */
function ligne5(): Cascade {
  const c = vide()
  const t = new Traceur(c, 0, 0, 0)
  glisse(t, 0, 0, 1.85, 0)
  t.fin(false, 0)
  return c
}

describe('le tracé', () => {
  it('un tracé de 0 à 4,5 m pose un domino tous les 0,45 m dans le sens du doigt', () => {
    const c = vide(), t = new Traceur(c, 0, 0, 0)
    glisse(t, 0, 0, 4.5, 0)
    t.fin(false, 0)
    expect(c.d.length).toBeGreaterThanOrEqual(10)
    expect(c.d.length).toBeLessThanOrEqual(11)
    for (let i = 1; i < c.d.length; i++) {
      expect(dist(c.d[i], c.d[i - 1])).toBeGreaterThanOrEqual(0.44)
      expect(dist(c.d[i], c.d[i - 1])).toBeLessThanOrEqual(0.46)
    }
    for (const d of c.d) expect(ecartAngle(d.a, 0)).toBeLessThan(0.01)
  })

  it('le premier domino ne se pose qu\'une fois la direction connue (à 0,225 m)', () => {
    const c = vide(), t = new Traceur(c, 0, 0, 0)
    t.move(0.2, 0)
    expect(c.d.length).toBe(0)
    t.move(0.25, 0)
    expect(c.d.length).toBe(1)
    expect(c.d[0].x).toBeCloseTo(0, 5)
    expect(c.d[0].z).toBeCloseTo(0, 5)
    expect(ecartAngle(c.d[0].a, 0)).toBeLessThan(0.01)
  })

  it('dans un virage, un domino prend l\'angle de la corde de ses voisins', () => {
    const c = vide(), t = new Traceur(c, 2, 0, 0)
    for (let k = 1; k <= 200; k++) { const th = Math.PI / 2 * k / 200; t.move(2 * Math.cos(th), 2 * Math.sin(th)) }
    t.fin(false, 0)
    expect(c.d.length).toBeGreaterThan(5)
    for (let i = 1; i < c.d.length - 1; i++) {
      const corde = Math.atan2(c.d[i + 1].z - c.d[i - 1].z, c.d[i + 1].x - c.d[i - 1].x)
      expect(ecartAngle(c.d[i].a, corde)).toBeLessThan(0.02)
    }
  })

  it('rien à moins de 0,32 m d\'un autre : la ligne saute l\'obstacle', () => {
    const c = vide(), v = new Traceur(c, 2, -2, 0)
    glisse(v, 2, -2, 2, 2.05)
    v.fin(false, 0)
    const anciens = c.d.length
    const t = new Traceur(c, 0, 0, 0)
    glisse(t, 0, 0, 4, 0)
    t.fin(false, 0)
    const neufs = c.d.slice(anciens)
    for (const n of neufs) for (const a of c.d.slice(0, anciens)) expect(dist(n, a)).toBeGreaterThanOrEqual(ECART)
    expect(neufs.some(n => n.x < 2)).toBe(true)
    expect(neufs.some(n => n.x > 2)).toBe(true)
  })

  it('rien au-delà de 5,7 m du centre', () => {
    const c = vide(), t = new Traceur(c, 4, 0, 0)
    glisse(t, 4, 0, 7, 0)
    t.fin(false, 0)
    expect(c.d.length).toBeGreaterThan(0)
    for (const d of c.d) expect(Math.hypot(d.x, d.z)).toBeLessThanOrEqual(BORD)
  })

  it('libre : ni sur un domino, ni sur une bête, ni hors de la table', () => {
    const c = ligne5()
    c.a.push({ k: 'cow', x: 3, z: 3, r: 0 })
    expect(libre(c, 0.2, 0)).toBe(false)
    expect(libre(c, 0, 0.5)).toBe(true)
    expect(libre(c, 3.3, 3)).toBe(false)
    expect(libre(c, 6, 0)).toBe(false)
    expect(libre(c, -0.1, 0.1)).toBe(false)
    expect(libre(c, -0.1, 0.1, 0)).toBe(true)
  })

  it('le plafond : 200 dominos, pas un de plus', () => {
    const c = vide(), t = new Traceur(c, 0.5, 0, 0)
    // Une spirale d'Archimède aux bras écartés de 0,6 m, du rayon 0,5 au rayon 5,5 : plus de 300 dominos
    for (let th = 0; ; th += 0.01) {
      const r = 0.5 + 0.6 * th / (2 * Math.PI)
      if (r > 5.5) break
      t.move(r * Math.cos(th), r * Math.sin(th))
    }
    t.fin(false, 0)
    expect(c.d.length).toBe(MAX_DOMINOS)
  })

  it('un tracé qui commence près du bout d\'une ligne la continue', () => {
    const c = ligne5()
    expect(c.d.length).toBe(5)
    const dernier = c.d[4]
    const t = new Traceur(c, 2.1, 0, 0)
    glisse(t, 2.1, 0, 3.5, 0)
    t.fin(false, 0)
    const neufs = c.d.slice(5)
    expect(neufs.length).toBeGreaterThan(1)
    expect(dist(neufs[0], dernier)).toBeCloseTo(PAS, 2)
    for (const n of neufs) expect(ecartAngle(n.a, 0)).toBeLessThan(0.01)
  })

  it('bout : seulement une extrémité, avec la direction qui sort de la ligne', () => {
    const c = ligne5()
    const fin = bout(c, 2.0, 0)
    expect(fin?.i).toBe(4)
    expect(ecartAngle(fin!.a, 0)).toBeLessThan(0.01)
    const debut = bout(c, -0.3, 0)
    expect(debut?.i).toBe(0)
    expect(ecartAngle(debut!.a, Math.PI)).toBeLessThan(0.01)
    expect(bout(c, 0.9, 0)).toBeNull()
    expect(bout(c, 4, 4)).toBeNull()
  })

  it('bout d\'un domino seul : son angle, retourné si le doigt est derrière lui', () => {
    const c = vide()
    new Traceur(c, 1, 1, 0).fin(true, 0.5)
    expect(ecartAngle(bout(c, 1 + Math.cos(0.5) * 0.4, 1 + Math.sin(0.5) * 0.4)!.a, 0.5)).toBeLessThan(0.01)
    expect(ecartAngle(bout(c, 1 - Math.cos(0.5) * 0.4, 1 - Math.sin(0.5) * 0.4)!.a, 0.5 + Math.PI)).toBeLessThan(0.01)
  })

  it('un toucher pose un seul domino, face à la caméra', () => {
    const c = vide()
    expect(new Traceur(c, 1, 1, 2).fin(true, 0.8)).toBe(1)
    expect(c.d).toEqual([{ x: 1, z: 1, a: 0.8, c: 2, g: false }])
  })

  it('un toucher près d\'un bout ajoute un domino à la ligne', () => {
    const c = ligne5()
    expect(new Traceur(c, 2.2, 0, 0).fin(true, 1.3)).toBe(1)
    expect(c.d.length).toBe(6)
    expect(c.d[5].x).toBeCloseTo(1.8 + PAS, 2)
    expect(c.d[5].z).toBeCloseTo(0, 5)
    expect(ecartAngle(c.d[5].a, 0)).toBeLessThan(0.01)
  })

  it('un glissé n\'est pas un toucher : rien de plus à la fin', () => {
    const c = vide(), t = new Traceur(c, 0, 0, 0)
    glisse(t, 0, 0, 1, 0)
    const n = c.d.length
    expect(t.fin(true, 0)).toBe(0)
    expect(c.d.length).toBe(n)
  })

  it('l\'arc-en-ciel enchaîne les sept couleurs', () => {
    const c = vide(), t = new Traceur(c, -3, 0, 'arc')
    glisse(t, -3, 0, 0.2, 0)
    t.fin(false, 0)
    expect(c.d.length).toBe(8)
    expect(c.d.map(d => d.c)).toEqual([0, 1, 2, 3, 4, 5, 6, 0])
  })
})
