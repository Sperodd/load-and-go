// Paged tutorials shown over the loading screen the first time a contract is played:
//   · controls  — contract #1 (`tutorial: 'controls'`): how to load, look around, depart and watch the drive
//   · equipment — any contract with a `guide` (#5): each tool it hands out, how to use it, what to try
//   · garage    — over the result screen after contract #1 is cleared the first time: upgrades, go to the garage
// Both reuse the welcome panel's look (`.wc*` classes) in one shared panel (#tut). What has been
// seen is kept in the UI preference `tutSeen` ({ controls: true, 'equip:c5': true }); the 📖 / 📘
// buttons on the loading screen open them again.
import { $, fmt } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getPref, setPref } from '../systems/save.js';
import { EQUIP_BY_ID } from '../equipment/index.js';
import { IS_TOUCH } from '../systems/graphics.js';
import { UPGRADES } from '../data/progression.js';
import { icon } from './icons.js';
import { art } from './art.js';

const SEEN = 'tutSeen';
let page = 0, pages = 0, curKey = null, goAction = null;   // goAction: what the last page's main button does besides closing

export const tutorialOpen = () => !$('#tut').classList.contains('hide');

export function initTutorial() {
  $('#tutBack').onclick = () => { Snd.click(); show(page - 1); };
  $('#tutNext').onclick = () => { Snd.click(); show(page + 1); };
  $('#tutGo').onclick = () => { Snd.click(); const go = goAction; closeTutorial(); go?.(); };
  $('#tutSkip').onclick = () => { Snd.click(); closeTutorial(); };
  addEventListener('keydown', e => {
    if (!tutorialOpen()) return;
    const k = e.key;
    if (k === 'Escape') closeTutorial();
    else if (k === 'ArrowRight' || k === 'Enter') { if (page < pages - 1) show(page + 1); else if (k === 'Enter') $('#tutGo').click(); }
    else if (k === 'ArrowLeft') { if (page > 0) show(page - 1); }
    e.preventDefault(); e.stopImmediatePropagation();   // no rotate / hotkeys on the loading screen behind
  }, true);
  addEventListener('resize', () => { if (tutorialOpen()) fit(); });
}

/** On entering contract c: its tutorial, the first time only (controls first, then equipment). */
export function maybeContractTutorial(c) {
  const seen = getPref(SEEN, {});
  if (c.tutorial === 'controls' && !seen.controls) openControlsTutorial();
  else if (c.guide?.length && !seen['equip:' + c.id]) openEquipTutorial(c);
}

// ---------------------------------------------------------------- controls (#1)
const row = (keys, text) => `<li><span class="ctlKeys">${keys}</span><span>${text}</span></li>`;
const k = s => `<kbd>${s}</kbd>`;

export function openControlsTutorial() {
  open('controls', '조작법', IS_TOUCH ? touchPages() : [
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">🖱️ → 📦 → 🚚</div>
      <h2>먼저, 짐을 실어요</h2>
      <p class="wcText">운전은 자동이에요. 여러분의 일은 <b>짐을 잘 싣는 것</b>!</p>
      <ol class="ctlSteps">
        <li><span class="wcIco">📋</span><div><b>짐 고르기</b><p>왼쪽 목록에서 실을 짐을 클릭해요.</p></div></li>
        <li><span class="wcIco">🖱️</span><div><b>내려놓기</b><p>트럭 적재함을 클릭하면 그 자리에 놓여요.</p></div></li>
        <li><span class="wcIco">↩️</span><div><b>다시 빼기</b><p>실은 짐을 우클릭하면 목록으로 돌아와요.</p></div></li>
      </ol>
    </section>`,
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">🔄 📐 👀</div>
      <h2>돌리고, 둘러보고</h2>
      <ul class="ctlKeysList">
        ${row(k('Q') + k('E'), '짐을 좌우로 돌려요')}
        ${row(k('R') + k('F'), '짐을 세우거나 눕혀요')}
        ${row(k('드래그'), '트럭 주위로 시점을 돌려요')}
        ${row(k('휠'), '가까이 / 멀리 보기')}
        ${row(k('Esc'), '고른 짐·장비 선택 취소')}
      </ul>
      <p class="ctlTip">💡 무거운 짐은 아래·앞쪽에, 깨지는 짐은 흔들리지 않게!</p>
    </section>`,
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">🚚 💨 🏁</div>
      <h2>출발! 그리고 지켜보기</h2>
      <ul class="ctlKeysList">
        ${row('<span class="ctlBtn">🚚 출발!</span>', '다 실었으면 오른쪽 아래 버튼을 눌러요')}
        ${row(k('X'), '배속 바꾸기 (1x → 2x → 4x)')}
        ${row(k('C'), '카메라 시점 바꾸기')}
        ${row('<span class="ctlTag">🎯 G 미터</span>', '왼쪽 아래: 짐이 받는 힘이 보여요')}
        ${row(k('H') + k('Esc'), '도움말 접기 · 일시정지')}
      </ul>
      <p class="ctlTip">💡 짐이 덜 상할수록 별과 보수가 늘어나요.</p>
    </section>`,
  ], '실어 볼게요! 📦');
}

/** The same three pages for fingers (phones and tablets): drag / tap / long press and the on-screen buttons. */
const t = s => `<span class="ctlTag">${s}</span>`;
function touchPages() {
  return [
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">☝️ → 📦 → 🚚</div>
      <h2>먼저, 짐을 실어요</h2>
      <p class="wcText">운전은 자동이에요. 여러분의 일은 <b>짐을 잘 싣는 것</b>!</p>
      <ol class="ctlSteps">
        <li><span class="wcIco">📋</span><div><b>짐 고르기</b><p>아래 짐 목록에서 실을 짐을 톡 눌러요.</p></div></li>
        <li><span class="wcIco">☝️</span><div><b>끌어서 놓기</b><p>적재함 위로 끌다가 손을 떼면 놓여요. 톡 누른 뒤 <b>✔ 여기에 놓기</b>도 돼요.</p></div></li>
        <li><span class="wcIco">✋</span><div><b>다시 빼기</b><p>실은 짐을 길게 누르면 목록으로 돌아와요.</p></div></li>
      </ol>
    </section>`,
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">🔄 📐 👀</div>
      <h2>돌리고, 둘러보고</h2>
      <ul class="ctlKeysList">
        ${row(t('↶') + t('↷'), '왼쪽 버튼으로 짐을 좌우로 돌려요')}
        ${row(t('⤵') + t('⤸'), '짐을 앞뒤·옆으로 눕히거나 세워요')}
        ${row(t('✌️ 끌기'), '두 손가락으로 끌어 시점을 돌려요')}
        ${row(t('🤏 벌리기'), '두 손가락을 벌리고 오므려 줌')}
        ${row(t('✕ 취소'), '고른 짐·장비 내려놓기')}
      </ul>
      <p class="ctlTip">💡 무거운 짐은 아래·앞쪽에, 깨지는 짐은 흔들리지 않게!</p>
    </section>`,
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">🚚 💨 🏁</div>
      <h2>출발! 그리고 지켜보기</h2>
      <ul class="ctlKeysList">
        ${row('<span class="ctlBtn">🚚 출발!</span>', '다 실었으면 오른쪽 아래 버튼을 눌러요')}
        ${row(t('⏩ 1x'), '배속 바꾸기 (1x → 2x → 4x)')}
        ${row(t('🎥 시점'), '카메라 시점 바꾸기')}
        ${row(t('🎯 G 미터'), '왼쪽 아래: 짐이 받는 힘이 보여요')}
        ${row(t('⚙️'), '일시정지 · 설정')}
      </ul>
      <p class="ctlTip">💡 배속·시점 버튼은 🎮 조작 패널을 펼치면 나와요.</p>
    </section>`,
  ];
}

// ---------------------------------------------------------------- garage (after the first clear of #1)
/** True once, the first time contract #1 is cleared (then remembered in `tutSeen.garage`). */
export const garageGuideDue = () => !getPref(SEEN, {}).garage;

/** @param money what the player has now · @param upg owned levels (save.upg) · @param onGo opens the garage */
export function openGarageGuide(money, upg, onGo) {
  // the upgrades the player can afford right now (next level of each), cheapest first
  const next = UPGRADES.map(u => ({ u, lv: u.levels[upg[u.k] + 1] })).filter(x => x.lv);
  const can = next.filter(x => x.lv[1] <= money).sort((a, b) => a.lv[1] - b.lv[1]);
  const tip = (ico, name, text) => `<li><span class="wcIco">${ico}</span><div><b>${name}</b><p>${text}</p></div></li>`;
  open('garage', '차고 안내', [
    `<section class="wcPage">
      <div class="ctlHero" aria-hidden="true">💰 → 🔧 → 🚚✨</div>
      <h2>첫 배달 성공! 이제 차고로 가 볼까요?</h2>
      <p class="wcText">번 돈으로 <b>🔧 차고</b>에서 트럭을 업그레이드할 수 있어요.<br>짐이 덜 흔들리고, 덜 미끄러지고, 덜 깨져요.</p>
      <ul class="wcTips">
        ${tip('🛞', '서스펜션', '방지턱과 덜컹거리는 길의 충격을 흡수해요.')}
        ${tip('🟫', '미끄럼 방지 매트', '급정거와 커브에서 짐이 덜 미끄러져요.')}
        ${tip('🫧', '포장재', '깨지기 쉬운 짐이 훨씬 튼튼해져요.')}
        ${tip('🧱', '적재함 펜스', '짐이 옆으로 넘어가지 않게 막아요.')}
      </ul>
      <p class="ctlTip">${can.length
        ? `💡 지금 가진 돈 <b>${fmt(money)}</b>으로 바로 살 수 있어요: ${can.slice(0, 3).map(x => `${icon(x.u.icon)} ${x.lv[0]} (${fmt(x.lv[1])})`).join(' · ')}${can.length > 3 ? ` 외 ${can.length - 3}개` : ''}`
        : `💡 지금 가진 돈은 <b>${fmt(money)}</b>. 가장 싼 업그레이드는 ${fmt(Math.min(...next.map(x => x.lv[1])))}부터예요.`}
        <br>차고는 결과 화면이나 계약 게시판의 <b>🔧 차고</b> 버튼으로 언제든 갈 수 있어요.</p>
    </section>`,
  ], '🔧 차고 가 보기', onGo);
}

// ---------------------------------------------------------------- equipment (#5)
export function openEquipTutorial(c) {
  const tools = c.guide.map(g => ({ g, e: EQUIP_BY_ID[g.tool] }));
  const intro = `<section class="wcPage">
      <div class="etHero" aria-hidden="true">${tools.map(t => `<span>${art(t.e.art)}</span>`).join('')}</div>
      <h2>새 장비가 생겼어요! 🧰</h2>
      <p class="wcText">이번 계약부터 짐을 붙잡아 줄 <b>장비</b>를 빌려 쓸 수 있어요.<br>${IS_TOUCH ? '아래 짐 목록 오른쪽 끝' : '적재 화면 왼쪽'} <b>🧰 장비</b> 목록에서 고른 뒤, 트럭을 ${IS_TOUCH ? '톡 눌러' : '클릭해'} 써요.</p>
      <ul class="etNotes">
        <li>💸 대여료는 정산할 때 빠져요</li>
        <li>${IS_TOUCH ? '✋ 길게 누르면 다시 빼요' : '🖱️ 우클릭하면 다시 빼요'}</li>
        <li>${IS_TOUCH ? '🔄 ↶ ↷ 버튼으로 방향을 바꿔요' : '🔄 Q/E로 방향을 바꿔요'}</li>
      </ul>
    </section>`;
  const toolPages = tools.map(({ g, e }, i) => `<section class="wcPage">
      <div class="etHead"><span class="wcIco etBig">${art(e.art)}</span><div><small>장비 ${i + 1} / ${tools.length}</small><h2>${e.name}</h2><span class="etCost">개당 ${fmt(e.cost)}</span></div></div>
      <p class="etHow">${e.help}</p>
      <div class="etTry"><b>🎯 이번 계약에서 해 보기</b><p>${g.text}</p></div>
    </section>`);
  open('equip:' + c.id, '장비 사용법', [intro, ...toolPages], '실어 볼게요! 📦');
}

// ---------------------------------------------------------------- shared panel
function open(key, label, html, goLabel, onGo = null) {
  curKey = key; pages = html.length; goAction = onGo;
  const slide = $('#tutSlide');
  slide.innerHTML = html.join('');
  slide.style.width = pages * 100 + '%';
  slide.querySelectorAll('.wcPage').forEach(p => { p.style.width = 100 / pages + '%'; });
  $('#tutDots').innerHTML = '<i></i>'.repeat(pages);
  $('#tutGo').textContent = goLabel;
  $('#tutPanel').setAttribute('aria-label', label);
  $('#tut').classList.remove('hide');
  show(0, true);
}

export function closeTutorial() {
  if (curKey) setPref(SEEN, { ...getPref(SEEN, {}), [curKey]: true });
  const w = $('#tut'); w.classList.add('closing');
  setTimeout(() => { w.classList.add('hide'); w.classList.remove('closing'); }, 220);
}

function fit() { $('#tutPanel .wcTrack').style.height = $('#tutSlide').children[page].offsetHeight + 'px'; }

function show(n, instant = false) {
  page = Math.max(0, Math.min(pages - 1, n));
  const box = $('#tutPanel'), last = page === pages - 1;
  box.classList.toggle('noAnim', instant);
  $('#tutSlide').style.transform = `translateX(${-100 * page / pages}%)`;
  [...$('#tutSlide').children].forEach((p, i) => { p.inert = i !== page; p.style.opacity = i === page ? 1 : 0; });
  $('#tutDots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === page));
  $('#tutBack').classList.toggle('hide', page === 0);
  $('#tutNext').classList.toggle('hide', last);
  $('#tutGo').classList.toggle('hide', !last);
  fit();
  (last ? $('#tutGo') : $('#tutNext')).focus({ preventScroll: true });
}
