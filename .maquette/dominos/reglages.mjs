// Quels réglages font tomber 30 dominos en ligne droite, puis en virage, sans coup de pouce ?
import * as C from 'cannon-es'
const H = 0.92, W = 0.44, T = 0.15
function essai(poses, o) {
  const world = new C.World({ gravity: new C.Vec3(0, -o.g, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  world.solver.iterations = o.it
  const mSol = new C.Material('sol'), mDom = new C.Material('dom')
  const raide = { contactEquationStiffness: o.k, contactEquationRelaxation: o.rel }
  world.addContactMaterial(new C.ContactMaterial(mSol, mDom, { friction: o.fs, restitution: 0, ...raide }))
  world.addContactMaterial(new C.ContactMaterial(mDom, mDom, { friction: o.fd, restitution: 0, ...raide }))
  const sol = new C.Body({ mass: 0, material: mSol }); sol.addShape(new C.Plane()); sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(sol)
  const forme = new C.Box(new C.Vec3(T / 2, H / 2, W / 2))
  const corps = poses.map(p => { const b = new C.Body({ mass: 1, material: mDom }); b.addShape(forme); b.position.set(p.x, H / 2, p.z); b.quaternion.setFromEuler(0, -p.a, 0); world.addBody(b); return b })
  const a = poses[0].a
  corps[0].angularVelocity.set(Math.sin(a) * o.w, 0, -Math.cos(a) * o.w)
  const tombe = b => b.quaternion.vmult(new C.Vec3(0, 1, 0)).y < 0.7
  let k = 0
  for (; k < Math.round(12 / o.dt); k++) { world.step(o.dt); if (corps.every(tombe)) break }
  return `${corps.filter(tombe).length}/${corps.length} en ${(k * o.dt).toFixed(1)} s`
}
const droite = pas => Array.from({ length: 30 }, (_, i) => ({ x: i * pas, z: 0, a: 0 }))
const cercle = (r, pas) => Array.from({ length: 30 }, (_, i) => { const t = i * pas / r; return { x: r * Math.sin(t), z: r - r * Math.cos(t), a: t } })
const base = { g: 22, it: 12, fs: 0.6, fd: 0.12, k: 1e7, rel: 3, w: 4.5, dt: 1 / 120 }
const essais = [
  ['base', {}],
  ['pas de temps 1/240', { dt: 1 / 240 }],
  ['20 itérations, 1/240', { it: 20, dt: 1 / 240 }],
  ['frottement dominos 0', { fd: 0 }],
  ['frottement dominos 0, 1/240', { fd: 0, dt: 1 / 240 }],
  ['raideur 1e8, relaxation 4, 1/240', { k: 1e8, rel: 4, dt: 1 / 240 }],
  ['pesanteur 9,8, 1/240', { g: 9.82, dt: 1 / 240 }],
  ['sol 1, dominos 0,05, 1/240, 20 it', { fs: 1, fd: 0.05, dt: 1 / 240, it: 20 }]
]
const t0 = Date.now()
for (const [nom, o] of essais) {
  const r = { ...base, ...o }
  console.log(`${nom.padEnd(36)} droite 0,5 : ${essai(droite(0.5), r).padEnd(16)} droite 0,42 : ${essai(droite(0.42), r).padEnd(16)} virage r 2 : ${essai(cercle(2, 0.45), r)}  [${Math.round((Date.now() - t0) / 1000)} s]`)
}
