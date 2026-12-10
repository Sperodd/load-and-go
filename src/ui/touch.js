// Touch controls for phones and tablets (body.touch, see systems/graphics.js IS_TOUCH).
//   loading screen, one finger on the 3D view:
//     drag   → the held item's preview follows the finger; lifting the finger puts it down
//     tap    → the preview stays where you tapped; ✔ 여기에 놓기 puts it down, ✕ 취소 lets go of it
//     long press (0.55 s) on a loaded item or tool → back to the list (the right-click of the PC)
//   two fingers: orbit the camera (move) and zoom (pinch) — OrbitControls' DOLLY_ROTATE
//   on-screen buttons rotate / tilt the held item (Q E R F on a keyboard)
//   the item list is a drawer along the bottom edge that folds away (#invToggle)
import * as THREE from 'three';
import { ctx } from '../core/ctx.js';
import { on } from '../core/events.js';
import { $ } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { IS_TOUCH } from '../systems/graphics.js';
import { getPref, setPref } from '../systems/save.js';
import { canvas, controls } from '../render/stage.js';
import { pointer, placeGhost, pickBack, rotateGhost, selectType, selectEquip, ghost, updateGhost } from '../game/loading.js';
import { tool } from '../equipment/index.js';

const MOVE = 10, LONG = 550;   // px a finger may wander and still be a tap; ms for a long press
const fingers = new Map();     // active touch pointers on the canvas
let g = null;                  // the current one-finger gesture

const holding = () => !!(ghost.type || tool.id);
const active = () => ctx.state === 'load' && !ctx.paused;

export function initTouch() {
  if (!IS_TOUCH) return;
  document.body.classList.add('touch');
  // one finger is ours (placing items); two fingers orbit + pinch-zoom the camera
  controls.touches = { ONE: -1, TWO: THREE.TOUCH.DOLLY_ROTATE };
  addEventListener('gesturestart', e => e.preventDefault());   // iOS page pinch-zoom

  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    fingers.set(e.pointerId, true);
    if (fingers.size > 1) { cancel(true); return; }   // second finger: a camera gesture, not a placement
    if (!active()) return;
    g = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, done: false, timer: 0 };
    aim(e); hideOk();
    g.timer = setTimeout(longPress, LONG);
    ring(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch' || !g || e.pointerId !== g.id || g.done) return;
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > MOVE) { g.moved = true; clearTimeout(g.timer); ring(); }
    aim(e);
  });
  const up = e => {
    if (e.pointerType !== 'touch') return;
    fingers.delete(e.pointerId);
    if (!g || e.pointerId !== g.id) return;
    clearTimeout(g.timer); ring();
    const it = g; g = null;
    if (it.done || !active()) return;
    if (!holding()) { pointer.onCanvas = false; return; }
    if (it.moved && e.type === 'pointerup') { placeGhost(); pointer.onCanvas = false; }   // drag and release: put it down
    else if (e.type === 'pointerup') showOk();                                           // tap: keep the preview, confirm with ✔
    else pointer.onCanvas = false;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  on('load:changed', () => { if (!holding()) hideOk(); });   // item placed / let go / list emptied

  // on-screen rotation pad and the confirm / cancel pair
  for (const b of document.querySelectorAll('#touchRot [data-rot]'))
    b.addEventListener('click', () => { if (!active()) return; rotateGhost(b.dataset.rot); Snd.play('impactGeneric_light', .6); });
  $('#tPlace').onclick = () => { if (!active()) return; placeGhost(); hideOk(); pointer.onCanvas = false; };
  $('#tCancel').onclick = () => { Snd.click(); hideOk(); pointer.onCanvas = false; if (ghost.type) selectType(null); else selectEquip(null); };

  // the item drawer folds down to its handle; remembered between visits
  const inv = $('#inv'), tg = $('#invToggle');
  const fold = c => { inv.classList.toggle('folded', c); tg.setAttribute('aria-expanded', String(!c)); };
  fold(getPref('drawer.folded', false));
  new ResizeObserver(() => document.documentElement.style.setProperty('--drawerH', inv.offsetHeight + 'px')).observe(inv);   // ✔ sits above it
  tg.onclick = () => { Snd.click(); const c = !inv.classList.contains('folded'); fold(c); setPref('drawer.folded', c); };
}

/** Point the placement ray at a finger. */
function aim(e) {
  pointer.ndc.x = e.clientX / innerWidth * 2 - 1; pointer.ndc.y = -(e.clientY / innerHeight) * 2 + 1; pointer.onCanvas = true;
  updateGhost();   // now, not next frame: lifting the finger places it exactly where the preview was
}

function longPress() {
  if (!g || g.moved || fingers.size > 1 || !active()) return;
  g.done = true; ring();
  pickBack(); navigator.vibrate?.(25);
  pointer.onCanvas = false;
}

/** A second finger or a state change: drop the gesture without placing anything. */
function cancel(hide) {
  if (g) { clearTimeout(g.timer); g.done = true; }
  ring(); hideOk();
  if (hide) pointer.onCanvas = false;
}

function showOk() { $('#touchOk').classList.remove('hide'); }
export function hideOk() { $('#touchOk').classList.add('hide'); }

/** The filling ring under a finger while a long press builds up (no args: hide). */
function ring(x, y) {
  const r = $('#lpRing');
  if (x == null) { r.classList.add('hide'); return; }
  r.style.left = x + 'px'; r.style.top = y + 'px';
  r.classList.remove('hide'); r.style.animation = 'none'; void r.offsetWidth; r.style.animation = '';
}
