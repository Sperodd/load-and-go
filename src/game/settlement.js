// Delivery settlement: fees, compensation, stars. Pure logic, no DOM.
import { CONTRACTS } from '../data/contracts.js';

export const COMP_LOST = .20;     // share of item value paid back when lost
export const COMP_BROKEN = .15;   // … when broken
export const COMP_DAMAGE = .12;   // … per 100 % partial damage

/**
 * @param equip rental fee of the equipment used (won)
 * @returns {{ rows, notLoaded, reqOK, base, fees, comp, equip, total, stars }}
 *   rows: [{ item, status: 'missingRequired'|'lost'|'broken'|'ok', fee, pen }]
 */
export function settle(contractIdx, items, equip = 0) {
  const c = CONTRACTS[contractIdx];
  let fees = 0, comp = 0, reqOK = true, earned = 0, possible = 0;
  const rows = [], notLoaded = {};
  for (const it of items) {
    const d = it.def; possible += d.fee;
    if (it.state === 'inv') {
      if (it.required) { reqOK = false; rows.push({ item: it, status: 'missingRequired', fee: 0, pen: 0 }); }
      else notLoaded[d.name] = (notLoaded[d.name] || 0) + 1;
      continue;
    }
    let status, fee = 0, pen = 0;
    if (it.state === 'lost') { status = 'lost'; pen = d.value * COMP_LOST; if (it.required) reqOK = false; }
    else if (it.broken) { status = 'broken'; pen = d.value * COMP_BROKEN; if (it.required) reqOK = false; }
    else { status = 'ok'; fee = d.fee; pen = d.value * COMP_DAMAGE * it.damage; earned += d.fee * (1 - it.damage); }
    pen = Math.round(pen / 100) * 100; fees += fee; comp += pen;
    rows.push({ item: it, status, fee, pen });
  }
  const base = reqOK ? c.base : 0, total = base + fees - comp - equip, score = earned / possible;
  const stars = !reqOK ? 0 : score > .85 ? 3 : score > .55 ? 2 : 1;
  return { rows, notLoaded, reqOK, base, fees, comp, equip, total, stars };
}
