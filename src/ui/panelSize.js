// Size slider for the instruction panels on touch screens: the welcome panel over the contract
// board (#welcome) and the controls / equipment tutorials in a stage (#tut). One preference
// (`panelSize`, 60–100 %) drives both through the CSS variable --panelZoom (css: .wcPanel zoom).
// The slider sits under the panel, outside the part that shrinks, so it stays under the finger.
import { getPref, setPref } from '../systems/save.js';
import { IS_TOUCH } from '../systems/graphics.js';
import { icon } from './icons.js';

const PREF = 'panelSize', MIN = 60, MAX = 100;
const sliders = [];

export function initPanelSize() {
  if (!IS_TOUCH) return;
  for (const host of document.querySelectorAll('#welcome, #tut')) {
    const box = document.createElement('label'); box.className = 'wcSizer';
    box.innerHTML = `${icon('search')}<span class="wcSizerTx">패널 크기</span>
      <input type="range" min="${MIN}" max="${MAX}" step="5" aria-label="안내 패널 크기"><b></b>`;
    host.appendChild(box);
    const input = box.querySelector('input');
    input.addEventListener('input', () => apply(+input.value, false));
    input.addEventListener('change', () => apply(+input.value, true));
    // keep a drag on the slider from reaching the panel's swipe / the game behind it
    input.addEventListener('pointerdown', e => e.stopPropagation());
    sliders.push(box);
  }
  apply(getPref(PREF, MAX), false);
}

function apply(v, save) {
  v = Math.max(MIN, Math.min(MAX, Math.round(v / 5) * 5));
  document.documentElement.style.setProperty('--panelZoom', v / 100);
  for (const box of sliders) { box.querySelector('input').value = v; box.querySelector('b').textContent = v + '%'; }
  if (save) setPref(PREF, v);
  dispatchEvent(new Event('resize'));   // the panels re-measure their page height
}
