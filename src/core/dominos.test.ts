/* @version 2026-12-07 07:26 */
import { describe, expect, it } from 'vitest'
import { BORD, DOM, ECART, aGarder, depart, dominoVise, estDepart, MAX_ANIMAUX, MAX_DOMINOS, MOTIFS, PAS, RELEVER_S, RELEVER_UN_S, Historique, Traceur, bout, clochette, delaisRelever, ecrire, estVide, gommer, libre, lire, noteClochette, poserBete, poserMotif, premier, tracerMotif, vide, type Cascade } from './dominos'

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

/** Une ligne rééchantillonnée tous les `pas` mètres le long de son chemin. */
function reechantillonne(l: { x: number; z: number }[], pas: number) {
  const out = [l[0]]
  let ax = l[0].x, az = l[0].z
  for (const q of l.slice(1)) {
    for (;;) {
      const e = Math.hypot(q.x - ax, q.z - az)
      if (e < pas) break
      ax += (q.x - ax) / e * pas; az += (q.z - az) / e * pas
      out.push({ x: ax, z: az })
    }
  }
  return out
}
/** Le rayon du cercle qui passe par trois points (l'infini s'ils sont alignés). */
function rayon(a: { x: number; z: number }, b: { x: number; z: number }, c: { x: number; z: number }) {
  const aire = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2
  return aire < 1e-9 ? Infinity : dist(a, b) * dist(b, c) * dist(a, c) / (4 * aire)
}
const sansVoisinTropPres = (c: Cascade) => {
  for (let i = 0; i < c.d.length; i++) for (let j = i + 1; j < c.d.length; j++) if (dist(c.d[i], c.d[j]) < ECART) return false
  return true
}
/** n dominos en ligne le long de x, à partir de x0. */
function enLigne(n: number, x0 = 0): Cascade {
  const c = vide(), t = new Traceur(c, x0, 0, 0)
  if (n === 1) { t.fin(true, 0); return c }
  glisse(t, x0, 0, x0 + PAS * (n - 1) + 0.05, 0)
  t.fin(false, 0)
  return c
}

describe('les motifs', () => {
  it('chaque motif tient sur la table et respecte l\'écart', () => {
    for (const m of MOTIFS) {
      const c = vide()
      poserMotif(c, m, 0, 0, 0, 'arc')
      expect(c.d.length, m).toBeGreaterThanOrEqual(20)
      for (const d of c.d) expect(Math.hypot(d.x, d.z), m).toBeLessThanOrEqual(BORD)
      expect(sansVoisinTropPres(c), m).toBe(true)
    }
  })

  it('chaque motif garde ses virages au rayon 0,6 m ou plus, même réduit à 0,75', () => {
    for (const m of MOTIFS) for (const l of tracerMotif(m)) {
      const r = reechantillonne(l, PAS)
      for (let i = 1; i < r.length - 1; i++) expect(rayon(r[i - 1], r[i], r[i + 1]), m).toBeGreaterThanOrEqual(0.6 / 0.75)
    }
  })

  it('un motif posé au bord tient sur la table', () => {
    for (const m of MOTIFS) {
      const c = vide()
      poserMotif(c, m, 4.5, 0, 0, 0)
      expect(c.d.length, m).toBeGreaterThanOrEqual(15)
      for (const d of c.d) expect(Math.hypot(d.x, d.z), m).toBeLessThanOrEqual(BORD)
    }
  })

  it('un motif saute les dominos déjà là', () => {
    const c = vide(), t = new Traceur(c, -4, 0.1, 0)
    glisse(t, -4, 0.1, 4, 0.1)
    t.fin(false, 0)
    const n = c.d.length
    expect(poserMotif(c, 'vague', 0, 0, 0, 0)).toBeGreaterThan(0)
    expect(c.d.length).toBeGreaterThan(n)
    expect(sansVoisinTropPres(c)).toBe(true)
  })
})

describe('la gomme, les bêtes, les clochettes', () => {
  it('la gomme retire ce qui est sous le doigt, dominos et bêtes', () => {
    const c = enLigne(10, -2)
    expect(poserBete(c, 'cow', 1, 1.2, 0)).toBe(true)
    c.a[0].z = 0
    const garde = c.d.filter(d => dist(d, { x: 1, z: 0 }) >= 0.3)
    const retires = c.d.length - garde.length + 1
    expect(gommer(c, 1, 0)).toBe(retires)
    expect(c.a.length).toBe(0)
    expect(c.d).toEqual(garde)
  })

  it("un toucher de gomme sur un domino d'une ligne n'enlève que lui, même un peu à côté", () => {
    const c = enLigne(10, -2), d = c.d[4]
    expect(gommer(c, d.x + 0.12, d.z + 0.05)).toBe(1)
    expect(c.d.length).toBe(9)
  })

  it('six bêtes au plus', () => {
    const c = vide()
    for (let k = 0; k < MAX_ANIMAUX; k++) expect(poserBete(c, 'pig', -4 + k * 1.5, 2, 0)).toBe(true)
    expect(poserBete(c, 'pig', 0, -2, 0)).toBe(false)
  })

  it('une bête ne se pose ni sur un domino ni hors de la table', () => {
    const c = enLigne(3)
    expect(poserBete(c, 'hen', 0.45, 0.1, 0)).toBe(false)
    expect(poserBete(c, 'hen', 6, 0, 0)).toBe(false)
  })

  it('une clochette se pose et s\'enlève d\'un toucher', () => {
    const c = enLigne(5)
    expect(clochette(c, 0.9, 0.1)).toBe(true)
    expect(c.d[2].g).toBe(true)
    expect(clochette(c, 0.9, 0.1)).toBe(true)
    expect(c.d[2].g).toBe(false)
    const avant = JSON.stringify(c)
    expect(clochette(c, 3, 3)).toBe(false)
    expect(JSON.stringify(c)).toBe(avant)
  })
})

describe('annuler, le premier, la sauvegarde', () => {
  it('annuler remet l\'état d\'avant le geste', () => {
    const c = enLigne(3), h = new Historique()
    const avant = JSON.parse(JSON.stringify(c))
    h.avant(c)
    const t = new Traceur(c, -3, 2, 0)
    glisse(t, -3, 2, 0, 2)
    t.fin(false, 0)
    expect(c.d.length).toBeGreaterThan(3)
    expect(h.annuler(c)).toBe(true)
    expect(c).toEqual(avant)
    expect(h.annuler(c)).toBe(false)
  })

  it('l\'historique garde 30 gestes', () => {
    const c = vide(), h = new Historique()
    for (let k = 0; k < 31; k++) { h.avant(c); new Traceur(c, -4 + (k % 10) * 0.9, -2.5 + Math.floor(k / 10) * 1.2, 0).fin(true, 0) }
    expect(c.d.length).toBe(31)
    for (let k = 0; k < 30; k++) expect(h.annuler(c)).toBe(true)
    expect(h.annuler(c)).toBe(false)
    expect(c.d.length).toBe(1)
  })

  it('le premier domino : le plus ancien qui reste', () => {
    expect(premier(vide())).toBe(-1)
    const c = enLigne(5)
    const second = { ...c.d[1] }
    gommer(c, c.d[0].x - 0.2, 0, 0.3)
    expect(premier(c)).toBe(0)
    expect(c.d[0]).toEqual(second)
  })

  it('la sauvegarde relue à l\'identique (au centimètre et au millième)', () => {
    const c = vide()
    poserMotif(c, 'spirale', 0.3, -0.2, 0.7, 'arc')
    c.d[4].g = true
    poserBete(c, 'goat', 4.6, 0.3, 1.234567)
    const r = lire(JSON.parse(JSON.stringify(ecrire(c))))
    expect(r.d.length).toBe(c.d.length)
    r.d.forEach((d, i) => {
      expect(Math.abs(d.x - c.d[i].x)).toBeLessThanOrEqual(0.005)
      expect(Math.abs(d.z - c.d[i].z)).toBeLessThanOrEqual(0.005)
      expect(Math.abs(d.a - c.d[i].a)).toBeLessThanOrEqual(0.0005)
      expect(d.c).toBe(c.d[i].c)
      expect(d.g).toBe(c.d[i].g)
    })
    expect(r.a).toEqual([{ k: 'goat', x: 4.6, z: 0.3, r: 1.235 }])
  })

  it('une sauvegarde abîmée se relit vide, jamais d\'exception', () => {
    for (const o of [null, undefined, 'x', 3, { v: 2, d: [[0, 0, 0, 0, 0]] }, { v: 1, d: 'x', a: 7 }]) expect(lire(o)).toEqual(vide())
    expect(lire({ v: 1, d: [[NaN, 0, 0, 0, 0], [1, 1, 0, 2, 1]] }).d).toEqual([{ x: 1, z: 1, a: 0, c: 2, g: true }])
    expect(lire({ v: 1, d: [[0, 0, 0, 99, 0], [0, 0, 0, 1.5, 0], [9, 9, 0, 0, 0]] }).d).toEqual([])
    expect(lire({ v: 1, a: [['licorne', 0, 0, 0], ['cat', 1, 1, 0]] }).a).toEqual([{ k: 'cat', x: 1, z: 1, r: 0 }])
  })

  it('une sauvegarde trop longue est tronquée au plafond', () => {
    const o = { v: 1, d: Array.from({ length: 5000 }, (_, i) => [(i % 50) * 0.1, Math.floor(i / 50) * 0.05, 0, 0, 0]), a: Array.from({ length: 20 }, () => ['dog', 0, 0, 0]) }
    const r = lire(o)
    expect(r.d.length).toBe(MAX_DOMINOS)
    expect(r.a.length).toBe(MAX_ANIMAUX)
  })

  it('estVide : ni domino ni bête', () => {
    expect(estVide(vide())).toBe(true)
    expect(estVide(enLigne(1))).toBe(false)
    const c = vide()
    poserBete(c, 'cat', 0, 0, 0)
    expect(estVide(c)).toBe(false)
  })
})

describe('relever, les clochettes qui chantent', () => {
  it('relever : l\'ordre inverse de la chute, en 2,5 s', () => {
    const d = delaisRelever([0, 0.1, 0.2, null])
    expect(d[2]).toBe(0)
    expect(d[0]).toBeCloseTo(RELEVER_S - RELEVER_UN_S, 6)
    expect(d[1]).toBeGreaterThan(0)
    expect(d[1]).toBeLessThan(d[0])
    expect(d[3]).toBe(0)
    expect(delaisRelever([0])).toEqual([0])
    expect(delaisRelever([null, null])).toEqual([0, 0])
  })

  it('relever va vite : 1,2 s au plus pour toute la cascade', () => {
    expect(RELEVER_S).toBeLessThanOrEqual(1.2)
    expect(RELEVER_UN_S).toBeLessThan(RELEVER_S)
  })

  it("les clochettes chantent dans l'aigu du glockenspiel (Do5 et au-dessus)", () => {
    for (let k = 0; k < 20; k++) expect(noteClochette(k)).toBeGreaterThanOrEqual(72)
  })

  it('les clochettes chantent une gamme pentatonique qui monte puis redescend', () => {
    const n = Array.from({ length: 16 }, (_, k) => noteClochette(k))
    for (const x of n) expect([0, 2, 4, 7, 9]).toContain(x % 12)
    const sommet = n.indexOf(Math.max(...n))
    expect(sommet).toBeGreaterThan(3)
    for (let k = 1; k <= sommet; k++) expect(n[k]).toBeGreaterThan(n[k - 1])
    for (let k = sommet + 1; k < n.length; k++) expect(n[k]).toBeLessThan(n[k - 1])
  })
})

describe('la cascade de départ', () => {
  it("tient sur la table, respecte l'écart, trois clochettes, la vache au bout, et se relit telle quelle", () => {
    const c = depart()
    expect(c.d.length).toBeGreaterThan(16)
    expect(c.d.length).toBeLessThan(40)
    for (const d of c.d) expect(Math.hypot(d.x, d.z)).toBeLessThanOrEqual(BORD)
    for (let i = 0; i < c.d.length; i++) for (let j = i + 1; j < c.d.length; j++) expect(dist(c.d[i], c.d[j])).toBeGreaterThanOrEqual(ECART)
    expect(c.d.filter(d => d.g).length).toBe(3)
    expect(c.a.map(b => b.k)).toEqual(['cow'])
    expect(lire(JSON.parse(JSON.stringify(ecrire(c)))).d.length).toBe(c.d.length)
    expect(new Set(c.d.map(d => d.c)).size).toBe(7)
  })
})

describe('la cascade de départ, jugée par son contenu', () => {
  it("une clochette posée puis retirée, un geste annulé : c'est encore la cascade de départ", () => {
    const c = depart()
    expect(estDepart(c)).toBe(true)
    expect(estDepart(lire(JSON.parse(JSON.stringify(ecrire(c)))))).toBe(true)
    const d = c.d[2]
    expect(clochette(c, d.x, d.z)).toBe(true)
    expect(estDepart(c)).toBe(false)
    expect(clochette(c, d.x, d.z)).toBe(true)
    expect(estDepart(c)).toBe(true)
    const h = new Historique()
    h.avant(c)
    expect(gommer(c, c.d[4].x, c.d[4].z)).toBe(1)
    expect(estDepart(c)).toBe(false)
    expect(h.annuler(c)).toBe(true)
    expect(estDepart(c)).toBe(true)
    expect(estDepart(vide())).toBe(false)
  })

  it('ce qui se garde : une table vide pour la cascade de départ, la cascade sinon', () => {
    expect(estVide(aGarder(depart()))).toBe(true)
    const c = depart()
    c.a = []
    expect(aGarder(c)).toBe(c)
  })
})

describe('le domino visé par un toucher', () => {
  /* L'écran vu par une caméra simple : x à droite, la hauteur vers le haut de l'écran
     (y écran = 400 − 70 px par mètre de hauteur − 20 px par mètre de profondeur). */
  const ecran = (x: number, y: number, z: number) => ({ x: 640 + 70 * x, y: 400 - 70 * y + 20 * z })
  const c = vide()
  c.d.push({ x: 0, z: 0, a: 0, c: 0, g: false }, { x: 2, z: 0, a: 0, c: 0, g: true })

  it('touché au milieu de son corps, à son pied ou à son haut : ce domino', () => {
    for (const y of [0.1, DOM.H / 2, DOM.H - 0.05]) expect(dominoVise(c, ecran, ecran(0, y, 0).x + 5, ecran(0, y, 0).y), 'à ' + y).toBe(0)
  })

  it("une clochette se touche jusqu'en haut de sa cloche", () => {
    const haut = ecran(2, DOM.H + 0.3, 0)
    expect(dominoVise(c, ecran, haut.x, haut.y)).toBe(1)
  })

  it('loin de tout domino : aucun', () => {
    const p = ecran(1, 0, 0)
    expect(dominoVise(c, ecran, p.x, p.y + 40)).toBe(-1)
    const au = ecran(0, DOM.H + 0.6, 0)
    expect(dominoVise(c, ecran, au.x, au.y)).toBe(-1)
  })
})
