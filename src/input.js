// Pointer / keyboard / button bindings.
import { ctx } from './core/ctx.js';
import { $ } from './core/util.js';
import { Snd } from './systems/audio.js';
import { canvas } from './render/stage.js';
import { pointer, placeGhost, pickBack, selectEquip, unloadAll, rotateGhost } from './game/loading.js';
import { cycleCam } from './game/camera.js';
import { skipTour } from './game/tour.js';
import { depart, goMenu, goGarage, garageTab, unloadToMenu, cycleSimSpeed, exitStage } from './game/flow.js';
import { initSettings, settingsOpen, openSettings, closeSettings } from './ui/settings.js';
import { initDocks, toggleVisibleDock } from './ui/dock.js';
import { openControlsTutorial } from './ui/tutorial.js';
import { turnPage, startSelected } from './ui/menu.js';
import { initTouch } from './ui/touch.js';
import { initPanelSize } from './ui/panelSize.js';
import { icon } from './ui/icons.js';

/** Keyboard shortcuts for rotating the held item (see ROTATIONS in loading.js). */
const ROT_KEYS = { q: 'yl', e: 'yr', r: 'tx', f: 'tz' };

function camCycle() { $('#btnCam').innerHTML = `${icon('video')} ${cycleCam()}`; Snd.click(); }

export function bindInput() {
  initDocks(); initSettings(exitStage); initTouch(); initPanelSize();
  let downPos = null, downBtn = -1;
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;          // fingers: src/ui/touch.js
    pointer.ndc.x = e.clientX / innerWidth * 2 - 1; pointer.ndc.y = -(e.clientY / innerHeight) * 2 + 1; pointer.onCanvas = true;
  });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') pointer.onCanvas = false; });   // a lifted finger also "leaves": touch.js decides
  canvas.addEventListener('pointerdown', e => { Snd.init(); if (e.pointerType === 'touch') return; downPos = [e.clientX, e.clientY]; downBtn = e.button; });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') return;
    if (!downPos || ctx.state !== 'load' || ctx.paused) return;
    const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]); downPos = null;
    if (moved > 6) return;                       // it was an orbit drag
    if (downBtn === 0) placeGhost(); else if (downBtn === 2) pickBack();
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (settingsOpen()) { if (k === 'escape' && $('#confirm').classList.contains('hide')) closeSettings(); return; }   // paused: no game keys
    if (k === 'escape' && ['tour', 'drive', 'arrive'].includes(ctx.state)) { Snd.click(); openSettings(); return; }
    if (ctx.state === 'tour') { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { Snd.click(); skipTour(); } } return; }   // straight to the truck
    if (ctx.state === 'load') {
      if (k === 'escape') selectEquip(null);       // drops a held item or tool
      else if (ROT_KEYS[k] && !e.ctrlKey && !e.metaKey && !e.altKey) { rotateGhost(ROT_KEYS[k]); Snd.play('impactGeneric_light', .6); }
    }
    if (ctx.state === 'drive' || ctx.state === 'arrive') {
      if (k === 'c') camCycle(); else if (k === 'x') { cycleSimSpeed(); Snd.click(); }
    }
    if (ctx.state === 'menu' && !(e.target instanceof HTMLInputElement)) {   // contract list (form fields keep their own arrow keys)
      if (k === 'arrowleft' || k === 'arrowup') { e.preventDefault(); turnPage(-1); }
      else if (k === 'arrowright' || k === 'arrowdown') { e.preventDefault(); turnPage(1); }
      else if (k === 'enter' && !e.repeat && !(e.target instanceof HTMLButtonElement)) startSelected();
    }
    if (k === 'h' && !e.repeat) toggleVisibleDock();
  });

  $('#btnSkipTour').onclick = () => { Snd.click(); skipTour(); };
  $('#btnGo').onclick = () => { Snd.click(); depart(); };
  $('#btnCtlTut').onclick = () => { Snd.click(); openControlsTutorial(); };
  $('#btnResetLoad').onclick = () => { Snd.click(); unloadAll(); };
  $('#btnBackMenu').onclick = () => { Snd.click(); unloadToMenu(); };
  $('#btnGarage').onclick = () => { Snd.init(); Snd.click(); goGarage(); };
  $('#btnGarageBack').onclick = () => { Snd.click(); goMenu(); };
  for (const b of document.querySelectorAll('#garageTabs button')) b.onclick = () => { Snd.click(); garageTab(b.dataset.tab); };
  $('#btnSpeed').onclick = () => { cycleSimSpeed(); Snd.click(); };
  $('#btnCam').onclick = camCycle;
  $('#btnSound').onclick = () => { Snd.init(); Snd.setOn(!Snd.on); $('#btnSound').innerHTML = icon(Snd.on ? 'volume-2' : 'volume-x'); };
}
