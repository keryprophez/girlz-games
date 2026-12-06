// @version 2026-12-05 16:36
// Les baguettes du Mikado en « gélules » pour cannon-es : le contact boîte
// contre boîte (convexConvex) frémit sans fin sur des boîtes fines (deux
// baguettes croisées : jusqu'à 11 rad/s après 3 s). On garde cannon-es (corps,
// solveur, sommeil, contraintes) et on remplace seulement le calcul des
// contacts des boîtes : chaque Box(h + R, R, R) est un segment de demi-longueur
// h, épaissi de R.
import * as CANNON from 'cannon-es'

const A0 = new CANNON.Vec3(), A1 = new CANNON.Vec3(), B0 = new CANNON.Vec3(), B1 = new CANNON.Vec3()
const AX = new CANNON.Vec3(), N = new CANNON.Vec3(), PA = new CANNON.Vec3(), PB = new CANNON.Vec3(), TMP = new CANNON.Vec3()

/** Les deux bouts du segment d'une boîte-baguette (le long de son X local). */
function seg(shape, x, q, p0, p1) {
  const h = shape.halfExtents.x - shape.halfExtents.y
  AX.set(h, 0, 0)
  q.vmult(AX, AX)
  x.vsub(AX, p0); x.vadd(AX, p1)
}

/** Les points les plus proches de deux segments (Ericson 5.1.9) → s, t dans [0, 1]. */
export function closestST(p1, q1, p2, q2) {
  const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z
  const d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z
  const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z
  const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z
  const f = d2x * rx + d2y * ry + d2z * rz, c = d1x * rx + d1y * ry + d1z * rz
  const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b
  let s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0
  let t = (b * s + f) / e
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)) } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)) }
  return [s, t]
}

function lerpTo(p, q, s, out) { out.set(p.x + (q.x - p.x) * s, p.y + (q.y - p.y) * s, p.z + (q.z - p.z) * s); return out }

export function capsules(world) {
  const np = world.narrowphase
  // Une baguette ne roule pas sur elle-même : sa rotation autour de son axe
  // est retirée à chaque pas (une gélule roulerait sans fin, et son inertie
  // autour de l'axe est minuscule)
  const ax = new CANNON.Vec3()
  world.addEventListener('postStep', () => {
    for (const b of world.bodies) {
      if (b.sleepState === CANNON.Body.SLEEPING || b.type !== CANNON.Body.DYNAMIC || b.shapes[0]?.type !== CANNON.Shape.types.BOX) continue
      ax.set(1, 0, 0); b.quaternion.vmult(ax, ax)
      const w = b.angularVelocity, k = w.dot(ax)
      w.x -= k * ax.x; w.y -= k * ax.y; w.z -= k * ax.z
    }
  })
  /** Un contact entre deux points (un sur chaque gélule), s'ils se touchent. */
  const touch = (np, si, sj, bi, bj, rsi, rsj, pa, pb, justTest) => {
    const R = si.halfExtents.y + sj.halfExtents.y
    pb.vsub(pa, N)
    const d = N.length()
    if (d >= R) return false
    if (justTest) return true
    if (d > 1e-9) N.scale(1 / d, N)
    else N.set(0, 1, 0)
    const c = np.createContactEquation(bi, bj, si, sj, rsi, rsj)
    c.ni.copy(N)
    N.scale(si.halfExtents.y, TMP); pa.vadd(TMP, c.ri); c.ri.vsub(bi.position, c.ri)
    N.scale(-sj.halfExtents.y, TMP); pb.vadd(TMP, c.rj); c.rj.vsub(bj.position, c.rj)
    np.result.push(c)
    np.createFrictionEquationsFromContact(c, np.frictionResult)
    return true
  }
  np.boxBox = function (si, sj, xi, xj, qi, qj, bi, bj, rsi, rsj, justTest) {
    seg(si, xi, qi, A0, A1); seg(sj, xj, qj, B0, B1)
    // Presque parallèles : deux contacts, aux bouts de la partie commune
    const ux = A1.x - A0.x, uy = A1.y - A0.y, uz = A1.z - A0.z, vx = B1.x - B0.x, vy = B1.y - B0.y, vz = B1.z - B0.z
    const cos = Math.abs(ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz))
    if (cos > 0.985) {
      let hit = false
      for (const [P, Q, O0, O1, flip] of [[B0, null, A0, A1, true], [B1, null, A0, A1, true], [A0, null, B0, B1, false], [A1, null, B0, B1, false]]) {
        void Q
        const [, t] = closestST(P, P, O0, O1)
        lerpTo(O0, O1, t, TMP)
        // Un bout qui dépasse la partie commune ne compte pas
        if (t <= 0 || t >= 1) continue
        const pa = flip ? TMP.clone() : P.clone(), pb = flip ? P.clone() : TMP.clone()
        if (touch(this, si, sj, bi, bj, rsi, rsj, pa, pb, justTest)) { hit = true; if (justTest) return true }
      }
      if (hit) return true
    }
    const [s, t] = closestST(A0, A1, B0, B1)
    lerpTo(A0, A1, s, PA); lerpTo(B0, B1, t, PB)
    return touch(this, si, sj, bi, bj, rsi, rsj, PA, PB, justTest)
  }
  np.planeBox = function (si, sj, xi, xj, qi, qj, bi, bj, rsi, rsj, justTest) {
    // si : la table (plan), sj : la baguette
    const n = N; n.set(0, 0, 1); qi.vmult(n, n)
    seg(sj, xj, qj, B0, B1)
    const R = sj.halfExtents.y
    let hit = false
    for (const e of [B0, B1]) {
      e.vsub(xi, TMP)
      const dd = n.dot(TMP) - R
      if (dd >= 0) continue
      if (justTest) return true
      hit = true
      const c = this.createContactEquation(bi, bj, si, sj, rsi, rsj)
      c.ni.copy(n)
      // Le point du plan sous le bout, et le bas de la gélule
      n.scale(n.dot(TMP), c.ri); TMP.vsub(c.ri, c.ri); c.ri.vadd(xi, c.ri); c.ri.vsub(bi.position, c.ri)
      n.scale(-R, c.rj); c.rj.vadd(e, c.rj); c.rj.vsub(bj.position, c.rj)
      this.result.push(c)
      this.createFrictionEquationsFromContact(c, this.frictionResult)
    }
    return hit
  }
}
