// Loading screen HUD: inventory list, equipment, load stats, selected-item info.
import { ctx } from '../core/ctx.js';
import { $, fmt } from '../core/util.js';
import { ITEMS } from '../data/items.js';
import { CONTRACTS } from '../data/contracts.js';
import { ghost, loadedMass } from '../game/loading.js';
import { fragTxt } from './common.js';
import { Snd } from '../systems/audio.js';
import { icon } from './icons.js';
import { IS_TOUCH } from '../systems/graphics.js';
import { openEquipTutorial } from './tutorial.js';
import { tool, offered, stockLeft, usedCount, equipCost, EQUIP_BY_ID } from '../equipment/index.js';
import { art } from './art.js';

/** @param onSelect (type|null) => void · @param onEquip (toolId|null) => void */
export function renderInv(onSelect, onEquip) {
  if (ctx.state !== 'load') return;
  const items = ctx.items, c = CONTRACTS[ctx.curIdx];
  $('#invTitle').innerHTML = `${icon('clipboard-list')} ${c.title}`;
  const req = items.filter(i => i.required), reqIn = req.filter(i => i.state === 'loaded').length;
  $('#invSub').innerHTML = `필수 화물 <b class="req">${icon('star', { fill: true })} ${reqIn}/${req.length}</b> · ${IS_TOUCH ? '짐을 톡 눌러 고르세요' : '짐을 클릭해서 고르세요'}`;
  const el = $('#invList'); el.innerHTML = '';
  for (const t of new Set(items.map(i => i.type))) {
    const all = items.filter(i => i.type === t), left = all.filter(i => i.state === 'inv'), d = ITEMS[t];
    const reqLeft = left.filter(i => i.required).length;
    const r = document.createElement('div'); r.className = 'row' + (ghost.type === t ? ' sel' : '') + (left.length ? '' : ' done');
    r.title = `${d.name} · ${d.mass}kg · ${d.str < 160 ? '매우 약함' : d.str < 400 ? '약함' : d.str < 1000 ? '보통' : '튼튼'}${d.traits.length ? ' · ' + d.traits.map(t => t.text).join(' · ') : ''}`;
    r.innerHTML = `<div class="em">${art(d.art)}</div><div class="nm"><b>${d.name}</b>${meta(left.length, all.length, d, reqLeft)}<small>${d.mass}kg · ${fragTxt(d.str)} · 운송료 ${fmt(d.fee)}</small>${d.traits.length ? `<div class="traits">${d.traits.map(traitHtml).join(' · ')}</div>` : ""}${reqLeft ? `<div class="req">${icon('star', { fill: true })} 필수 ${reqLeft}개 남음</div>` : ''}</div><div class="cnt">${left.length}<small style="opacity:.6">/${all.length}</small></div>`;
    r.onclick = () => { if (left.length) onSelect(ghost.type === t ? null : t); };
    el.appendChild(r);
  }
  renderEquip(onEquip);
}

const traitHtml = t => `${art(t.art)} ${t.text}`;

/** The compact second line of a tile on touch screens: count · fragility dot · weight · ⚠ traits · ★ required left. */
const FRAG_COL = s => s < 160 ? '#ff6b6b' : s < 400 ? '#ffb44d' : s < 1000 ? '#cfd6e6' : '#3ccf7a';
const meta = (left, all, d, reqLeft) => `<span class="meta"><span class="c">${left}<small>/${all}</small></span>`
  + (d ? `<i class="fd" style="background:${FRAG_COL(d.str)}"></i>${d.mass}kg${d.traits.length ? `<span class="tr">${icon('triangle-alert')}</span>` : ''}${reqLeft ? `<span class="req">${icon('star', { fill: true })}${reqLeft}</span>` : ''}` : '') + '</span>';

/** Equipment the contract hands out (hidden when it has none). */
function renderEquip(onEquip) {
  const el = $('#equipBox'), off = offered(); el.classList.toggle('hide', !off.length); el.innerHTML = '';
  if (!off.length) return;
  const c = CONTRACTS[ctx.curIdx];
  el.insertAdjacentHTML('beforeend', `<h4>${IS_TOUCH ? `<span>${icon('toolbox')}<br>장비</span>` : `${icon('toolbox')} 장비`}${c.guide?.length ? `<button id="btnEqTut" class="eqTutBtn" title="장비 사용법 다시 보기">${IS_TOUCH ? icon('book-open') : `${icon('book-open')} 사용법`}</button>` : ''}<small>대여료는 정산 때 빠져요 · ${IS_TOUCH ? '길게 누르기' : '우클릭'}: 빼기</small></h4>`);
  $('#btnEqTut')?.addEventListener('click', () => { Snd.click(); openEquipTutorial(c); });
  for (const [e, n] of off) {
    const left = stockLeft(e.id), r = document.createElement('div');
    r.className = 'row' + (tool.id === e.id ? ' sel' : '') + (left ? '' : ' done');
    r.innerHTML = `<div class="em">${art(e.art)}</div><div class="nm"><b>${e.name}</b>${IS_TOUCH ? meta(left, n).replace('</span>', `</span>&nbsp;${fmt(e.cost)}`) : ''}<small>개당 ${fmt(e.cost)}</small></div><div class="cnt">${left}<small style="opacity:.6">/${n}</small></div>`;
    r.onclick = () => { if (left || tool.id === e.id) onEquip(tool.id === e.id ? null : e.id); };
    el.appendChild(r);
  }
}

/** Has every tool the contract teaches (`guide` in contracts.js, see ui/equipTutorial.js) been used once? */
export const guideDone = () => (CONTRACTS[ctx.curIdx].guide || []).every(g => usedCount(g.tool) > 0);

export function renderLoadStats() {
  if (ctx.state !== 'load') return;
  const T = ctx.truck.spec, items = ctx.items, m = loadedMass(), loaded = items.filter(i => i.state === 'loaded');
  const fee = loaded.reduce((a, i) => a + i.def.fee, 0) - equipCost(); const reqOK = items.every(i => !i.required || i.state === 'loaded');
  const pct = m / T.payload * 100;
  $('#loadStats').innerHTML = `<div class="st">적재 무게<b>${m} / ${T.payload}kg</b><div class="bar"><i style="width:${Math.min(100, pct)}%;background:${pct > 90 ? 'var(--red)' : 'var(--green)'}"></i></div></div>
    <div class="st">실은 짐<b>${loaded.length} / ${items.length}개</b></div>
    <div class="st">예상 수입<b>${fmt(fee + (reqOK ? CONTRACTS[ctx.curIdx].base : 0))}</b><small style="opacity:.7">${reqOK ? '계약금 포함' : '필수 화물 미적재'}${equipCost() ? ' · 장비 -' + fmt(equipCost()) : ''}</small></div>
    <div class="st">트럭<b>${T.name}</b><small style="opacity:.7">펜스 ${T.railH}m</small></div>`;
}

export function renderGhostInfo() {
  const el = $('#ghostInfo');
  if (tool.id) {
    const e = EQUIP_BY_ID[tool.id]; el.classList.remove('hide');
    el.innerHTML = `<b>${art(e.art)} ${e.name}</b><br>${e.help}<br><small>개당 ${fmt(e.cost)} · 남은 수 ${stockLeft(e.id)}</small>`;
    return;
  }
  if (!ghost.type) { el.classList.add('hide'); return; }
  const d = ITEMS[ghost.type]; el.classList.remove('hide');
  el.innerHTML = `<b>${art(d.art)} ${d.name}</b><br>${d.size.x.toFixed(2)}×${d.size.y.toFixed(2)}×${d.size.z.toFixed(2)}m<br>${d.mass}kg · ${fragTxt(d.str)}<br>물건 가치 ${fmt(d.value)}${IS_TOUCH ? '<br>운송료 ' + fmt(d.fee) : ''}${d.traits.length ? '<br>' + d.traits.map(traitHtml).join('<br>') : ""}`;
}
