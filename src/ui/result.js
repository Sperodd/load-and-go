// Result screen rendering.
import { $, fmt } from '../core/util.js';
import { icon, stars } from './icons.js';
import { art } from './art.js';

/** @param r settlement result · @param handlers { retry, garage, menu } */
export function renderResult(r, nextUnlocked, handlers) {
  let rows = '';
  for (const { item: it, status, fee, pen } of r.rows) {
    const d = it.def, star = it.required ? ` <span class="req">${icon('star', { fill: true })}</span>` : '';
    if (status === 'missingRequired') { rows += `<tr><td>${art(d.art)} ${d.name}${star}</td><td class="bad">필수인데 안 실음</td><td class="r">-</td><td class="r">-</td></tr>`; continue; }
    const st = status === 'lost' ? '<span class="bad">낙하·분실</span>'
      : status === 'broken' ? '<span class="bad">파손</span>'
      : (1 - it.damage) > .97 ? '<span class="ok">완벽</span>'
      : `<span style="color:${1 - it.damage > .6 ? '#ffd23f' : '#ff8a5a'}">손상 ${Math.round(it.damage * 100)}%</span>`;
    rows += `<tr><td>${art(d.art)} ${d.name}${star}</td><td>${st}</td><td class="r">${fee ? '+' + fmt(fee) : '-'}</td><td class="r">${pen ? '<span class="bad">-' + fmt(pen) + '</span>' : '-'}</td></tr>`;
  }
  const lk = Object.entries(r.notLoaded);
  if (lk.length) rows += `<tr style="opacity:.55"><td colspan="4">${icon('ban')} 못 실은 짐: ${lk.map(([n, k]) => `${n} ×${k}`).join(', ')}</td></tr>`;
  const msg = r.reqOK ? (r.stars === 3 ? '완벽한 운송이었어요. 의뢰인이 별점 5점 리뷰를 남겼습니다.' : '무사히 도착했지만 아쉬운 부분이 있어요.') : '필수 화물이 실리지 않았거나, 떨어졌거나, 파손됐습니다.';
  $('#resultBody').innerHTML = `<div class="rhead"><h2 class="${r.reqOK ? 'ok' : 'bad'}">${r.reqOK ? '배송 성공!' : '계약 실패'}</h2>
    <div class="rs">${stars(r.stars)}</div><p>${msg}</p></div>
    <table><tr><th>화물</th><th>상태</th><th class="r">운송료</th><th class="r">배상금</th></tr>${rows}</table>
    <div class="sum"><span>계약금 ${r.reqOK ? '' : '(실패: 지급 안 됨)'}</span><b>${fmt(r.base)}</b><span>운송료 합계</span><b>+${fmt(r.fees)}</b><span>파손·분실 배상</span><b class="bad">-${fmt(r.comp)}</b>${r.equip ? `<span>${icon('toolbox')} 장비 대여료</span><b class="bad">-${fmt(r.equip)}</b>` : ''}
    <span class="tot">최종 수익</span><b class="tot ${r.total >= 0 ? 'ok' : 'bad'}">${r.total >= 0 ? '+' : ''}${fmt(r.total)}</b></div>
    <div class="rbtns"><button id="rRetry">${icon('rotate-ccw')} 다시 하기</button><button id="rGarage">${icon('wrench')} 차고</button><button id="rMenu" class="primary">${nextUnlocked ? '다음 계약 보기' : '계약 게시판'} ${icon('arrow-right')}</button></div>`;
  $('#rRetry').onclick = handlers.retry;
  $('#rGarage').onclick = handlers.garage;
  $('#rMenu').onclick = handlers.menu;
}
