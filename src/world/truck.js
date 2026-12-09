// Truck model (cab, bed, rails, wheels) and its pose along the road.
import * as THREE from 'three';
import { ctx, DS } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { TRUCKS, RAIL } from '../data/progression.js';
import { save } from '../systems/save.js';
import { scene } from '../render/stage.js';
import { mat, getTex, disposeObj } from '../render/textures.js';
import { roadSample, LANE } from './roadFrame.js';

export function buildTruck() {
  const T = { ...TRUCKS[save.upg.truck] };
  T.railH = RAIL[save.upg.rail];
  T.cabRear = T.wb / 2 - .6; T.bedZ = T.cabRear - .1 - T.l / 2;
  if (ctx.truck) { scene.remove(ctx.truck.group); disposeObj(ctx.truck.group); }
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);

  const orange = mat(0xff8a1f, .42, .15), dark = mat(0x24272e, .8), chrome = mat(0xd2d8de, .25, .85), glass = mat(0x1a2638, .08, .7);
  const lightM = mat(0xfff7dd, .3, 0, 0xfff2c0), amber = mat(0xffa21f, .3, 0, 0xff8a00), railM = mat(0xe3e6ea, .5, .4), redL = mat(0xff3030, .4, 0, 0xaa0000);
  const box = (w, h, d, m, x, y, z, par = body) => {
    const ms = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); ms.position.set(x, y, z);
    ms.castShadow = ms.receiveShadow = true; par.add(ms); return ms;
  };
  const hw = T.w / 2, frontZ = T.cabRear + T.cabLen, rearZ = T.bedZ - T.l / 2;

  // chassis + cab
  box(1.0, .22, frontZ - rearZ + .1, dark, 0, T.wheelR + .05, (frontZ + rearZ) / 2);
  const cabBot = T.wheelR * .9, cabTop = T.bedY + 1.25, cabH = cabTop - cabBot, cz = T.cabRear + T.cabLen / 2;
  box(T.w + .1, cabH * .55, T.cabLen, orange, 0, cabBot + cabH * .275, cz);
  box(T.w + .02, cabH * .45, T.cabLen * .85, orange, 0, cabBot + cabH * .775, cz - T.cabLen * .075);
  box(T.w - .16, cabH * .34, .04, glass, 0, cabBot + cabH * .78, cz + T.cabLen * .35 + .01);
  for (const sd of [1, -1]) {
    box(.04, cabH * .28, T.cabLen * .42, glass, sd * (T.w / 2 + .02), cabBot + cabH * .79, cz + T.cabLen * .08);
    box(.3, .16, .05, lightM, sd * (hw - .22), cabBot + cabH * .33, cz + T.cabLen / 2 + .02);
    box(.05, .32, .14, dark, sd * (hw + .3), cabBot + cabH * .7, cz + T.cabLen * .3);
    box(.3, .04, .04, dark, sd * (hw + .15), cabBot + cabH * .75, cz + T.cabLen * .3);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(T.cabLen * .62, T.cabLen * .31), new THREE.MeshStandardMaterial({ map: getTex('logo'), roughness: .5, transparent: true }));
    logo.position.set(sd * (T.w / 2 + .052), cabBot + cabH * .3, cz - .05); logo.rotation.y = sd * Math.PI / 2; body.add(logo);
    box(.5, .08, 1.0, dark, sd * (hw - .12), T.wheelR * 2 + .1, -T.wb / 2);
  }
  box(T.w * .55, cabH * .2, .04, dark, 0, cabBot + cabH * .32, cz + T.cabLen / 2 + .02);
  box(T.w + .2, .18, .22, chrome, 0, cabBot + .04, cz + T.cabLen / 2 + .08);
  box(.7, .1, .18, amber, 0, cabTop + .05, cz);

  // bed (cargoRoot = local frame of the cargo physics world)
  const cargoRoot = new THREE.Group(); cargoRoot.position.set(0, T.bedY, T.bedZ); body.add(cargoRoot);
  const woodT = getTex('wood').clone(); woodT.needsUpdate = true; woodT.repeat.set(T.w / 1.2, T.l / 1.2);
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(T.w + .1, .12, T.l + .1), new THREE.MeshStandardMaterial({ map: woodT, roughness: .85 }));
  bedFloor.position.y = -.06; bedFloor.receiveShadow = true; bedFloor.castShadow = true; cargoRoot.add(bedFloor);
  const sub = T.bedY - .12 - (T.wheelR + .16);
  if (sub > .02) box(T.w - .2, sub, T.l - .2, dark, 0, -.12 - sub / 2, 0, cargoRoot);
  const rh = T.railH;
  for (const sd of [1, -1]) {
    box(.06, rh, T.l + .1, railM, sd * (hw + .03), rh / 2, 0, cargoRoot);
    for (let k = 1; k < 4; k++) box(.075, .03, T.l + .1, dark, sd * (hw + .03), rh * k / 4, 0, cargoRoot);
    for (const ez of [1, -1]) box(.1, rh + .06, .1, dark, sd * (hw + .03), (rh + .06) / 2, ez * (T.l / 2 + .03), cargoRoot);
    box(.25, .12, .05, redL, sd * (hw - .2), -.25, -(T.l / 2 + .08), cargoRoot);
  }
  box(T.w + .12, rh, .06, railM, 0, rh / 2, -(T.l / 2 + .03), cargoRoot);
  box(T.w + .12, 1.4, .06, railM, 0, .7, T.l / 2 + .03, cargoRoot);
  for (let k = 1; k < 6; k++) box(T.w + .14, .035, .075, dark, 0, 1.4 * k / 6, T.l / 2 + .03, cargoRoot);

  // wheels
  const wheels = [];
  const tg = new THREE.CylinderGeometry(T.wheelR, T.wheelR, .3, 22); tg.rotateZ(Math.PI / 2);
  const rg = new THREE.CylinderGeometry(T.wheelR * .55, T.wheelR * .55, .32, 10); rg.rotateZ(Math.PI / 2);
  const tireM = mat(0x1d1d20, .9), rimM = mat(0xb9c0c8, .35, .8);
  for (const [z, dual] of [[T.wb / 2, false], [-T.wb / 2, true]]) for (const sd of [1, -1]) {
    const wg = new THREE.Group(); const t = new THREE.Mesh(tg, tireM); const r = new THREE.Mesh(rg, rimM);
    if (dual) { t.scale.x = 1.6; r.scale.x = 1.55; }
    t.castShadow = true; wg.add(t, r); wg.position.set(sd * (hw - .1), T.wheelR, z); group.add(wg); wheels.push(wg);
  }

  // load-volume wireframe (height limit guide)
  const loadVol = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(T.w, T.maxH, T.l)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .45 }));
  loadVol.position.y = T.maxH / 2; cargoRoot.add(loadVol);

  scene.add(group);
  ctx.truck = { spec: T, group, body, cargoRoot, bedFloor, loadVol, wheels };
  return ctx.truck;
}

const _mb = new THREE.Matrix4();
/** Place the truck at arc length s, applying suspension heave / pitch / roll. */
export function setTruckPose(s) {
  const { group, body } = ctx.truck;
  const { p, t } = roadSample(s); const fwd = t.clone().normalize();
  const left = new V3(0, 1, 0).cross(fwd).normalize(); const up = fwd.clone().cross(left).normalize();
  _mb.makeBasis(left, up, fwd); DS.quat.setFromRotationMatrix(_mb); p.addScaledVector(left, -LANE); DS.pos.copy(p);
  group.position.copy(p); group.quaternion.copy(DS.quat);
  body.position.y = DS.heave; body.rotation.set(-DS.pitch, 0, DS.roll);
  group.updateMatrixWorld(true);
}
