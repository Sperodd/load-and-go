// Contract board and garage (upgrade shop).
import { $, fmt } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { UPGRADES } from '../data/progression.js';
import { save } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { contractTags } from '../mechanics/index.js';
import { THEMES } from '../themes/index.js';
import { lockState } from '../game/unlock.js';
import { icon, stars as starIcons } from './icons.js';

function hazTags(c) {
  const th = THEMES[c.theme], t = [th && `${icon(th.icon)} ${th.tag}`];
  t.push(...contractTags(c));
  t.push(`${icon('gauge')} ${c.kmh}km/h`);
  return t.map(x => `<span>${x}</span>`).join('');
}

/** Locked card overlay: every requirement with a tick when it is already met. */
function lockHtml(reqs) {
  return `<div class="lock"><div><b>${icon('lock')} 해금 조건</b>${reqs.map(r => `<div class="lreq${r.ok ? ' ok' : ''}">${icon(r.ok ? 'circle-check' : 'square')} ${r.text}</div>`).join('')}</div></div>`;
}

function cardEl(c, i, onPick) {
  const lock = lockState(i), unlocked = lock.open; const stars = save.best[c.id] || 0;
  const n = c.items.reduce((a, x) => a + x[1], 0);
  const d = document.createElement('div'); d.className = 'card' + (unlocked ? '' : ' locked');
  d.innerHTML = `<div class="cardTop"><span class="cnum">계약 #${i + 1}</span><span class="stars">${starIcons(stars)}</span></div>
    <h3>${c.title}</h3><div class="client">${c.client}</div><p>${c.desc}</p><div class="tags">${hazTags(c)}</div>
    <div class="cardFoot"><span>계약금 <b>${fmt(c.base)}</b></span><span>화물 ${n}개</span></div>${unlocked ? '' : lockHtml(lock.reqs)}`;
  if (unlocked) d.onclick = () => onPick(i);
  return d;
}

// ---- paging
// The board shows exactly PER_PAGE cards per page (the last page shows what is left) with
// a pager below. Grid rows are all as tall as the tallest card of every contract, and the
// empty slots of the last page are kept, so turning pages never moves the board or pager.
const PER_PAGE = 6;
const board = { onPick: null, page: 0 };
const pages = () => Math.max(1, Math.ceil(CONTRACTS.length / PER_PAGE));

/** Row height = the tallest card of all contracts at the current column width. */
function measureRows() {
  const grid = $('#contracts'); grid.style.removeProperty('--cardH');
  grid.innerHTML = ''; CONTRACTS.forEach((c, i) => grid.appendChild(cardEl(c, i, board.onPick)));
  const h = Math.max(...[...grid.children].map(c => c.offsetHeight));
  grid.style.setProperty('--cardH', h + 'px');
}

function drawPage() {
  const el = $('#contracts'), first = board.page * PER_PAGE, list = CONTRACTS.slice(first, first + PER_PAGE); el.innerHTML = '';
  list.forEach((c, k) => el.appendChild(cardEl(c, first + k, board.onPick)));
  // last page: invisible slots keep the grid 6 cells big (only when there is more than one page)
  if (pages() > 1) for (let k = list.length; k < PER_PAGE; k++) el.insertAdjacentHTML('beforeend', '<div class="slot" aria-hidden="true"></div>');
  drawPager();
}

function drawPager() {
  const el = $('#pager'), n = pages(), p = board.page; el.innerHTML = '';
  el.classList.toggle('hide', n <= 1);                // 6 contracts or fewer: no pager
  if (n <= 1) return;
  const btn = (html, to, on = false) => {
    const b = document.createElement('button'); b.innerHTML = html; b.className = on ? 'on' : '';
    b.disabled = to < 0 || to >= n; b.onclick = () => { if (to !== board.page) { Snd.click(); goPage(to); } };
    el.appendChild(b);
  };
  btn('◀ 이전', p - 1);
  if (n <= 9) for (let i = 0; i < n; i++) btn(String(i + 1), i, i === p);
  else el.insertAdjacentHTML('beforeend', `<span class="pinfo">${p + 1} / ${n} 페이지</span>`);
  btn('다음 ▶', p + 1);
}

function goPage(p) { board.page = Math.max(0, Math.min(pages() - 1, p)); drawPage(); }
/** Next / previous page (← / → keys on the board). */
export function turnPage(d) { if (!$('#menu').classList.contains('hide')) goPage(board.page + d); }

/** Re-measure the rows and show the current page (column widths change with the window). */
function layout() { measureRows(); goPage(board.page); }

let resizeQueued = false;
addEventListener('resize', () => {
  if (resizeQueued || !board.onPick || $('#menu').classList.contains('hide')) return;
  resizeQueued = true;
  requestAnimationFrame(() => { resizeQueued = false; layout(); });
});

/**
 * @param onPick (index) => void
 * @param focus  contract index whose page to show (e.g. the one just played); default: keep the page
 */
export function renderContracts(onPick, focus = null) {
  board.onPick = onPick;
  if (focus != null) board.page = Math.floor(focus / PER_PAGE);
  layout();
}

/** @param onBuy (upgrade, nextLevel) => void */
export function renderGarage(onBuy) {
  const el = $('#upgrades'); el.innerHTML = '';
  for (const u of UPGRADES) {
    const lv = save.upg[u.k], max = u.levels.length - 1, nx = lv < max ? u.levels[lv + 1] : null;
    const d = document.createElement('div'); d.className = 'up';
    d.innerHTML = `<div class="uh"><i>${icon(u.icon)}</i>${u.name}</div><div class="lv">${u.levels.map((_, i) => `<b class="${i <= lv ? 'on' : ''}"></b>`).join('')}</div>
      <div class="cur">현재: ${u.levels[lv][0]}</div><div class="ud">${u.desc(lv)}</div>
      <div class="ub">${nx ? `<span>다음: <b>${nx[0]}</b><br><small style="opacity:.7">${u.desc(lv + 1)}</small></span>` : `<span>${icon('circle-check')} 최고 단계</span>`}</div>
      ${nx ? `<button class="primary" ${save.money < nx[1] ? 'disabled' : ''}>구매 · ${fmt(nx[1])}</button>` : ''}`;
    const b = d.querySelector('button');
    if (b) b.onclick = () => { if (save.money >= nx[1]) onBuy(u, nx); };
    el.appendChild(d);
  }
}
