// Loading screen HUD: inventory list, load stats, selected-item info.
import { ctx } from '../core/ctx.js';
import { $, fmt } from '../core/util.js';
import { ITEMS } from '../data/items.js';
import { CONTRACTS } from '../data/contracts.js';
import { ghost, loadedMass } from '../game/loading.js';
import { fragTxt } from './common.js';

/** @param onSelect (type|null) => void */
export function renderInv(onSelect) {
  if (ctx.state !== 'load') return;
  const items = ctx.items, c = CONTRACTS[ctx.curIdx];
  $('#invTitle').textContent = `📋 ${c.title}`;
  const req = items.filter(i => i.required), reqIn = req.filter(i => i.state === 'loaded').length;
  $('#invSub').innerHTML = `필수 화물 <b class="req">★ ${reqIn}/${req.length}</b> · 짐을 클릭해서 고르세요`;
  const el = $('#invList'); el.innerHTML = '';
  for (const t of new Set(items.map(i => i.type))) {
    const all = items.filter(i => i.type === t), left = all.filter(i => i.state === 'inv'), d = ITEMS[t];
    const reqLeft = left.filter(i => i.required).length;
    const r = document.createElement('div'); r.className = 'row' + (ghost.type === t ? ' sel' : '') + (left.length ? '' : ' done');
    r.innerHTML = `<div class="em">${d.emoji}</div><div class="nm"><b>${d.name}</b><small>${d.mass}kg · ${fragTxt(d.str)} · 운송료 ${fmt(d.fee)}</small>${reqLeft ? `<div class="req">★ 필수 ${reqLeft}개 남음</div>` : ''}</div><div class="cnt">${left.length}<small style="opacity:.6">/${all.length}</small></div>`;
    r.onclick = () => { if (left.length) onSelect(ghost.type === t ? null : t); };
    el.appendChild(r);
  }
}

export function renderLoadStats() {
  if (ctx.state !== 'load') return;
  const T = ctx.truck.spec, items = ctx.items, m = loadedMass(), loaded = items.filter(i => i.state === 'loaded');
  const fee = loaded.reduce((a, i) => a + i.def.fee, 0); const reqOK = items.every(i => !i.required || i.state === 'loaded');
  const pct = m / T.payload * 100;
  $('#loadStats').innerHTML = `<div class="st">적재 무게<b>${m} / ${T.payload}kg</b><div class="bar"><i style="width:${Math.min(100, pct)}%;background:${pct > 90 ? 'var(--red)' : 'var(--green)'}"></i></div></div>
    <div class="st">실은 짐<b>${loaded.length} / ${items.length}개</b></div>
    <div class="st">예상 수입<b>${fmt(fee + (reqOK ? CONTRACTS[ctx.curIdx].base : 0))}</b><small style="opacity:.7">${reqOK ? '계약금 포함' : '필수 화물 미적재'}</small></div>
    <div class="st">트럭<b>${T.name}</b><small style="opacity:.7">펜스 ${T.railH}m · 높이 제한 ${T.maxH}m</small></div>`;
}

export function renderGhostInfo() {
  const el = $('#ghostInfo'); if (!ghost.type) { el.classList.add('hide'); return; }
  const d = ITEMS[ghost.type]; el.classList.remove('hide');
  el.innerHTML = `<b>${d.emoji} ${d.name}</b><br>${d.size.x.toFixed(2)}×${d.size.y.toFixed(2)}×${d.size.z.toFixed(2)}m<br>${d.mass}kg · ${fragTxt(d.str)}<br>물건 가치 ${fmt(d.value)}`;
}
