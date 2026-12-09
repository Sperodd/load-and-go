// Pointer / keyboard / button bindings.
import { ctx } from './core/ctx.js';
import { $ } from './core/util.js';
import { Snd } from './systems/audio.js';
import { canvas } from './render/stage.js';
import { pointer, placeGhost, pickBack, selectType, rotateGhost, unloadAll } from './game/loading.js';
import { cycleCam } from './game/camera.js';
import { depart, goMenu, goGarage, unloadToMenu, cycleSimSpeed } from './game/flow.js';
import { initDocks, toggleVisibleDock } from './ui/dock.js';

function camCycle() { $('#btnCam').textContent = cycleCam(); Snd.click(); }

export function bindInput() {
  initDocks();
  let downPos = null, downBtn = -1;
  canvas.addEventListener('pointermove', e => {
    pointer.ndc.x = e.clientX / innerWidth * 2 - 1; pointer.ndc.y = -(e.clientY / innerHeight) * 2 + 1; pointer.onCanvas = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.onCanvas = false; });
  canvas.addEventListener('pointerdown', e => { downPos = [e.clientX, e.clientY]; downBtn = e.button; Snd.init(); });
  canvas.addEventListener('pointerup', e => {
    if (!downPos || ctx.state !== 'load') return;
    const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]); downPos = null;
    if (moved > 6) return;                       // it was an orbit drag
    if (downBtn === 0) placeGhost(); else if (downBtn === 2) pickBack();
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (ctx.state === 'load') {
      if (k === 'q') rotateGhost('yl'); else if (k === 'e') rotateGhost('yr'); else if (k === 'r') rotateGhost('tx'); else if (k === 'f') rotateGhost('tz');
      else if (k === 'escape') selectType(null);
    }
    if (ctx.state === 'drive' || ctx.state === 'arrive') {
      if (k === 'c') camCycle(); else if (k === 'x') { cycleSimSpeed(); Snd.click(); }
    }
    if (k === 'h' && !e.repeat) toggleVisibleDock();
  });

  document.querySelectorAll('#rotBtns button').forEach(b => b.onclick = () => rotateGhost(b.dataset.rot));
  $('#btnGo').onclick = () => { Snd.click(); depart(); };
  $('#btnResetLoad').onclick = () => { Snd.click(); unloadAll(); };
  $('#btnBackMenu').onclick = () => { Snd.click(); unloadToMenu(); };
  $('#btnGarage').onclick = () => { Snd.init(); Snd.click(); goGarage(); };
  $('#btnGarageBack').onclick = () => { Snd.click(); goMenu(); };
  $('#btnSpeed').onclick = () => { cycleSimSpeed(); Snd.click(); };
  $('#btnCam').onclick = camCycle;
  $('#btnSound').onclick = () => { Snd.init(); Snd.on = !Snd.on; $('#btnSound').textContent = Snd.on ? '🔊' : '🔇'; };
}
