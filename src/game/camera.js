// Camera behaviour per game state, plus the four driving camera modes.
import { ctx, DS } from '../core/ctx.js';
import { V3 } from '../core/util.js';
import { camera, controls } from '../render/stage.js';
import { frameAt } from '../world/roadFrame.js';

export const CAM_NAMES = ['🎥 추적 시점', '🎥 측면 시점', '🎥 적재함 시점', '🎥 영화 시점'];
const camLook = new V3();
let cin = null, menuAng = 0;

export function resetCamLook(p) { camLook.copy(p); }
export function cycleCam() { ctx.camMode = (ctx.camMode + 1) % CAM_NAMES.length; cin = null; return CAM_NAMES[ctx.camMode]; }

export function updateCamera(dt) {
  const st = ctx.state, truck = ctx.truck;
  if (st === 'load') { controls.update(); return; }
  const P = truck.group.position;
  if (st === 'menu') {
    menuAng += dt * .12; const r = 13;
    camera.position.set(P.x + Math.cos(menuAng) * r, P.y + 4.5, P.z + Math.sin(menuAng) * r);
    camLook.lerp(P.clone().add(new V3(0, 1.5, 0)), 1 - Math.exp(-dt * 3)); camera.lookAt(camLook); return;
  }
  if (st === 'result') {
    menuAng += dt * .1;
    camera.position.lerp(new V3(P.x + Math.cos(menuAng) * 9, P.y + 6, P.z + Math.sin(menuAng) * 9), 1 - Math.exp(-dt * 2));
    camLook.lerp(P, 1 - Math.exp(-dt * 3)); camera.lookAt(camLook); return;
  }
  const q = DS.quat, T = truck.spec;
  const L = v => v.applyQuaternion(q).add(P);
  let want, look;
  const mode = ctx.camMode;
  if (mode === 0) { want = L(new V3(3.2, 4.8, -11.5)); look = L(new V3(0, 1.5, 1)); }
  else if (mode === 1) { want = L(new V3(9.5, 2.8, T.bedZ)); look = L(new V3(0, 1.4, T.bedZ)); }
  else if (mode === 2) { want = L(new V3(.01, 8.5, T.bedZ - 4.2)); look = L(new V3(0, T.bedY, T.bedZ)); }
  else {
    // cinematic: fixed roadside shots that leapfrog ahead of the truck
    if (!cin || DS.s > cin.s + 12 || DS.finished && !cin.fin) {
      const s2 = Math.min(ctx.course.L + 8, DS.s + 40), f = frameAt(s2), sd = cin?.sd ? -cin.sd : 1;
      cin = { s: s2, sd, fin: DS.finished, pos: f.p.clone().addScaledVector(f.left, sd * 9).add(new V3(0, 2.2, 0)) };
      camera.position.copy(cin.pos);
    }
    camera.position.copy(cin.pos); camLook.lerp(P.clone().add(new V3(0, 1.4, 0)), 1 - Math.exp(-dt * 8)); camera.lookAt(camLook); return;
  }
  camera.position.lerp(want, 1 - Math.exp(-dt * 4)); camLook.lerp(look, 1 - Math.exp(-dt * 7)); camera.lookAt(camLook);
}
