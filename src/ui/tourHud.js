// HUD of the route tour (game/tour.js): route bar from the truck (left) to the destination
// (right), the hazard being shown, and the skip button.
import { ctx } from '../core/ctx.js';
import { $ } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { routeMarksHtml } from './driveHud.js';
import { icon } from './icons.js';

let stop = null;

export function buildTourBar(C) {
  $('#tourName').innerHTML = `${icon('flag')} 경로 미리보기 · ${CONTRACTS[ctx.curIdx].title}`;
  $('#tourMarks').innerHTML = routeMarksHtml(C); stop = null;
}

/** k = place on the route 0 (truck) .. 1 (destination), m = metres left to the truck. */
export function setTourBar(k, m) {
  $('#tourFill').style.left = $('#tourDot').style.left = k * 100 + '%';
  $('#tourDist').textContent = `트럭까지 ${Math.round(m)} m`;
}

/** Label of what the camera is passing ('' hides it). */
export function setTourStop(html) {
  if (html === stop) return;
  stop = html; const el = $('#tourStop');
  el.classList.toggle('hide', !html); if (!html) return;
  el.innerHTML = html; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
}
