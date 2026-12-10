// Collapsible control dock. Markup contract:
//   <div class="dock" data-pref="dock.xyz">
//     <div class="dockHead"><button class="dockToggle">…</button> …always-visible actions…</div>
//     <div class="dockBody"><div class="dockInner">…collapsible content…</div></div>
//   </div>
// The open/closed state is remembered per dock in the UI prefs.
// The open content has a height limit (css --dockMax); past it, it scrolls with a vertical slider on its
// right edge that a finger can drag (phone scrollbars are hidden and can't be dragged).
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
  scrollSlider(el);
  const dock = { el, toggle: () => toggle.click(), visible: () => el.offsetParent !== null };
  docks.push(dock);
  return dock;
}

/** Toggle whichever dock is currently on screen (bound to the H key). */
export function toggleVisibleDock() {
  const d = docks.find(x => x.visible());
  if (d) d.toggle();
}

/** Wrap the dock content in a height-limited scroller and give it a draggable vertical slider. */
function scrollSlider(el) {
  const inner = el.querySelector('.dockInner'), sc = document.createElement('div'), bar = document.createElement('div'), thumb = document.createElement('i');
  sc.className = 'dockScroll'; sc.append(...inner.childNodes);
  bar.className = 'vSlider'; bar.setAttribute('role', 'scrollbar'); bar.setAttribute('aria-orientation', 'vertical'); bar.setAttribute('aria-label', '조작 패널 넘겨 보기');
  bar.appendChild(thumb); inner.append(sc, bar);
  let th = 0;
  const range = () => sc.scrollHeight - sc.clientHeight;
  const sync = () => {
    const over = range() > 1; el.classList.toggle('scrolls', over); el.classList.toggle('more', over && sc.scrollTop < range() - 1); if (!over) return;
    const H = bar.clientHeight; th = Math.max(36, H * sc.clientHeight / sc.scrollHeight);
    thumb.style.height = th + 'px'; thumb.style.transform = `translateY(${(H - th) * sc.scrollTop / range()}px)`;
    bar.setAttribute('aria-valuenow', String(Math.round(100 * sc.scrollTop / range())));
  };
  sc.addEventListener('scroll', sync, { passive: true });
  // re-measure whenever the dock, its content or the window changes size, or the dock is shown / opened
  const ro = new ResizeObserver(sync); for (const o of [el, sc, ...sc.children]) ro.observe(o);
  new IntersectionObserver(sync).observe(el);
  el.querySelector('.dockBody').addEventListener('transitionend', sync);
  addEventListener('resize', sync);
  // drag the thumb, or touch the track to jump there and keep dragging
  let grab = null;
  const to = y => { const r = bar.getBoundingClientRect(); sc.scrollTop = (y - r.top - grab) / Math.max(1, r.height - th) * range(); };
  bar.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); bar.setPointerCapture(e.pointerId); bar.classList.add('drag');
    const t = thumb.getBoundingClientRect();
    grab = e.clientY >= t.top && e.clientY <= t.bottom ? e.clientY - t.top : th / 2; to(e.clientY);
  });
  bar.addEventListener('pointermove', e => { if (grab != null) to(e.clientY); });
  const end = () => { grab = null; bar.classList.remove('drag'); };
  bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
}

export function initDocks() { document.querySelectorAll('.dock').forEach(initDock); }
