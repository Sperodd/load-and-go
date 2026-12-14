// Game flow / state machine: menu → tour → load → drive → arrive → result.
import { gfxLevel } from '../systems/graphics.js';
import { ctx, DS } from '../core/ctx.js';
import { $, V3 } from '../core/util.js';
import { on } from '../core/events.js';
import { CONTRACTS, BOARD_N, refreshDaily } from '../data/contracts.js';
import { DAILY_PREFIX } from '../data/daily.js';
import { save, persist, getPref, setPref } from '../systems/save.js';
import { Snd } from '../systems/audio.js';
import { camera, controls } from '../render/stage.js';
import { tintItem } from '../render/itemVisual.js';
import { buildCourse } from '../world/course.js';
import { buildTruck, setTruckPose, applyLivery } from '../world/truck.js';
import { owns, cleanName, DEFAULT_NAME, SLOTS } from '../data/cosmetics.js';
import { createLocalWorld, createFallenWorld } from '../physics/worlds.js';
import { prepareProfile, resetDrive } from './drive.js';
import { makeItems, clearItems, selectType, selectEquip, ghost } from './loading.js';
import { equipCost, usedCount, EQUIP_BY_ID } from '../equipment/index.js';
import { resetCamLook } from './camera.js';
import { startTour, stopTour } from './tour.js';
import { settle } from './settlement.js';
import { isUnlocked, reqsState } from './unlock.js';
import { departChecks } from '../mechanics/index.js';
import { showScreen, updateMoney, toast, floater, confirmBox, hideConfirm } from '../ui/common.js';
import { renderContracts, renderGarage } from '../ui/menu.js';
import { showGarageTab, leaveGarage } from '../ui/cosmetics.js';
import { renderInv, renderLoadStats, renderGhostInfo, guideDone } from '../ui/loadHud.js';
import { buildRouteBar, renderCargo } from '../ui/driveHud.js';
import { renderResult } from '../ui/result.js';
import { icon } from '../ui/icons.js';
import { maybeContractTutorial, garageGuideDue, openGarageGuide } from '../ui/tutorial.js';
import { art } from '../ui/art.js';

// ---- simulation → UI wiring
export function refreshLoadUI() { renderInv(pickType, pickEquip); renderLoadStats(); renderGhostInfo(); guideCheer(); }
function pickType(t) { Snd.click(); selectType(t); }
function pickEquip(id) { Snd.click(); selectEquip(id); }

/** One cheer when the contract's equipment checklist is completed. */
let guideCheered = true;
function guideCheer() {
  if (ctx.state !== 'load' || !CONTRACTS[ctx.curIdx].guide) return;
  if (!guideDone()) guideCheered = false;
  else if (!guideCheered) { guideCheered = true; toast(`${icon('circle-check')} 장비 사용법을 모두 익혔어요! 이제 출발해 보세요`, 'good'); }
}

on('load:changed', refreshLoadUI);
on('toast', ({ msg, cls }) => toast(msg, cls));
on('item:lost', it => { toast(`${art(it.def.art)} ${it.def.name} 낙하!`, 'bad'); Snd.play('impactPunch_heavy'); });
on('item:unloaded', it => { toast(`${art(it.def.art)} ${it.def.name}이(가) 떨어져서 다시 내렸어요`, 'warn'); refreshLoadUI(); });
on('item:broken', it => { tintItem(it); floater(it, `${icon('package-x')} 파손!`); toast(`${icon('package-x')} ${it.def.name} 파손!`, 'bad'); Snd.play(it.def.snd.brk); });
on('drive:warn', msg => { toast(msg, 'warn'); Snd.warn(); });
on('equip:broken', ({ tool }) => { toast(`${icon('package-x')} ${art(tool.art)} ${tool.name}이(가) 끊어졌어요!`, 'bad'); Snd.play('impactPunch_heavy'); });
on('drive:arrive', () => toast(`${icon('flag')} 도착! 짐 상태를 확인하는 중…`, 'good'));

// ---- screens
export function goMenu() {
  ctx.state = 'menu'; controls.enabled = false; Snd.engine(false, 0, 0); leaveGarage();
  if (ghost.obj) selectType(null);
  refreshDaily();   // a new day → a new delivery
  showScreen('#menu'); renderContracts(i => { Snd.init(); Snd.click(); startContract(i, true); }, ctx.curIdx); updateMoney();   // the contract just played (or the next one, once it is cleared)
  garageHint($('#btnGarage'));
}

/** The garage buttons glow after contract #1 is cleared, until the garage has been opened once. */
const garageHint = btn => btn?.classList.toggle('pulseHint', !!save.cleared.c1 && !getPref('garageVisited', false));

export function goGarage() {
  ctx.state = 'menu'; showScreen('#garage'); setPref('garageVisited', true);
  renderGarage(buyUpgrade); garageTab(getPref('garageTab', 'upg'));
}
export function garageTab(t) { setPref('garageTab', t); showGarageTab(t, COS); }

// ---- garage 꾸미기 tab (looks only, data/cosmetics.js)
const COS = {
  buy(c) {
    if (owns(c) || save.money < c.price || !reqsState(c.unlock).open) return;
    save.money -= c.price; save.cos.owned[c.id] = true; save.cos.equip[c.slot] = c.id;
    persist(); updateMoney(); Snd.cash();
    const s = SLOTS.find(s => s.k === c.slot);
    toast(`${icon(s?.icon ?? 'palette')} ${s?.name ?? ''} 「${c.name}」 장착 완료!`, 'good');
  },
  equip(c) { if (!owns(c)) return; save.cos.equip[c.slot] = c.id; persist(); Snd.click(); },
  rename(text) {
    const n = cleanName(text); save.cos.name = n === DEFAULT_NAME ? '' : n; persist(); Snd.click();
    toast(`${icon('tag')} 문에 「${(n || DEFAULT_NAME).replace(/[&<>"]/g, ch => `&#${ch.charCodeAt(0)};`)}」 로고를 새겼어요`, 'good');
  },
  preview: look => applyLivery(look),
};

function buyUpgrade(u, nx) {
  save.money -= nx[1]; save.upg[u.k]++; persist(); updateMoney(); Snd.cash();
  renderGarage(buyUpgrade); toast(`${icon(u.icon)} ${nx[0]} 장착 완료!`, 'good');
  if (u.k === 'truck' || u.k === 'rail') { buildTruck(); setTruckPose(0); }
}

/** Open a contract. tour = fly along the route from the destination to the truck first (from the board, not on a retry). */
export function startContract(idx, tour = false) {
  ctx.curIdx = idx; hideConfirm(); stopTour();
  clearItems();
  if (!ctx.course || ctx.course.idx !== idx || ctx.course.def !== CONTRACTS[idx] || ctx.course.gfx !== gfxLevel()) { buildCourse(idx); ctx.course.gfx = gfxLevel(); }   // scenery density follows the graphics preset
  buildTruck(); resetDrive(); setTruckPose(0);
  createLocalWorld(); createFallenWorld(); prepareProfile();
  ctx.items = makeItems(CONTRACTS[idx]);
  const { cargoRoot } = ctx.truck;
  cargoRoot.updateWorldMatrix(true, true);
  const view = { target: cargoRoot.localToWorld(new V3(0, .8, 0)), pos: cargoRoot.localToWorld(new V3(4.5, 5.5, -6.5)) };
  if (tour) { controls.enabled = false; ctx.state = 'tour'; showScreen('#tourUI'); startTour(view, () => beginLoading(idx, view)); }
  else beginLoading(idx, view);
}

/** The loading screen: camera behind the truck bed, first item in hand. */
function beginLoading(idx, view) {
  ctx.state = 'load'; showScreen('#loadUI');
  controls.enabled = true;
  controls.target.copy(view.target); camera.position.copy(view.pos);
  controls.update();
  selectType(ctx.items[0].type);
  maybeContractTutorial(CONTRACTS[idx]);   // first time on #1 (controls) or a contract that teaches equipment
}

export async function depart() {
  const items = ctx.items, loaded = items.filter(i => i.state === 'loaded');
  if (!loaded.length) { toast(`${icon('ban')} 짐을 하나 이상 실어 주세요`, 'bad'); return; }
  const miss = items.filter(i => i.required && i.state !== 'loaded');
  const guide = (CONTRACTS[ctx.curIdx].guide || []).filter(g => !usedCount(g.tool));
  if (guide.length) {
    const ok = await confirmBox('아직 안 써 본 장비가 있어요', `이 계약은 새 장비를 익히는 곳이에요: ${guide.map(g => art(EQUIP_BY_ID[g.tool].art) + ' ' + EQUIP_BY_ID[g.tool].name).join(', ')}<br>장비 없이 출발하면 짐이 크게 상할 수 있어요.`);
    if (!ok) return;
  }
  for (const w of departChecks(ctx.course, items, ctx.truck.spec)) {
    const ok = await confirmBox(w.title, w.text);
    if (!ok) return;
  }
  if (miss.length) {
    const ok = await confirmBox('필수 화물이 남아 있어요', `${miss.map(i => art(i.def.art) + ' ' + i.def.name).join(', ')}<br>필수 화물을 빼고 출발하면 <b>계약 실패</b>로 계약금을 받지 못합니다.`);
    if (!ok) return;
  }
  selectType(null); controls.enabled = false;
  resetDrive(); ctx.state = 'drive'; setSimSpeed(1);
  for (const it of items) if (it.state === 'loaded') { it.damage = 0; it.pend = 0; it.slosh = null; }
  showScreen('#driveUI'); buildRouteBar(); renderCargo();
  resetCamLook(ctx.truck.group.position); Snd.init(); Snd.tone(330, .12, 'square', .07); Snd.tone(440, .2, 'square', .07, .12);
  toast(`${icon('truck')} 출발!`, 'good');
}

export function unloadToMenu() { clearItems(); goMenu(); }

/** Leave the stage from the settings panel: no settlement, the truck goes back to the start. */
export function exitStage() {
  hideConfirm(); stopTour(); clearItems();
  resetDrive(); setTruckPose(0); resetCamLook(ctx.truck.group.position);
  goMenu(); toast(`${icon('door-open')} 스테이지에서 나왔어요`, 'warn');
}

export function setSimSpeed(v) { ctx.simSpeed = v; $('#btnSpeed').innerHTML = `${icon('fast-forward')} ${v}x`; }
export function cycleSimSpeed() { setSimSpeed(ctx.simSpeed === 1 ? 2 : ctx.simSpeed === 2 ? 4 : 1); }

export function showResult() {
  ctx.state = 'result'; Snd.engine(false, 0, 0);
  const c = CONTRACTS[ctx.curIdx], r = settle(ctx.curIdx, ctx.items, equipCost()), firstClear = r.reqOK && !save.cleared[c.id];
  save.money += r.total; if (r.reqOK) save.cleared[c.id] = true; save.best[c.id] = Math.max(save.best[c.id] || 0, r.stars);
  if (c.daily) {
    if (firstClear) save.dailyDays = (save.dailyDays || 0) + 1;   // days of today's delivery done, ever
    // only today's record is kept: old days' maps no longer exist
    for (const o of [save.best, save.cleared]) for (const id in o) if (id.startsWith(DAILY_PREFIX) && id !== c.id) delete o[id];
  }
  persist(); updateMoney();
  const nextUnlocked = ctx.curIdx < BOARD_N - 1 && isUnlocked(ctx.curIdx + 1);
  renderResult(r, nextUnlocked, {
    retry: () => { Snd.click(); startContract(ctx.curIdx); },
    garage: () => { Snd.click(); goGarage(); },
    menu: () => { Snd.click(); goMenu(); },
  });
  showScreen('#result'); garageHint($('#rGarage'));
  if (r.total >= 0 && r.reqOK) Snd.cash(); else Snd.fail();
  // first clear of contract #1: point the way to the garage (once), after the result has sunk in
  if (firstClear && c.id === 'c1' && garageGuideDue())
    setTimeout(() => { if (ctx.state === 'result') openGarageGuide(save.money, save.upg, () => { Snd.click(); goGarage(); }); }, 1200);
}

/** Called once per fixed step while arriving; shows results after a pause. */
export function tickArrive(dt) {
  DS.arriveT += dt;
  if (DS.arriveT > 2.6) { showResult(); return true; }
  return false;
}
