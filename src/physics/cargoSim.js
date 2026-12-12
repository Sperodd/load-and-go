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
import { equipStep, equipDown, detachItem } from '../equipment/index.js';
import { sloshForce } from './slosh.js';

let lastThud = 0;

/**
 * Force (N) of a contact event. Rapier's total also counts the last impulse of contact points that
 * have since lifted off (the raised edge of a tilted item): they press on nothing, so take them out.
 */
function liveForce(e, dt) {
  const lw = ctx.physics.lw, near = lw.integrationParameters.predictionDistance ?? .002;   // points farther apart are not solved
  let stale = 0;
  lw.contactPair(lw.getCollider(e.collider1()), lw.getCollider(e.collider2()), m => {
    for (let i = 0; i < m.numContacts(); i++) if (m.contactDist(i) > near) stale += m.contactImpulse(i);
  });
  return Math.max(0, e.totalForceMagnitude() - stale / dt) * ctx.physics.solverIt;
}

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
    const p = pairs.get(key), f = liveForce(e, dt);
    const up = Math.abs(e.maxForceDirection().y) > .7;   // mostly vertical push: one rests on the other
    if (p) { p.f += f; p.up ||= up; } else pairs.set(key, { a, b, f, up });
  });
  DBG.pairs = [...pairs.values()].map(p => [p.a?.type || 'bed', p.b?.type || 'bed', Math.round(p.f)]);
  if (driving) {
    const gm = DS.gEff.length(); markStrapLoad(pairs.values());
    for (const p of pairs.values()) {
      if (p.a && p.b) {
        // stacked: the upper item's bottom carries its own weight too, but only what lies on top of it
        // squeezes it (as with the bed below), so it is not charged for its own weight
        const f = p.f - (p.strap || 0), top = p.up ? upper(p) : null;
        hurt(p.a, p.a === top ? f - p.a.def.mass * gm : f, dt);
        hurt(p.b, p.b === top ? f - p.b.def.mass * gm : f, dt);
      }
      else { const it = p.a || p.b; hurt(it, p.f - (p.strap || 0) - it.def.mass * gm, dt); } // bed contact: subtract own weight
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

const upper = p => p.a.body.translation().y > p.b.body.translation().y ? p.a : p.b;

/**
 * Straps hold cargo, they do not crush it: set `strap` on every pair to the part of its force that is
 * strap tension. The pull enters at the strapped item and runs down the stack to the bed, shared
 * between the supports of each item in proportion to what they carry.
 */
function markStrapLoad(pairs) {
  const pull = new Map(), supports = new Map();
  for (const e of ctx.equip) if (e.down && e.item) pull.set(e.item, equipDown(e.item));
  if (!pull.size) return;
  for (const p of pairs) {
    const it = !p.a || !p.b ? p.a || p.b : p.up ? upper(p) : null;
    if (it) { if (!supports.has(it)) supports.set(it, []); supports.get(it).push(p); }
  }
  for (const it of [...supports.keys()].sort((a, b) => b.body.translation().y - a.body.translation().y)) {
    const f = pull.get(it), under = supports.get(it); if (!f) continue;
    const total = under.reduce((sum, p) => sum + p.f, 0); if (!total) continue;
    for (const p of under) {
      p.strap = Math.min(p.f, f * p.f / total);
      const low = p.a === it ? p.b : p.a; if (low) pull.set(low, (pull.get(low) || 0) + p.strap);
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
