// Contract board and garage (upgrade shop).
import { $, fmt } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { UPGRADES } from '../data/progression.js';
import { save, getPref, setPref } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { contractTags } from '../mechanics/index.js';
import { THEMES } from '../themes/index.js';
import { lockState } from '../game/unlock.js';

function hazTags(c) {
  const t = [THEMES[c.theme]?.tag];
  t.push(...contractTags(c));
  t.push(`⏱ ${c.kmh}km/h`);
  return t.map(x => `<span>${x}</span>`).join('');
}

/** Locked card overlay: every requirement with a tick when it is already met. */
function lockHtml(reqs) {
  return `<div class="lock"><div><b>🔒 해금 조건</b>${reqs.map(r => `<div class="lreq${r.ok ? ' ok' : ''}">${r.ok ? '✅' : '⬜'} ${r.text}</div>`).join('')}</div></div>`;
}

function cardEl(c, i, onPick) {
  const lock = lockState(i), unlocked = lock.open; const stars = save.best[c.id] || 0;
  const n = c.items.reduce((a, x) => a + x[1], 0);
  const d = document.createElement('div'); d.className = 'card' + (unlocked ? '' : ' locked');
  d.innerHTML = `<div class="cardTop"><span class="cnum">계약 #${i + 1}</span><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></div>
    <h3>${c.title}</h3><div class="client">${c.client}</div><p>${c.desc}</p><div class="tags">${hazTags(c)}</div>
    <div class="cardFoot"><span>계약금 <b>${fmt(c.base)}</b></span><span>화물 ${n}개</span></div>${unlocked ? '' : lockHtml(lock.reqs)}`;
  if (unlocked) d.onclick = () => onPick(i);
  return d;
}

// ---- paging
// The board shows one page of cards. The vertical slider beside the cards sets how many
// cards a page holds, from 1 up to what fits on screen without scrolling (whole rows of
// the tallest card, measured), so the board never runs off the screen however many
// contracts there are. The player's choice is kept in the UI prefs.
const PER_KEY = 'board.perPage';
const BOTTOM_GAP = 24;                 // space left under the board (px)
const board = { onPick: null, page: 0, per: 1, cap: 1 };
const pages = () => Math.max(1, Math.ceil(CONTRACTS.length / board.per));

/**
 * How many cards fit on screen: grid columns × rows of the tallest card (of all contracts,
 * so no page runs over) that fit above the bottom gap. Leaves every card in the grid.
 */
function measureCapacity() {
  const grid = $('#contracts'), cs = getComputedStyle(grid), gap = parseFloat(cs.rowGap) || 12;
  grid.innerHTML = ''; CONTRACTS.forEach((c, i) => grid.appendChild(cardEl(c, i, board.onPick)));
  const cols = Math.max(1, cs.gridTemplateColumns.split(' ').filter(Boolean).length);
  const cardH = Math.max(150, ...[...grid.children].map(c => c.offsetHeight));
  grid.innerHTML = ''; grid.appendChild(cardEl(CONTRACTS[0], 0, board.onPick));   // one row: the pager's place below is measured from it
  const g = grid.getBoundingClientRect(), under = $('.board').getBoundingClientRect().bottom - $('.boardBody').getBoundingClientRect().bottom;   // pager + padding
  const rows = Math.max(1, Math.floor((innerHeight - BOTTOM_GAP - g.top - under + gap) / (cardH + gap)));
  return cols * rows;
}

function drawPage() {
  const el = $('#contracts'), first = board.page * board.per; el.innerHTML = '';
  CONTRACTS.slice(first, first + board.per).forEach((c, k) => el.appendChild(cardEl(c, first + k, board.onPick)));
  // slider: up = more cards per page
  const r = $('#perPage'), max = Math.min(board.cap, CONTRACTS.length);
  r.max = max; r.value = board.per; r.disabled = max <= 1;
  r.style.setProperty('--p', (max > 1 ? (board.per - 1) / (max - 1) * 100 : 100) + '%');
  $('#perPageVal').textContent = board.per;
  drawPager();
}

function drawPager() {
  const el = $('#pager'), n = pages(), p = board.page; el.innerHTML = '';
  el.style.visibility = n <= 1 ? 'hidden' : '';        // keeps its space, so the page size stays right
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

/** Fit the page size to the screen, keeping `keep` (a contract index) on the shown page. */
function layout(keep) {
  board.cap = Math.min(measureCapacity(), CONTRACTS.length);
  // until the player picks a size, a page holds as many cards as fit; a picked size is kept but never more than fit
  const picked = getPref(PER_KEY, 0);
  board.per = picked ? Math.max(1, Math.min(picked, board.cap)) : board.cap;
  board.page = Math.floor(keep / board.per); drawPage();
}

$('#perPage').addEventListener('input', e => {
  const keep = board.page * board.per;                 // the first card on screen stays on screen
  board.per = +e.target.value; setPref(PER_KEY, board.per);
  board.page = Math.floor(keep / board.per); drawPage();
});
let resizeQueued = false;
addEventListener('resize', () => {
  if (resizeQueued || !board.onPick || $('#menu').classList.contains('hide')) return;
  resizeQueued = true;
  requestAnimationFrame(() => { resizeQueued = false; layout(board.page * board.per); });
});

/**
 * @param onPick (index) => void
 * @param focus  contract index whose page to show (e.g. the one just played); default: keep the page
 */
export function renderContracts(onPick, focus = null) {
  board.onPick = onPick;
  layout(focus ?? board.page * board.per);
}

/** @param onBuy (upgrade, nextLevel) => void */
export function renderGarage(onBuy) {
  const el = $('#upgrades'); el.innerHTML = '';
  for (const u of UPGRADES) {
    const lv = save.upg[u.k], max = u.levels.length - 1, nx = lv < max ? u.levels[lv + 1] : null;
    const d = document.createElement('div'); d.className = 'up';
    d.innerHTML = `<div class="uh"><i>${u.icon}</i>${u.name}</div><div class="lv">${u.levels.map((_, i) => `<b class="${i <= lv ? 'on' : ''}"></b>`).join('')}</div>
      <div class="cur">현재: ${u.levels[lv][0]}</div><div class="ud">${u.desc(lv)}</div>
      <div class="ub">${nx ? `<span>다음: <b>${nx[0]}</b><br><small style="opacity:.7">${u.desc(lv + 1)}</small></span>` : '<span>✅ 최고 단계</span>'}</div>
      ${nx ? `<button class="primary" ${save.money < nx[1] ? 'disabled' : ''}>구매 · ${fmt(nx[1])}</button>` : ''}`;
    const b = d.querySelector('button');
    if (b) b.onclick = () => { if (save.money >= nx[1]) onBuy(u, nx); };
    el.appendChild(d);
  }
}
