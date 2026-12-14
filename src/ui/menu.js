// Main menu (배차 사무소): pick a contract or today's delivery. Garage upgrade shop: renderGarage at the end.
//
// Built around ONE next action, not a wall of cards:
//   • a big detail panel on the left shows the selected contract with a large start button;
//     on opening it selects the contract to play next (the first open, not yet cleared one),
//     or the one just played
//   • the list on the right shows the contracts already open, and only the NEXT locked one
//     as a teaser ("「X」 성공하면 열려요"); everything further collapses into one line, so a
//     new player never faces a page of padlocks
//   • today's delivery (data/daily.js) is its own tab, which does not exist until it is
//     unlocked; the first time it appears it carries a NEW badge (pref dailySeen)
// Keys: ↑/↓ (and ←/→) move through the list, Enter starts the selected contract.
import { $, fmt } from '../core/util.js';
import { CONTRACTS, BOARD_N, DAILY_IDX, refreshDaily } from '../data/contracts.js';
import { ITEMS } from '../data/items.js';
import { UPGRADES } from '../data/progression.js';
import { save, getPref, setPref } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { contractTags } from '../mechanics/index.js';
import { THEMES } from '../themes/index.js';
import { lockState, totalStars } from '../game/unlock.js';
import { icon, stars as starIcons } from './icons.js';
import { art } from './art.js';

const board = { onPick: null, tab: 'contracts', sel: 0, showAll: false };

const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
/** WCAG contrast of white on a colour (0xrrggbb). */
function whiteContrast(n) {
  const lin = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const L = .2126 * lin(n >> 16 & 255) + .7152 * lin(n >> 8 & 255) + .0722 * lin(n & 255);
  return 1.05 / (L + .05);
}
/** A contract's own colour: its theme's accent (content/themes/<id>.json) as --ac, and --on, the colour for
 *  text and icons drawn on it: white, or dark ink when white would be hard to read (light yellows, sand, lime). */
const acc = th => { const a = th?.accent ?? 0xff8a1f; return `--ac:${hex(a)};--on:${whiteContrast(a) >= 3 ? '#fff' : '#2a2219'}`; };
/** Difficulty 1-5 from the contract fee (80,000원 = 1 … 1,600,000원 = 5, log scale). Today's delivery is
 *  tuned to the middle contracts for the 1-ton truck (data/daily.js), whatever its fee: 2 (보통). */
const difficulty = c => c.daily ? 2 : Math.max(1, Math.min(5, 1 + Math.round(4 * Math.log(c.base / 80000) / Math.log(20))));
const DIFF_NAME = ['', '쉬움', '보통', '조금 어려움', '어려움', '아주 어려움'];
const pips = n => `<span class="diff" title="난이도 ${n}/5">${[1, 2, 3, 4, 5].map(k => `<b class="${k <= n ? 'on' : ''}"></b>`).join('')}</span>`;
const isOpen = i => lockState(i).open;
const dailyOpen = () => isOpen(DAILY_IDX);

/** Time left until midnight (when today's delivery changes), "HH:MM:SS". */
function untilMidnight() {
  const now = new Date(), s = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 1000);
  return [s / 3600, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
}

/** The contract to suggest: the first open one not cleared yet, else the last open one. */
function nextUp() {
  let last = 0;
  for (let i = 0; i < BOARD_N; i++) { if (!isOpen(i)) continue; last = i; if (!save.cleared[CONTRACTS[i].id]) return i; }
  return last;
}

// ---- list (right): open contracts + the next locked one; the rest folded away
function listHtml() {
  const rows = [];
  let teased = false, hidden = 0;
  for (let i = 0; i < BOARD_N; i++) {
    const c = CONTRACTS[i], open = isOpen(i);
    if (!open && teased && !board.showAll) { hidden++; continue; }
    if (!open) teased = true;
    const th = THEMES[c.theme], st = save.best[c.id] || 0, done = !!save.cleared[c.id], fresh = open && !done && !(c.id in save.best);
    rows.push(`<button style="${acc(th)}" class="crow${i === board.sel && board.tab === 'contracts' ? ' sel' : ''}${open ? '' : ' locked'}${done ? ' done' : ''}" data-i="${i}">
      <span class="cn">${i + 1}</span><span class="ci">${open ? icon(th?.icon ?? 'truck') : icon('lock')}</span>
      <span class="ct"><b>${c.title}</b><small>${open ? `${th?.tag ?? ''} · ${fmt(c.base)}` : '잠김'}</small></span>
      <span class="cs">${fresh ? '<em class="newTag">NEW</em>' : open ? `<span class="stars">${starIcons(st)}</span>` : ''}</span></button>`);
  }
  // before the first delivery: what a contract is, in three steps
  if (!Object.keys(save.cleared).length) rows.push(`<div class="howTo"><b>${icon('book-open')} 이렇게 진행돼요</b>
    <ol><li>${icon('clipboard-list')} 계약을 골라 <em>출발 준비</em></li><li>${icon('package')} 짐을 트럭에 잘 쌓기</li><li>${icon('truck')} 출발! 짐이 무사하면 돈을 벌어요</li></ol>
    <small>계약을 성공할 때마다 다음 계약이 열려요</small></div>`);
  if (hidden) rows.push(`<button class="moreRow" id="btnMoreC">${icon('lock')} 계약 ${hidden}개가 더 기다리고 있어요 <small>보기</small></button>`);
  else if (board.showAll) rows.push(`<button class="moreRow" id="btnMoreC">접기</button>`);
  return rows.join('');
}

// ---- detail (left): everything about one contract, and the start button
function cargoHtml(c) {
  return c.items.map(([t, n, req]) => {
    const d = ITEMS[t]; if (!d) return '';
    return `<span class="cg${req ? ' req' : ''}" title="${d.name}${req ? ` (필수 ${req}개)` : ''}">${art(d.art)}<b>×${n}</b>${req ? `<i>${icon('star', { fill: true })}${req}</i>` : ''}</span>`;
  }).join('');
}

function detailHtml(i) {
  const c = CONTRACTS[i], th = THEMES[c.theme], lock = lockState(i), st = save.best[c.id] || 0, done = !!save.cleared[c.id], df = difficulty(c);
  const n = c.items.reduce((a, x) => a + x[1], 0), req = c.items.reduce((a, x) => a + x[2], 0);
  const label = c.daily ? `${icon('calendar')} ${c.day.slice(5).replace('-', '월 ')}일 · 오늘의 배달` : `계약 #${i + 1}`;
  const title = c.daily ? c.title.replace(/^오늘의 배달 · /, '') : c.title;
  const daily = c.daily ? `<div class="dInfo"><span>${icon('clock')} 새 배달까지 <b id="dailyCd">${untilMidnight()}</b></span>${save.dailyDays ? `<span>${icon('flag')} 지금까지 <b>${save.dailyDays}</b>일 완료</span>` : ''}<span class="muted">날마다 길, 위험, 짐이 바뀌고, 같은 날에는 누구나 같은 길을 달려요</span></div>` : '';
  const cta = lock.open
    ? `<button class="primary big go" id="btnStart">${icon('truck')} ${done ? '다시 도전' : '출발 준비'}</button>`
    : `<div class="dLock"><b>${icon('lock')} 이렇게 하면 열려요</b>${lock.reqs.map(r => `<div class="lreq${r.ok ? ' ok' : ''}">${icon(r.ok ? 'circle-check' : 'square')} ${r.text}</div>`).join('')}</div>`;
  return `<div class="dBand">
      <span class="dNum">${label}</span><span class="stars big">${starIcons(st)}</span>
      <span class="dIco">${th ? icon(th.icon) : ''}</span><span class="dTheme">${th?.tag ?? ''}</span></div>
    <div class="dBody">
      <h2>${title}</h2><div class="client">${c.client}</div>${daily}
      <p class="dDesc">${c.desc}</p>
      <h4>${icon('triangle-alert')} 길 위의 위험</h4><div class="tags">${[...contractTags(c), `${icon('gauge')} ${c.kmh}km/h`].map(x => `<span>${x}</span>`).join('')}</div>
      <h4>${icon('package')} 실을 짐 <small>${n}개 · ${icon('star', { fill: true })} 필수 ${req}개</small></h4><div class="cargoRow">${cargoHtml(c)}</div>
    </div>
    <div class="dFoot">
      <div class="dStat"><small>계약금</small><b class="pay">${icon('coins')} ${fmt(c.base)}</b></div>
      <div class="dStat"><small>난이도</small><b>${pips(df)} ${DIFF_NAME[df]}</b></div>
      ${cta}
    </div>`;
}

// ---- header: tabs, progress
function headHtml() {
  const done = CONTRACTS.slice(0, BOARD_N).filter(c => save.cleared[c.id]).length, dOpen = dailyOpen(), dNew = dOpen && !getPref('dailySeen', false);
  return `<div class="tabs">
      <button class="tab${board.tab === 'contracts' ? ' on' : ''}" data-tab="contracts">${icon('clipboard-list')} 계약</button>
      ${dOpen ? `<button class="tab${board.tab === 'daily' ? ' on' : ''}${dNew ? ' isNew' : ''}" data-tab="daily">${icon('calendar')} 오늘의 배달</button>` : ''}
    </div>
    <div class="hubStats"><span>${icon('circle-check')} <b>${done}</b>/${BOARD_N}</span><span class="bar"><i style="width:${done / BOARD_N * 100}%"></i></span><span class="star">${icon('star', { fill: true })} <b>${totalStars()}</b></span></div>`;
}

function draw() {
  if (board.tab === 'daily' && !dailyOpen()) board.tab = 'contracts';
  if (board.tab === 'daily' && !getPref('dailySeen', false)) setPref('dailySeen', true);
  $('#hubHead').innerHTML = headHtml();
  const i = board.tab === 'daily' ? DAILY_IDX : board.sel;
  $('#hubDetail').innerHTML = detailHtml(i);
  $('#hubDetail').setAttribute('style', acc(THEMES[CONTRACTS[i].theme]));
  $('#hubDetail').classList.toggle('isDaily', board.tab === 'daily');
  $('#hubList').innerHTML = listHtml();
  $('#hub').classList.toggle('dailyMode', board.tab === 'daily');
  // wiring
  for (const b of document.querySelectorAll('#hubHead .tab')) b.onclick = () => { if (board.tab !== b.dataset.tab) { Snd.click(); board.tab = b.dataset.tab; draw(); } };
  for (const r of document.querySelectorAll('#hubList .crow')) r.onclick = () => { Snd.click(); board.tab = 'contracts'; select(+r.dataset.i); };
  $('#btnMoreC')?.addEventListener('click', () => { Snd.click(); board.showAll = !board.showAll; draw(); });
  $('#btnStart')?.addEventListener('click', () => board.onPick(i));
}

function select(i) {
  board.sel = i; draw();
  $('#hubList .crow.sel')?.scrollIntoView({ block: 'nearest' });
}

/** Keyboard on the menu: d = ±1 moves through the list (contracts the list shows). */
export function turnPage(d) {
  if ($('#menu').classList.contains('hide') || board.tab !== 'contracts') return;
  const shown = [...document.querySelectorAll('#hubList .crow')].map(r => +r.dataset.i), k = shown.indexOf(board.sel);
  const nx = shown[Math.max(0, Math.min(shown.length - 1, k + d))];
  if (nx !== undefined && nx !== board.sel) { Snd.click(); select(nx); }
}
/** Enter on the menu: start the selected contract when it is open. */
export function startSelected() {
  if ($('#menu').classList.contains('hide')) return;
  const i = board.tab === 'daily' ? DAILY_IDX : board.sel;
  if (isOpen(i)) board.onPick(i);
}

// the countdown ticks while the menu is open; at midnight the new day's delivery replaces it
setInterval(() => {
  if (!board.onPick || $('#menu').classList.contains('hide')) return;
  if (refreshDaily()) { draw(); return; }
  const cd = $('#dailyCd'); if (cd) cd.textContent = untilMidnight();
}, 1000);

/**
 * @param onPick (index) => void
 * @param focus  contract index just played (selected again, or its tab opened); null = suggest the next one
 */
export function renderContracts(onPick, focus = null) {
  board.onPick = onPick;
  if (focus === DAILY_IDX && dailyOpen()) board.tab = 'daily';
  else {
    board.tab = 'contracts';
    // just cleared it? move on to the next one; still working on it? keep it selected
    board.sel = focus != null && focus < BOARD_N && isOpen(focus) && !save.cleared[CONTRACTS[focus].id] ? focus : nextUp();
  }
  draw();
  $('#hubList .crow.sel')?.scrollIntoView({ block: 'center' });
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
