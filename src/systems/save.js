// Persistent progress (money, upgrade levels, cleared contracts, best stars, truck cosmetics).
import { UPGRADES } from '../data/progression.js';

const SAVE_KEY = 'loadgo_save_v1';

function load() {
  let s;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { s = null; }
  if (!s) s = { money: 0, upg: {}, cleared: {}, best: {} };
  for (const u of UPGRADES) s.upg[u.k] ??= 0;
  // garage cosmetics (data/cosmetics.js): bought ids, equipped id per slot, company name on the doors
  s.cos ??= {}; s.cos.owned ??= {}; s.cos.equip ??= {}; s.cos.name ??= '';
  return s;
}

export const save = load();
export const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage full / private mode */ } };

/** Small UI preference store (panel open/closed etc.), separate from progress. */
const PREF_KEY = 'loadgo_prefs_v1';
let prefs = {};
try { prefs = JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch { prefs = {}; }
export const getPref = (k, d) => (k in prefs ? prefs[k] : d);
export const setPref = (k, v) => { prefs[k] = v; try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch { } };
