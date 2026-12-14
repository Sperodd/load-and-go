// Garage tabs (성능 업그레이드 / 꾸미기) and the 꾸미기 shop: company name, then one section per slot (data/cosmetics.js SLOTS).
// Picking an item tries it on the truck behind the panel; owned items are worn at once,
// others show a buy button. Leaving the tab or the garage takes the preview off again.
import { $, fmt } from '../core/util.js';
import { ctx } from '../core/ctx.js';
import { save } from '../systems/save.js';
import { SLOTS, inSlot, equipped, owns, companyName, truckLook, DEFAULT_NAME, NAME_MAX } from '../data/cosmetics.js';
import { reqsState } from '../game/unlock.js';
import { icon } from './icons.js';

let tab = 'upg', H = null, slot = SLOTS[0].k;   // slot: the part shown in the 꾸미기 tab
const preview = {};            // { paint, rim: id of a not-owned item being tried on, name: text being typed }
const css = c => '#' + c.toString(16).padStart(6, '0');

/**
 * Show a garage tab.
 * @param t 'upg' | 'cos'
 * @param handlers { buy(item), equip(item), rename(text), preview(look) } (game/flow.js)
 */
export function showGarageTab(t, handlers = H) {
  tab = t; H = handlers;
  clearPreview();
  for (const b of document.querySelectorAll('#garageTabs button')) b.classList.toggle('on', b.dataset.tab === t);
  $('#upgrades').classList.toggle('hide', t !== 'upg');
  $('#cosmetics').classList.toggle('hide', t !== 'cos');
  $('#garage .gpanel').classList.toggle('side', t === 'cos');
  if (t === 'cos') renderCosmetics();
  measureInset();
}

/** Garage closed: no preview, camera back to the middle. */
export function leaveGarage() { clearPreview(); ctx.viewInsetR = 0; }

function clearPreview() {
  for (const k in preview) delete preview[k];
  H?.preview(truckLook());
}
const tryOn = () => H.preview(truckLook(preview));

/** How much of the screen the side panel covers, for the menu camera. */
function measureInset() {
  const p = $('#garage .gpanel'), open = tab === 'cos' && !$('#garage').classList.contains('hide');
  ctx.viewInsetR = open ? innerWidth - p.getBoundingClientRect().left : 0;
}
addEventListener('resize', () => { if (tab === 'cos') measureInset(); });

function renderCosmetics() {
  const el = $('#cosmetics'), keep = el.querySelector('.cosName input');
  const typing = keep && document.activeElement === keep;
  el.innerHTML = '';
  el.appendChild(nameSection());
  el.appendChild(slotChips());
  el.appendChild(slotSection(SLOTS.find(s => s.k === slot) ?? SLOTS[0]));
  if (typing) el.querySelector('.cosName input').focus();
}

// ---- one chip per part; switching takes off what was being tried on elsewhere
function slotChips() {
  const d = document.createElement('div'); d.className = 'cosChips';
  for (const s of SLOTS) {
    const b = document.createElement('button');
    b.className = s.k === slot ? 'on' : ''; b.innerHTML = `${icon(s.icon)} ${s.name}`;
    b.onclick = () => {
      if (s.k === slot) return;
      for (const k of SLOTS.map(x => x.k)) delete preview[k];
      slot = s.k; tryOn(); renderCosmetics();
      $('#cosmetics').closest('.gpanel').scrollTop = 0;
    };
    d.appendChild(b);
  }
  return d;
}

// ---- company name on the doors (free)
function nameSection() {
  const d = document.createElement('div'); d.className = 'cosSec';
  d.innerHTML = `<div class="cosHead"><i>${icon('tag')}</i>회사 이름<small>문에 적히는 로고 · 무료</small></div>
    <form class="cosName"><input maxlength="${NAME_MAX}" spellcheck="false" autocomplete="off" aria-label="회사 이름"><button type="submit">적용</button></form>`;
  const inp = d.querySelector('input'), btn = d.querySelector('button');
  inp.placeholder = DEFAULT_NAME; inp.value = preview.name ?? save.cos.name;   // player text: value only, never innerHTML
  const dirty = () => btn.classList.toggle('primary', (inp.value.trim() || DEFAULT_NAME) !== companyName());
  inp.oninput = () => { preview.name = inp.value; tryOn(); dirty(); };
  dirty();
  inp.onkeydown = e => e.stopPropagation();                        // typing Q/E/R/F/Esc must not reach the game keys
  d.querySelector('form').onsubmit = e => {
    e.preventDefault(); delete preview.name; H.rename(inp.value);
    inp.value = save.cos.name; tryOn(); dirty(); inp.blur();
  };
  return d;
}

// ---- one slot: swatches, then what the picked one costs
function slotSection(s) {
  const d = document.createElement('div'); d.className = 'cosSec';
  const worn = equipped(s.k), cab = truckLook(preview).colors.cab;
  const col = (c, k) => { const v = c.colors?.[k]; return v === 'cab' ? cab : v; };
  d.innerHTML = `<div class="cosHead"><i>${icon(s.icon)}</i>${s.name}<small>${s.desc}</small></div><div class="swatches"></div><div class="cosBuy"></div>`;
  const row = d.querySelector('.swatches'), buy = d.querySelector('.cosBuy');
  for (const c of inSlot(s.k)) {
    const lock = reqsState(c.unlock), mine = owns(c), picked = (preview[s.k] ?? worn.id) === c.id;
    const main = col(c, s.keys[0]), corner = s.keys[1] && col(c, s.keys[1]);
    const b = document.createElement('button');
    b.className = `sw ${s.k}${picked ? ' sel' : ''}${c.id === worn.id ? ' worn' : ''}${!lock.open && !mine ? ' locked' : ''}${(c.metal ?? 0) >= .6 ? ' shiny' : ''}`;
    if (main != null) b.style.setProperty('--c', css(main));
    if (corner != null && corner !== main) b.style.setProperty('--c2', css(corner));
    b.innerHTML = `<i class="dot"></i><span>${c.name}</span><small>${c.id === worn.id ? `${icon('check')} 장착 중` : mine ? '보유' : !lock.open ? `${icon('lock')} 잠김` : fmt(c.price)}</small>`;
    b.onclick = () => pick(s, c);
    row.appendChild(b);
  }
  const p = preview[s.k] && inSlot(s.k).find(c => c.id === preview[s.k]);
  if (p) {
    const lock = reqsState(p.unlock), poor = save.money < p.price;
    buy.innerHTML = `<div class="cbInfo"><b>${p.name}</b> 입어 보는 중${lock.open && poor ? `<div class="cbPoor">${fmt(p.price - save.money)} 더 있어야 살 수 있어요</div>` : ''}${lock.open ? '' : `<div class="cbReq">${lock.reqs.map(r => `<span class="${r.ok ? 'ok' : ''}">${r.ok ? icon('check') : icon('lock')} ${r.text}</span>`).join('')}</div>`}</div>
      <button class="cbCancel">${icon('x')} 취소</button>
      <button class="primary cbGo" ${!lock.open || poor ? 'disabled' : ''}>${lock.open ? `구매 · ${fmt(p.price)}` : `${icon('lock')} 잠김`}</button>`;
    buy.querySelector('.cbCancel').onclick = () => { delete preview[s.k]; tryOn(); renderCosmetics(); };
    buy.querySelector('.cbGo').onclick = () => { delete preview[s.k]; H.buy(p); tryOn(); renderCosmetics(); };
  }
  return d;
}

function pick(s, c) {
  if (owns(c)) { delete preview[s.k]; if (equipped(s.k).id !== c.id) H.equip(c); }
  else preview[s.k] = c.id;
  tryOn(); renderCosmetics();
}
