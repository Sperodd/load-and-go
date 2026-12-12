// Settings panel (⚙ in the top bar): effects / music volume and leaving the
// current stage. While it is open during a stage the game is paused: main.js
// skips the simulation while ctx.paused is true, and it resumes on close.
import { ctx } from '../core/ctx.js';
import { $ } from '../core/util.js';
import { Snd } from '../systems/audio.js';
import { confirmBox } from './common.js';
import { icon } from './icons.js';
import { gfxLevel, setGfx, IS_MOBILE } from '../systems/graphics.js';
import { openWelcome } from './welcome.js';

const IN_STAGE = ['tour', 'load', 'drive', 'arrive'];
let onExit = () => {};

export const settingsOpen = () => !$('#settings').classList.contains('hide');

/** Wire the panel once. exitStage() leaves the current stage (back to the contract board). */
export function initSettings(exitStage) {
  onExit = exitStage;
  for (const kind of ['sfx', 'bgm']) {
    const input = $(`#vol_${kind}`), out = $(`#volv_${kind}`);
    const show = () => { out.textContent = Math.round(Snd.vol[kind] * 100) + '%'; input.style.setProperty('--p', Snd.vol[kind] * 100 + '%'); };
    input.value = Math.round(Snd.vol[kind] * 100); show();
    input.addEventListener('input', () => { Snd.init(); Snd.setVolume(kind, input.value / 100); show(); });
    if (kind === 'sfx') input.addEventListener('change', () => Snd.click());   // a sample of the new level
  }
  $('#btnSettings').onclick = () => { Snd.init(); Snd.click(); settingsOpen() ? closeSettings() : openSettings(); };
  $('#setResume').onclick = () => { Snd.click(); closeSettings(); };
  $('#setExit').onclick = exitAsk;
  // graphics preset (low is the default on phones and tablets)
  const seg = [...document.querySelectorAll('#gfxSeg [data-gfx]')], mark = () => seg.forEach(b => b.classList.toggle('on', b.dataset.gfx === gfxLevel()));
  for (const b of seg) b.onclick = () => { Snd.click(); setGfx(b.dataset.gfx); mark(); };
  mark();
  if (IS_MOBILE) $('#gfxNote').textContent = '모바일에서는 \'낮음\'으로 시작해요. ' + $('#gfxNote').textContent;
  $('#setTutorial').onclick = () => { Snd.click(); closeSettings(); openWelcome(); };
  $('#settings').addEventListener('pointerdown', e => { if (e.target.id === 'settings') closeSettings(); });   // click outside
}

export function openSettings() {
  const inStage = IN_STAGE.includes(ctx.state);
  ctx.paused = inStage;
  $('#setPause').classList.toggle('hide', !inStage);
  $('#setExit').classList.toggle('hide', !inStage);
  $('#setTutorial').classList.toggle('hide', inStage);   // only from the contract board / garage
  $('#settings').classList.remove('hide');
  if (inStage) Snd.engine(false, 0, 0);
}

export function closeSettings() {
  $('#settings').classList.add('hide');
  ctx.paused = false;
}

async function exitAsk() {
  Snd.click();
  const driving = ctx.state === 'drive' || ctx.state === 'arrive';
  const ok = await confirmBox('스테이지에서 나갈까요?',
    driving ? '지금 나가면 이번 운송은 <b>취소</b>되고 정산하지 않아요.<br>돈과 진행 상황은 그대로예요.'
      : ctx.state === 'tour' ? '계약 게시판으로 돌아갑니다.' : '실어 둔 짐은 모두 내려요. 계약 게시판으로 돌아갑니다.', `${icon('door-open')} 나가기`, '계속 하기');
  if (!ok) return;
  closeSettings(); onExit();
}
