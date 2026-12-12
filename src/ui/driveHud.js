// Driving HUD: route progress bar, cargo condition list, g-force meter.
import { ctx, DS } from '../core/ctx.js';
import { $, G, clamp } from '../core/util.js';
import { CONTRACTS } from '../data/contracts.js';
import { routeZones, routeMarks } from '../mechanics/index.js';
import { icon } from './icons.js';
import { art } from './art.js';

/** Hazard bands and icons along a route bar (0 % = start, 100 % = destination). */
export function routeMarksHtml(C) {
  let html = '';
  const pc = s => (s / C.L * 100).toFixed(2) + '%';
  const zone = (a, b, col) => { html += `<div class="z" style="left:${pc(a)};width:${((b - a) / C.L * 100).toFixed(2)}%;background:${col}"></div>`; };
  for (const [a, b, col] of routeZones(C)) zone(a, b, col);
  for (const [s, mark] of routeMarks(C)) html += `<div class="m" style="left:${pc(s)}">${mark}</div>`;
  for (const c of C.curveWarn) html += `<div class="m" style="left:${pc(c)};top:12px;font-size:10px">${icon('corner-up-right')}</div>`;
  return html;
}

export function buildRouteBar() {
  $('#routeMarks').innerHTML = routeMarksHtml(ctx.course);
  $('#rtName').innerHTML = `${icon('truck')} ${CONTRACTS[ctx.curIdx].title}`;
}

/** Cargo condition list. Redrawn every 0.1 s while driving, so it keeps the player's scroll position. */
let cargoHtml = '';
export function renderCargo() {
  const el = $('#cargoList');
  const list = ctx.items.filter(i => i.state !== 'inv');
  let ok = 0, html = '';
  for (const it of list) {
    const cond = it.state === 'lost' ? 0 : 1 - it.damage; if (it.state === 'loaded' && !it.broken) ok++;
    const c = cond > .7 ? 'var(--green)' : cond > .35 ? '#ffb44d' : 'var(--red)';
    const tag = it.state === 'lost' ? '낙하' : it.broken ? '파손' : Math.round(cond * 100) + '%';
    html += `<div class="crow ${it.state === 'lost' ? 'lost' : ''}"><div class="em">${art(it.def.art)}</div><div class="nm">${it.def.name}${it.required ? ` <span class="req">${icon('star', { fill: true })}</span>` : ''}</div><div class="cb"><i style="width:${cond * 100}%;background:${c}"></i></div><div class="pc" style="color:${c}">${tag}</div></div>`;
  }
  if (html !== cargoHtml) { const top = el.scrollTop; el.innerHTML = cargoHtml = html; el.scrollTop = top; }
  $('#cargoSum').textContent = `${ok}/${list.length} 정상`;
}

/** Throttled text updates (route, speed, cargo list). */
export function updateDriveText() {
  const C = ctx.course, pc = DS.s / C.L * 100;
  $('#routeFill').style.width = pc + '%'; $('#routeTruck').style.left = pc + '%';
  $('#rtDist').textContent = `${Math.round(DS.s)} / ${Math.round(C.L)} m`;
  $('#speed').innerHTML = `${Math.round(DS.v * 3.6)}<small>km/h</small>`;
  renderCargo();
}

let gctx = null; const gTrail = [];
export function drawG() {
  gctx ??= $('#gmeter').getContext('2d');
  const c = gctx, W = 150, sc = 62 / .7, ge = DS.gEff;
  const x = W / 2 - ge.x / G * sc, y = W / 2 - ge.z / G * sc;
  gTrail.push([x, y]); if (gTrail.length > 40) gTrail.shift();
  c.clearRect(0, 0, W, W);
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1;
  for (const g of [.2, .4, .6]) { c.beginPath(); c.arc(W / 2, W / 2, g * sc, 0, 7); c.stroke(); }
  c.beginPath(); c.moveTo(W / 2, 8); c.lineTo(W / 2, W - 8); c.moveTo(8, W / 2); c.lineTo(W - 8, W / 2); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('앞', W / 2, 10); c.fillText('뒤', W / 2, W - 2);
  const vert = -ge.y / G; const vc = vert > 1.5 || vert < .5 ? '#ff5a5a' : '#ffb54d';
  c.beginPath(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,138,31,.4)';
  gTrail.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
  c.beginPath(); c.fillStyle = vc; c.arc(clamp(x, 6, W - 6), clamp(y, 6, W - 6), 6 + Math.abs(vert - 1) * 6, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.textAlign = 'left';
  c.fillText(`${(Math.hypot(ge.x, ge.z) / G).toFixed(2)}G`, 4, W - 4);
  c.textAlign = 'right'; c.fillText(`↕${vert.toFixed(1)}G`, W - 4, W - 4);
}
