// One physics step of the cargo: body forces (pitch/roll, wind), contact
// damage from force events, and fall-off detection.
import { ctx, DS, DBG } from '../core/ctx.js';
import { Q, noise1 } from '../core/util.js';
import { emit } from '../core/events.js';
import { WRAP } from '../data/progression.js';
import { save } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { aabbHalf, dropToWorld, removeLocal } from './worlds.js';

const AIR_DENSITY = 1.2, DRAG_COEF = 1.15;

/** Crosswind at arc length s and time t, or null outside wind zones. */
export function windAt(s, t) {
  for (const w of ctx.course.windS) if (s > w[0] && s < w[1]) {
    const e = Math.min(1, (s - w[0]) / 15, (w[1] - s) / 15);
    const gust = .62 + .3 * Math.sin(t * 1.3) + .35 * noise1(t * 1.1, 4);
    return { v: w[2] * e * Math.max(.15, gust), dir: w[3] };
  }
  return null;
}

let lastThud = 0;

export function physStep(dt, driving) {
  const T = ctx.truck.spec, P = ctx.physics, items = ctx.items;
  const wind = driving ? windAt(DS.s, DS.t) : null; DS.wind = wind ? wind.v : 0; DS.windDir = wind ? wind.dir : 0;

  // body forces
  for (const it of items) {
    if (it.state !== 'loaded') continue; const b = it.body; b.resetForces(true);
    if (!driving) continue;
    const m = b.mass(), t = b.translation();
    const zt = t.z + T.bedZ; const fy = -m * (DS.pitchA * zt + DS.rollA * t.x);
    b.addForce({ x: 0, y: fy, z: 0 }, true);
    if (wind) {
      // only the part sticking out above the side rail catches the wind
      const r = b.rotation(), h = aabbHalf(new Q(r.x, r.y, r.z, r.w), it.def.size);
      const bot = Math.max(t.y - h.y, T.railH), top = t.y + h.y, eh = top - bot;
      if (eh > 0) {
        const F = .5 * AIR_DENSITY * wind.v * wind.v * DRAG_COEF * eh * 2 * h.z; DBG.wind[it.type] = Math.round(F);
        b.addForceAtPoint({ x: F * wind.dir, y: 0, z: 0 }, { x: t.x, y: (bot + top) / 2, z: t.z }, true);
      }
    }
  }
  P.lw.step(P.eq);

  // contact damage: sum force per pair of bodies
  const pairs = new Map();
  P.eq.drainContactForceEvents(e => {
    const a = P.colOwner.get(e.collider1()) || null, b = P.colOwner.get(e.collider2()) || null; if (!a && !b) return;
    const ka = a ? a.id : -1, kb = b ? b.id : -1, key = ka < kb ? ka + '_' + kb : kb + '_' + ka;
    const p = pairs.get(key), f = e.totalForceMagnitude() * P.solverIt;
    if (p) p.f += f; else pairs.set(key, { a, b, f });
  });
  DBG.pairs = [...pairs.values()].map(p => [p.a?.type || 'bed', p.b?.type || 'bed', Math.round(p.f)]);
  if (driving) {
    const gm = DS.gEff.length();
    for (const p of pairs.values()) {
      if (p.a && p.b) { hurt(p.a, p.f, dt); hurt(p.b, p.f, dt); }
      else { const it = p.a || p.b; hurt(it, p.f - it.def.mass * gm, dt); } // bed contact: subtract own weight
    }
  }

  // fall-off check
  for (const it of items) {
    if (it.state !== 'loaded') continue; const t = it.body.translation();
    if (t.y < -.7 || Math.abs(t.x) > T.w / 2 + 1.5 || Math.abs(t.z) > T.l / 2 + 3) {
      if (driving) dropToWorld(it);
      else { removeLocal(it); it.state = 'inv'; emit('item:unloaded', it); }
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
