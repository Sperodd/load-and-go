// Generic UI: screens, toasts, floating damage numbers, confirm dialog.
import { $, V3, fmt } from '../core/util.js';
import { save } from '../systems/save.js';
import { camera } from '../render/stage.js';
import { icon } from './icons.js';

const SCREENS = ['#menu', '#garage', '#tourUI', '#loadUI', '#driveUI', '#result'];
export function showScreen(id) { for (const s of SCREENS) $(s).classList.toggle('hide', s !== id); }

export function updateMoney() {
  const m = $('#money'); m.innerHTML = icon('coins') + ' ' + fmt(save.money); m.classList.toggle('neg', save.money < 0);
}

export function toast(html, cls = '') {
  const box = $('#toasts'), d = document.createElement('div');
  d.className = 'toast ' + cls; d.innerHTML = html; box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.remove(), 2700);
}

const floaters = [];
/** Text that floats up from an item's 3D position. */
export function floater(it, text) {
  const el = document.createElement('div'); el.className = 'fl'; el.innerHTML = text;   // our own strings only (may hold an icon)
  $('#floaters').appendChild(el);
  floaters.push({ el, it, t: 0 });
}
export function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i]; f.t += dt;
    if (f.t > 1.4 || !f.it.mesh) { f.el.remove(); floaters.splice(i, 1); continue; }
    const p = f.it.mesh.getWorldPosition(new V3()); p.y += .6 + f.t * .8; p.project(camera);
    if (p.z > 1) { f.el.style.display = 'none'; continue; }
    f.el.style.display = ''; f.el.style.left = (p.x * .5 + .5) * innerWidth + 'px'; f.el.style.top = (-p.y * .5 + .5) * innerHeight + 'px';
    f.el.style.opacity = 1 - Math.max(0, f.t - .9) / .5;
  }
}

export function confirmBox(title, text, yes = '그래도 출발', no = '취소') {
  return new Promise(res => {
    $('#cfT').innerHTML = title; $('#cfP').innerHTML = text; $('#confirm').classList.remove('hide');
    $('#cfYes').innerHTML = yes; $('#cfNo').innerHTML = no;
    $('#cfYes').onclick = () => { $('#confirm').classList.add('hide'); res(true); };
    $('#cfNo').onclick = () => { $('#confirm').classList.add('hide'); res(false); };
  });
}
export const hideConfirm = () => $('#confirm').classList.add('hide');

export const fragTxt = s => s < 160 ? '<span class="frag" style="color:#ff6b6b">매우 약함</span>'
  : s < 400 ? '<span class="frag" style="color:#ffb44d">약함</span>'
  : s < 1000 ? '<span class="frag" style="color:#cfd6e6">보통</span>'
  : '<span class="frag" style="color:#3ccf7a">튼튼</span>';
