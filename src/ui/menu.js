// Contract board and garage (upgrade shop).
import { $, fmt } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { UPGRADES } from '../data/progression.js';
import { save } from '../systems/save.js';

function hazTags(c) {
  const t = [{ city: '🏙 시내', hill: '⛰ 언덕길', coast: '🌊 해안도로', snow: '❄ 눈길' }[c.theme]];
  if (c.bumps?.length) t.push(`🚧 방지턱 ×${c.bumps.length}`);
  if (c.potholes?.length) t.push(`🕳 포트홀 ×${c.potholes.length}`);
  if (c.wind?.length) t.push('💨 강풍');
  if (c.rough?.length) t.push('〰 비포장');
  t.push(`⏱ ${c.kmh}km/h`);
  return t.map(x => `<span>${x}</span>`).join('');
}

/** @param onPick (index) => void */
export function renderContracts(onPick) {
  const el = $('#contracts'); el.innerHTML = '';
  CONTRACTS.forEach((c, i) => {
    const unlocked = i === 0 || save.cleared[CONTRACTS[i - 1].id]; const stars = save.best[c.id] || 0;
    const n = c.items.reduce((a, x) => a + x[1], 0);
    const d = document.createElement('div'); d.className = 'card' + (unlocked ? '' : ' locked');
    d.innerHTML = `<div class="cardTop"><span class="cnum">계약 #${i + 1}</span><span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></div>
      <h3>${c.title}</h3><div class="client">${c.client}</div><p>${c.desc}</p><div class="tags">${hazTags(c)}</div>
      <div class="cardFoot"><span>계약금 <b>${fmt(c.base)}</b></span><span>화물 ${n}개</span></div>${unlocked ? '' : '<div class="lock">🔒 이전 계약을 성공하면 열려요</div>'}`;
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
