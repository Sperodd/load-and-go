// Loading screen HUD: inventory list, equipment, guide checklist, load stats, selected-item info.
import { ctx } from '../core/ctx.js';
import { $, fmt } from '../core/util.js';
import { ITEMS } from '../data/items.js';
import { CONTRACTS } from '../data/contracts.js';
import { ghost, loadedMass } from '../game/loading.js';
import { fragTxt } from './common.js';
import { tool, offered, stockLeft, usedCount, equipCost, EQUIP_BY_ID } from '../equipment/index.js';

/** @param onSelect (type|null) => void · @param onEquip (toolId|null) => void */
export function renderInv(onSelect, onEquip) {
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
    r.innerHTML = `<div class="em">${d.emoji}</div><div class="nm"><b>${d.name}</b><small>${d.mass}kg · ${fragTxt(d.str)} · 운송료 ${fmt(d.fee)}</small>${d.traits.length ? `<div class="traits">${d.traits.join(" · ")}</div>` : ""}${reqLeft ? `<div class="req">★ 필수 ${reqLeft}개 남음</div>` : ''}</div><div class="cnt">${left.length}<small style="opacity:.6">/${all.length}</small></div>`;
    r.onclick = () => { if (left.length) onSelect(ghost.type === t ? null : t); };
    el.appendChild(r);
  }
  renderEquip(onEquip); renderGuide();
}

/** Equipment the contract hands out (hidden when it has none). */
function renderEquip(onEquip) {
  const el = $('#equipBox'), off = offered(); el.classList.toggle('hide', !off.length); el.innerHTML = '';
  if (!off.length) return;
  el.insertAdjacentHTML('beforeend', '<h4>🧰 장비 <small>대여료는 정산 때 빠져요 · 우클릭: 빼기</small></h4>');
  for (const [e, n] of off) {
    const left = stockLeft(e.id), r = document.createElement('div');
    r.className = 'row' + (tool.id === e.id ? ' sel' : '') + (left ? '' : ' done');
    r.innerHTML = `<div class="em">${e.emoji}</div><div class="nm"><b>${e.name}</b><small>개당 ${fmt(e.cost)}</small></div><div class="cnt">${left}<small style="opacity:.6">/${n}</small></div>`;
    r.onclick = () => { if (left || tool.id === e.id) onEquip(tool.id === e.id ? null : e.id); };
    el.appendChild(r);
  }
}

/** Tutorial checklist of a contract that teaches equipment (`guide` in contracts.js). */
export const guideDone = () => (CONTRACTS[ctx.curIdx].guide || []).every(g => usedCount(g.tool) > 0);
function renderGuide() {
  const el = $('#guide'), list = CONTRACTS[ctx.curIdx].guide || []; el.classList.toggle('hide', !list.length);
  el.innerHTML = list.length ? '<h4>📘 장비 익히기</h4>' + list.map(g => {
    const done = usedCount(g.tool) > 0, e = EQUIP_BY_ID[g.tool];
    return `<div class="gstep ${done ? 'done' : ''}"><span class="ck">${done ? '✅' : '⬜'}</span><span>${e.emoji} ${g.text}</span></div>`;
  }).join('') : '';
}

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
    el.innerHTML = `<b>${e.emoji} ${e.name}</b><br>${e.help}<br><small>개당 ${fmt(e.cost)} · 남은 수 ${stockLeft(e.id)}</small>`;
    return;
  }
  if (!ghost.type) { el.classList.add('hide'); return; }
  const d = ITEMS[ghost.type]; el.classList.remove('hide');
  el.innerHTML = `<b>${d.emoji} ${d.name}</b><br>${d.size.x.toFixed(2)}×${d.size.y.toFixed(2)}×${d.size.z.toFixed(2)}m<br>${d.mass}kg · ${fragTxt(d.str)}<br>물건 가치 ${fmt(d.value)}${d.traits.length ? "<br>" + d.traits.join("<br>") : ""}`;
}
