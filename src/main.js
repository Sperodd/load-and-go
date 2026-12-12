// Entry point: boot, main loop and debug hooks.
import * as THREE from 'three';
import { ctx, DS, DBG } from './core/ctx.js';
import { $, V3, G, STEP } from './core/util.js';
import { save } from './systems/save.js';
import { Snd } from './systems/audio.js';
import { renderer, scene, camera, controls, sky, followSun } from './render/stage.js';
import { tintItem } from './render/itemVisual.js';
import { buildCourse, updateCourse } from './world/course.js';
import { buildTruck, setTruckPose } from './world/truck.js';
import { updateFX } from './world/fx.js';
import { physStep } from './physics/cargoSim.js';
import { syncMesh } from './physics/worlds.js';
import { syncEquip, tool, selectTool, updateTool, useTool } from './equipment/index.js';
import { driveStep, resetDrive } from './game/drive.js';
import { updateGhost, placeGhost, selectType, selectEquip, rotateGhost, ghost, pointer } from './game/loading.js';
import { updateCamera, resetCamLook } from './game/camera.js';
import { tourFocus } from './game/tour.js';
import { goMenu, startContract, depart, showResult, tickArrive } from './game/flow.js';
import { updateFloaters, floater, updateMoney } from './ui/common.js';
import { updateDriveText, drawG } from './ui/driveHud.js';
import { bindInput } from './input.js';
import { initWelcome } from './ui/welcome.js';
import { initTutorial } from './ui/tutorial.js';
import { fillIcons } from './ui/icons.js';

const MAX_STEPS = 16;
let acc = 0, last = performance.now(), hudT = 0;

function simulate(dt) {
  const st = ctx.state;
  if (st !== 'load' && st !== 'drive' && st !== 'arrive') return;
  acc += dt * (st === 'load' ? 1 : ctx.simSpeed);
  let n = 0;
  while (acc >= STEP && n < MAX_STEPS) {
    if (ctx.state === 'load') { ctx.physics.lw.gravity = { x: 0, y: -G, z: 0 }; physStep(STEP, false); }
    else driveStep(STEP);
    acc -= STEP; n++;
    if (ctx.state === 'arrive' && tickArrive(STEP)) break;
  }
  if (n >= MAX_STEPS) acc = 0;
  for (const it of ctx.items) if (it.state === 'loaded' || it.state === 'lost') syncMesh(it);
  syncEquip();
}

/** Damage feedback (floating numbers + tint) is batched every 0.35 s. */
function updateDamageFeedback(dt) {
  for (const it of ctx.items) {
    if (it.pend <= 0) continue;
    it.pendT += dt;
    if (it.pendT > .35) {
      if (it.pend > .01 && !it.broken) { floater(it, `-${Math.max(1, Math.round(it.pend * 100))}%`); tintItem(it); }
      it.pend = 0; it.pendT = 0;
    }
  }
}

function frame(now) { requestAnimationFrame(frame); tick(now); }

/** One simulation + render step (also driven manually by the __lg.frame debug hook). */
function tick(now) {
  let dt = Math.min(.1, (now - last) / 1000); last = now;
  if (ctx.paused) dt = 0;                         // settings open: the world stands still, only the view renders
  else simulate(dt);
  if (ctx.state === 'load' && !ctx.paused) updateGhost();
  if ((ctx.state === 'drive' || ctx.state === 'arrive') && !ctx.paused) {
    updateDamageFeedback(dt);
    hudT += dt; if (hudT > .1) { hudT = 0; updateDriveText(); }
    drawG(); Snd.engine(ctx.state === 'drive', DS.v, DS.aLong);
  }
  if (ctx.truck) followSun(ctx.state === 'tour' ? tourFocus : ctx.truck.group.position);
  if (!ctx.paused) updateCourse(now);
  updateCamera(dt); updateFX(dt); updateFloaters(dt);
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
}

// ---- boot
fillIcons();
bindInput();
buildCourse(0); buildTruck(); resetDrive(); setTruckPose(0);
resetCamLook(ctx.truck.group.position);
$('#loading').classList.add('hide');
updateMoney(); goMenu();
initWelcome(); initTutorial();
requestAnimationFrame(frame);

// ---- debug / test hooks (used for automated balance checks)
window.__lg = {
  ctx, DS, DBG, save, THREE, camera, controls, startContract, depart,
  items: () => ctx.items, get state() { return ctx.state; },
  get truckG() { return ctx.truck.group; }, get cargoRoot() { return ctx.truck.cargoRoot; }, get course() { return ctx.course; }, get lw() { return ctx.physics.lw; },
  setSpeed: v => { ctx.simSpeed = v; },
  sim(sec) {
    let n = Math.round(sec / STEP), peakG = 0, peakV = 0;
    for (let i = 0; i < n && (ctx.state === 'drive' || ctx.state === 'arrive'); i++) {
      driveStep(STEP);
      peakG = Math.max(peakG, Math.hypot(DS.gEff.x, DS.gEff.z) / G); peakV = Math.max(peakV, Math.abs(DS.gEff.y / G + 1));
      if (ctx.state === 'arrive' && tickArrive(STEP)) break;
    }
    for (const it of ctx.items) if (it.state === 'loaded' || it.state === 'lost') syncMesh(it);
    syncEquip();
    return {
      state: ctx.state, s: +DS.s.toFixed(1), peakG: +peakG.toFixed(2), peakV: +peakV.toFixed(2), ev: DBG.ev,
      items: ctx.items.filter(i => i.state !== 'inv').map(i => i.type + ':' + (i.state === 'lost' ? 'LOST' : i.broken ? 'BROKEN' : Math.round(i.damage * 100) + '%') + '/' + Math.round(i.maxLoad || 0)).join(' '),
    };
  },
  pos: () => ctx.items.filter(i => i.body && i.state === 'loaded').map(i => { const t = i.body.translation(); return i.type + '@' + [t.x, t.y, t.z].map(v => v.toFixed(2)).join(','); }),
  settle(sec) { for (let i = 0; i < sec * 60; i++) { ctx.physics.lw.gravity = { x: 0, y: -G, z: 0 }; physStep(STEP, false); } for (const it of ctx.items) syncMesh(it); syncEquip(); },
  place(type, x, z, rots = '') {
    selectType(type);
    for (const r of rots.split(',').filter(Boolean)) rotateGhost(r);
    camera.updateMatrixWorld();
    const v = ctx.truck.cargoRoot.localToWorld(new V3(x, 0, z)).project(camera);
    pointer.ndc.set(v.x, v.y); pointer.onCanvas = true; updateGhost();
    const ok = ghost.ok, why = ghost.why; placeGhost(); return ok ? 'ok' : why;
  },
  /**
   * Use equipment like a player would. Floor tools: equip('divider', x, z, rot).
   * Item tools: equip('strap', item, null, rot) with a loaded item (or its type). Returns 'ok' or the reason.
   */
  equip(id, a, b, rot = 0) {
    selectEquip(id); if (!tool.id) return '재고 없음';
    tool.rot = rot;
    const it = typeof a === 'string' ? ctx.items.find(i => i.type === a && i.state === 'loaded') : a;
    let target;
    if (it && typeof it === 'object') { const t = it.body.translation(); target = new V3(t.x, t.y, t.z); } else target = new V3(a, 0, b);
    camera.updateMatrixWorld();
    const v = ctx.truck.cargoRoot.localToWorld(target).project(camera);
    pointer.ndc.set(v.x, v.y); pointer.onCanvas = true;
    const ray = new THREE.Raycaster(); ray.setFromCamera(pointer.ndc, camera); updateTool(ray, true);
    const plan = tool.plan; if (!plan) { selectTool(null); return '대상 없음'; }
    if (it && plan.item && plan.item !== it) { selectTool(null); return '다른 짐이 가려요'; }
    const why = plan.ok ? 'ok' : plan.why; useTool(); selectEquip(null); return why;
  },
  equipList: () => ctx.equip.map(e => e.id + (e.item ? ':' + e.item.type : '') + (e.maxTension ? '/' + Math.round(e.maxTension) + 'N' : '')),
  showResult,  /** Render one frame synchronously (rAF is paused while the tab is hidden). */
  frame(dt = 1 / 60) { last = performance.now() - dt * 1000; tick(performance.now()); },
  /** Render the 3D view at w×h and POST it as JPEG to a local dev receiver. */
  async shot(name = 'shot.jpg', w = 1280, h = 720, url = 'http://127.0.0.1:8766/') {
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    this.frame();
    const blob = await new Promise(r => renderer.domElement.toBlob(r, 'image/jpeg', .85));
    renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    await fetch(url + name, { method: 'POST', body: blob });
    return name;
  },
};
