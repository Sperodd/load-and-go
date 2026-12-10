// First-visit welcome: two short pages (welcome + how to play) over the contract
// board. Shown once; finishing or dismissing it stores `tutorialDone` in the UI
// preference store, and ⚙ Settings can open it again.
import { $ } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getPref, setPref } from '../systems/save.js';

const PREF = 'tutorialDone';
let page = 0;

export const welcomeOpen = () => !$('#welcome').classList.contains('hide');

/** Wire the panel once; opens it if this is the player's first visit. */
export function initWelcome() {
  $('#wcNext').onclick = () => { Snd.init(); Snd.click(); show(1); };
  $('#wcBack').onclick = () => { Snd.click(); show(0); };
  $('#wcGo').onclick = () => { Snd.init(); Snd.click(); closeWelcome(); };
  $('#wcSkip').onclick = () => { Snd.click(); closeWelcome(); };
  addEventListener('keydown', e => {
    if (!welcomeOpen()) return;
    const k = e.key;
    if (k === 'Escape') closeWelcome();
    else if (k === 'Enter' || k === 'ArrowRight') { if (page === 0) show(1); else if (k === 'Enter') closeWelcome(); }
    else if (k === 'ArrowLeft' && page === 1) show(0);
    else return;
    e.preventDefault(); e.stopImmediatePropagation();   // the board behind must not turn pages
  }, true);
  addEventListener('resize', () => { if (welcomeOpen()) fit(); });
  if (!getPref(PREF, false)) openWelcome();
}

export function openWelcome() {
  $('#welcome').classList.remove('hide');
  show(0, true);
}

export function closeWelcome() {
  setPref(PREF, true);
  const w = $('#welcome'); w.classList.add('closing');
  setTimeout(() => { w.classList.add('hide'); w.classList.remove('closing'); }, 220);
}

/** Track height = the shown page's height (it scrolls itself only on very short screens). */
function fit() { $('#wcPanel .wcTrack').style.height = $('#wcPanel').querySelectorAll('.wcPage')[page].offsetHeight + 'px'; }

function show(n, instant = false) {
  page = n;
  const box = $('#wcPanel');
  box.classList.toggle('noAnim', instant);
  box.dataset.page = n;
  $('#wcDots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === n));
  // the panel takes the height of the page shown (animated), so neither page leaves a gap
  fit();
  box.querySelectorAll('.wcPage').forEach((p, i) => p.inert = i !== n);
  (n === 0 ? $('#wcNext') : $('#wcGo')).focus({ preventScroll: true });
}
