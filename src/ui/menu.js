// Contract board and garage (upgrade shop).
import { $, fmt } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { UPGRADES } from '../data/progression.js';
import { save } from '../systems/save.js';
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

/** @param onPick (index) => void */
export function renderContracts(onPick) {
  const el = $('#contracts'); el.innerHTML = '';
  CONTRACTS.forEach((c, i) => {
    const lock = lockState(i), unlocked = lock.open; const stars = save.best[c.id] || 0;
    const n = c.items.reduce((a, x) => a + x[1], 0);
    const d = document.createElement('div'); d.className = 'card' + (unlocked ? '' : ' locked');
    d.innerHTML = `<div class="cardTop"><span class="cnum">계약 #${i + 1}</span><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></div>
      <h3>${c.title}</h3><div class="client">${c.client}</div><p>${c.desc}</p><div class="tags">${hazTags(c)}</div>
      <div class="cardFoot"><span>계약금 <b>${fmt(c.base)}</b></span><span>화물 ${n}개</span></div>${unlocked ? '' : lockHtml(lock.reqs)}`;
    if (unlocked) d.onclick = () => onPick(i);
    el.appendChild(d);
  });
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
