// Paged tutorials shown over the loading screen the first time a contract is played:
//   · controls  — contract #1 (`tutorial: 'controls'`): how to load, look around, depart and watch the drive
//   · equipment — any contract with a `guide` (#5): each tool it hands out, how to use it, what to try
// Both reuse the welcome panel's look (`.wc*` classes) in one shared panel (#tut). What has been
// seen is kept in the UI preference `tutSeen` ({ controls: true, 'equip:c5': true }); the 📖 / 📘
// buttons on the loading screen open them again.
import { $, fmt } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getPref, setPref } from '../systems/save.js';
import { EQUIP_BY_ID } from '../equipment/index.js';

const SEEN = 'tutSeen';
let page = 0, pages = 0, curKey = null;

export const tutorialOpen = () => !$('#tut').classList.contains('hide');

export function initTutorial() {
  $('#tutBack').onclick = () => { Snd.click(); show(page - 1); };
  $('#tutNext').onclick = () => { Snd.click(); show(page + 1); };
  $('#tutGo').onclick = () => { Snd.click(); closeTutorial(); };
  $('#tutSkip').onclick = () => { Snd.click(); closeTutorial(); };
  addEventListener('keydown', e => {
    if (!tutorialOpen()) return;
    const k = e.key;
    if (k === 'Escape') closeTutorial();
    else if (k === 'ArrowRight' || k === 'Enter') { if (page < pages - 1) show(page + 1); else if (k === 'Enter') closeTutorial(); }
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
  open('controls', '조작법', [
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

// ---------------------------------------------------------------- equipment (#5)
export function openEquipTutorial(c) {
  const tools = c.guide.map(g => ({ g, e: EQUIP_BY_ID[g.tool] }));
  const intro = `<section class="wcPage">
      <div class="etHero" aria-hidden="true">${tools.map(t => `<span>${t.e.emoji}</span>`).join('')}</div>
      <h2>새 장비가 생겼어요! 🧰</h2>
      <p class="wcText">이번 계약부터 짐을 붙잡아 줄 <b>장비</b>를 빌려 쓸 수 있어요.<br>적재 화면 왼쪽 <b>🧰 장비</b> 목록에서 고른 뒤, 트럭을 클릭해 써요.</p>
      <ul class="etNotes">
        <li>💸 대여료는 정산할 때 빠져요</li>
        <li>🖱️ 우클릭하면 다시 빼요</li>
        <li>🔄 Q/E로 방향을 바꿔요</li>
      </ul>
    </section>`;
  const toolPages = tools.map(({ g, e }, i) => `<section class="wcPage">
      <div class="etHead"><span class="wcIco etBig">${e.emoji}</span><div><small>장비 ${i + 1} / ${tools.length}</small><h2>${e.name}</h2><span class="etCost">개당 ${fmt(e.cost)}</span></div></div>
      <p class="etHow">${e.help}</p>
      <div class="etTry"><b>🎯 이번 계약에서 해 보기</b><p>${g.text}</p></div>
    </section>`);
  open('equip:' + c.id, '장비 사용법', [intro, ...toolPages], '실어 볼게요! 📦');
}

// ---------------------------------------------------------------- shared panel
function open(key, label, html, goLabel) {
  curKey = key; pages = html.length;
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
