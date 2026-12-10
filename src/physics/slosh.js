// Liquid slosh for cargo with `slosh: { share, freq, damp }` (drums, water tanks,
// fish tanks). The rigid body already carries the liquid's mass as if it were
// solid. The liquid is modelled as a mass on a spring inside the container: its
// offset r (bed frame, horizontal) is driven by the effective gravity (the
// truck's motion; the container is taken as moving with the bed — using its own
// jittery contact velocity would feed the slosh force back into itself),
//     r'' = g_eff − ω²·r − 2ζω·r'
// and the difference to the rigid model is the force −m_liquid·r'', applied at
// the liquid's height. So after a stop the liquid surges, slams forward, and
// keeps rocking the container for a few seconds.
import { DS } from '../core/ctx.js';
import { V3, Q } from '../core/util.js';

const UP = .15;     // the liquid's centre sits this far above the body centre (m)
const SLAM = 30;    // cap on r'' (m/s²) when the liquid hits the wall

/** Per physics step while driving, before the world step. */
export function sloshForce(it, b, dt) {
  const L = it.def.slosh, st = it.slosh ??= { x: 0, z: 0, vx: 0, vz: 0 };
  const w = 2 * Math.PI * L.freq, z = L.damp, lim = Math.min(it.def.size.x, it.def.size.z) * .45;
  const vx0 = st.vx, vz0 = st.vz;
  st.vx += (DS.gEff.x - w * w * st.x - 2 * z * w * st.vx) * dt;
  st.vz += (DS.gEff.z - w * w * st.z - 2 * z * w * st.vz) * dt;
  st.x += st.vx * dt; st.z += st.vz * dt;
  // the liquid hits the wall: it stops that way at once, a short hard slam
  if (Math.abs(st.x) > lim) { st.x = Math.sign(st.x) * lim; st.vx = 0; }
  if (Math.abs(st.z) > lim) { st.z = Math.sign(st.z) * lim; st.vz = 0; }
  const cap = a => Math.max(-SLAM, Math.min(SLAM, a));
  const rx = cap((st.vx - vx0) / dt), rz = cap((st.vz - vz0) / dt);   // the liquid's acceleration relative to the container, r''
  const m = it.def.mass * L.share, t = b.translation();
  b.addForceAtPoint({ x: -m * rx, y: 0, z: -m * rz }, { x: t.x, y: t.y + UP, z: t.z }, true);
  // tilt the drawn liquid surface (fish tank water) towards where the liquid piled up
  const lq = it.mesh?.userData.liquid;
  if (lq) {
    const r = b.rotation(), loc = new V3(st.x, 0, st.z).applyQuaternion(new Q(r.x, r.y, r.z, r.w).invert());
    lq.rotation.set(Math.atan(loc.z * 1.5), 0, -Math.atan(loc.x * 1.5));
  }
}
