// Collapsible control dock. Markup contract:
//   <div class="dock" data-pref="dock.xyz">
//     <div class="dockHead"><button class="dockToggle">…</button> …always-visible actions…</div>
//     <div class="dockBody"><div class="dockInner">…collapsible content…</div></div>
//   </div>
// The open/closed state is remembered per dock in the UI prefs.
import { getPref, setPref } from '../systems/save.js';
import { IS_TOUCH } from '../systems/graphics.js';

const docks = [];

export function initDock(el) {
  const key = el.dataset.pref, toggle = el.querySelector('.dockToggle');
  const set = open => {
    el.classList.toggle('collapsed', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.title = open ? '조작 패널 접기 (H)' : '조작 패널 펼치기 (H)';
  };
  set(getPref(key, !(IS_TOUCH && innerHeight < 600)));   // small touch screens start with it folded
  toggle.addEventListener('click', () => { const open = el.classList.contains('collapsed'); set(open); setPref(key, open); });
  const dock = { el, toggle: () => toggle.click(), visible: () => el.offsetParent !== null };
  docks.push(dock);
  return dock;
}

/** Toggle whichever dock is currently on screen (bound to the H key). */
export function toggleVisibleDock() {
  const d = docks.find(x => x.visible());
  if (d) d.toggle();
}

export function initDocks() { document.querySelectorAll('.dock').forEach(initDock); }
