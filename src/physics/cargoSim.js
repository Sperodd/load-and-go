// One physics step of the cargo: body forces (pitch/roll, mechanics such as
// wind, equipment such as straps and pallet springs), contact damage from force
// events, and fall-off detection.
import { ctx, DS, DBG } from '../core/ctx.js';
import { emit } from '../core/events.js';
import { WRAP } from '../data/progression.js';
import { save } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { dropToWorld, removeLocal } from './worlds.js';
import { cargoPre, cargoForce } from '../mechanics/index.js';
import { equipStep, detachItem } from '../equipment/index.js';
import { sloshForce } from './slosh.js';

let lastThud = 0;

export function physStep(dt, driving) {
  const T = ctx.truck.spec, P = ctx.physics, items = ctx.items;
  DS.wind = 0; DS.windDir = 0;
  if (driving) cargoPre(ctx.course, DS.s, DS.t);

  // body forces
  for (const it of items) {
    if (it.state !== 'loaded') continue; const b = it.body; b.resetForces(true); b.resetTorques(true);
    if (!driving) continue;
    const m = b.mass(), t = b.translation();
    const zt = t.z + T.bedZ; const fy = -m * (DS.pitchA * zt + DS.rollA * t.x);
    b.addForce({ x: 0, y: fy, z: 0 }, true);
    cargoForce(ctx.course, it, b, T);
    if (it.def.slosh) sloshForce(it, b, dt);
  }
  equipStep(dt, driving);   // straps pull, pallet springs push (also while loading)
  P.lw.step(P.eq);

  // contact damage: sum force per pair of bodies
  const pairs = new Map();
  P.eq.drainContactForceEvents(e => {
    const a = P.colOwner.get(e.collider1()) || null, b = P.colOwner.get(e.collider2()) || null; if (!a && !b) return;
    const ka = a ? a.id : -1, kb = b ? b.id : -1, key = ka < kb ? ka + '_' + kb : kb + '_' + ka;
    const p = pairs.get(key), f = e.totalForceMagnitude() * P.solverIt;
    const up = Math.abs(e.maxForceDirection().y) > .7;   // mostly vertical push: one rests on the other
    if (p) { p.f += f; p.up ||= up; } else pairs.set(key, { a, b, f, up });
  });
  DBG.pairs = [...pairs.values()].map(p => [p.a?.type || 'bed', p.b?.type || 'bed', Math.round(p.f)]);
  if (driving) {
    const gm = DS.gEff.length();
    for (const p of pairs.values()) {
      if (p.a && p.b) {
        // stacked: the upper item's bottom carries its own weight too, but only what lies on top of it
        // squeezes it (as with the bed below), so it is not charged for its own weight
        const top = p.up ? (p.a.body.translation().y > p.b.body.translation().y ? p.a : p.b) : null;
        hurt(p.a, p.a === top ? p.f - p.a.def.mass * gm : p.f, dt);
        hurt(p.b, p.b === top ? p.f - p.b.def.mass * gm : p.f, dt);
      }
      else { const it = p.a || p.b; hurt(it, p.f - it.def.mass * gm, dt); } // bed contact: subtract own weight
    }
  }

  // fall-off check
  for (const it of items) {
    if (it.state !== 'loaded') continue; const t = it.body.translation();
    if (t.y < -.7 || Math.abs(t.x) > T.w / 2 + 1.5 || Math.abs(t.z) > T.l / 2 + 3) {
      if (driving) { it.state = 'lost'; detachItem(it); dropToWorld(it); }
      else { detachItem(it); removeLocal(it); it.state = 'inv'; emit('item:unloaded', it); }
    }
  }
}

function hurt(it, load, dt) {
  if (it.state !== 'loaded' || it.broken) return;
  const S = it.def.str * WRAP[save.upg.wrap]; const over = (load - S) / S;
  it.maxLoad = Math.max(it.maxLoad || 0, load); DBG.ev++;
  if (over <= 0) return;
  const d = Math.min(.3, Math.pow(over, 1.5) * dt * .6);
  it.damage += d; it.pend += d;
  const now = performance.now();
  if (over > 1.2 && now - lastThud > 90) { lastThud = now; Snd.play(it.def.snd.hit, .35 + .65 * Math.min(1, over / 5)); }
  if (it.damage >= 1) { it.damage = 1; it.broken = true; emit('item:broken', it); }
}
