// Equipment tutorial: the first time a contract with a `guide` (#5) is started, a
// short paged panel shows each tool it hands out — what it is for, how to use it,
// and what to try with it on this contract. It reuses the welcome panel's look
// (`.wc*` classes). Seen contracts are kept in the UI preference `guideSeen`;
// the 📘 button in the equipment list opens it again.
import { $, fmt } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { getPref, setPref } from '../systems/save.js';
import { EQUIP_BY_ID } from '../equipment/index.js';

let page = 0, pages = 0, cur = null;

export const equipTutOpen = () => !$('#eqTut').classList.contains('hide');

export function initEquipTutorial() {
  $('#etBack').onclick = () => { Snd.click(); show(page - 1); };
  $('#etNext').onclick = () => { Snd.click(); show(page + 1); };
  $('#etGo').onclick = () => { Snd.click(); closeEquipTutorial(); };
  $('#etSkip').onclick = () => { Snd.click(); closeEquipTutorial(); };
  addEventListener('keydown', e => {
    if (!equipTutOpen()) return;
    const k = e.key;
    if (k === 'Escape') closeEquipTutorial();
    else if (k === 'ArrowRight' || k === 'Enter') { if (page < pages - 1) show(page + 1); else if (k === 'Enter') closeEquipTutorial(); }
    else if (k === 'ArrowLeft') { if (page > 0) show(page - 1); }
    e.preventDefault(); e.stopImmediatePropagation();   // no rotate / hotkeys on the loading screen behind
  }, true);
  addEventListener('resize', () => { if (equipTutOpen()) fit(); });
}

/** Opens the tutorial for contract c the first time it is played (when it has a guide). */
export function maybeEquipTutorial(c) {
  if (!c.guide?.length || getPref('guideSeen', {})[c.id]) return;
  openEquipTutorial(c);
}

export function openEquipTutorial(c) {
  cur = c;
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
    </section>`).join('');
  pages = tools.length + 1;
  const slide = $('#etSlide');
  slide.innerHTML = intro + toolPages;
  slide.style.width = pages * 100 + '%';
  slide.querySelectorAll('.wcPage').forEach(p => { p.style.width = 100 / pages + '%'; });
  $('#etDots').innerHTML = '<i></i>'.repeat(pages);
  $('#eqTut').classList.remove('hide');
  show(0, true);
}

export function closeEquipTutorial() {
  if (cur) setPref('guideSeen', { ...getPref('guideSeen', {}), [cur.id]: true });
  const w = $('#eqTut'); w.classList.add('closing');
  setTimeout(() => { w.classList.add('hide'); w.classList.remove('closing'); }, 220);
}

function fit() { $('#etPanel .wcTrack').style.height = $('#etSlide').children[page].offsetHeight + 'px'; }

function show(n, instant = false) {
  page = Math.max(0, Math.min(pages - 1, n));
  const box = $('#etPanel'), last = page === pages - 1;
  box.classList.toggle('noAnim', instant);
  $('#etSlide').style.transform = `translateX(${-100 * page / pages}%)`;
  [...$('#etSlide').children].forEach((p, i) => { p.inert = i !== page; p.style.opacity = i === page ? 1 : 0; });
  $('#etDots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === page));
  $('#etBack').classList.toggle('hide', page === 0);
  $('#etNext').classList.toggle('hide', last);
  $('#etGo').classList.toggle('hide', !last);
  fit();
  (last ? $('#etGo') : $('#etNext')).focus({ preventScroll: true });
}
