// Contract unlock requirements.
//
// A contract may list what the player needs before it opens, in its `unlock`
// field (content/maps/<id>.json). Every requirement in the list must hold.
// Without `unlock`, a contract opens when the one before it is cleared (the
// first contract is always open).
//
//   unlock: [
//     { cleared: 'c9' },                 // that contract delivered with all required cargo
//     { upgrade: 'truck', level: 1 },    // garage upgrade (key from UPGRADES) at least this level
//     { stars: 20 },                     // best stars summed over all contracts
//   ]
//
// Adding a requirement kind = add an entry to REQUIREMENTS below:
//   key   the field that marks a requirement of this kind
//   ok(req, save)  true when met · text(req)  short label for the locked card
//   check(req)     problem with the data (string) or null, logged once at startup
import { CONTRACTS } from '../data/contracts.js';
import { DAILY_PREFIX } from '../data/daily.js';
import { UPGRADES } from '../data/progression.js';
import { save } from '../systems/save.js';
import { icon } from '../ui/icons.js';

const UPG = Object.fromEntries(UPGRADES.map(u => [u.k, u]));
const contract = id => CONTRACTS.find(c => c.id === id);
/** Best stars summed over the fixed contracts (today's delivery, data/daily.js, does not count). */
export const totalStars = (s = save) => Object.entries(s.best).reduce((a, [id, b]) => id.startsWith(DAILY_PREFIX) ? a : a + b, 0);

export const REQUIREMENTS = [
  {
    key: 'cleared',
    ok: (r, s) => !!s.cleared[r.cleared],
    text: r => `「${contract(r.cleared)?.title ?? r.cleared}」 성공`,
    check: r => contract(r.cleared) ? null : `없는 계약 '${r.cleared}'`,
  },
  {
    key: 'upgrade',
    ok: (r, s) => (s.upg[r.upgrade] ?? 0) >= r.level,
    text: r => { const u = UPG[r.upgrade]; return `${icon(u.icon)} ${u.name}: ${u.levels[r.level][0]} 이상`; },
    check: r => !UPG[r.upgrade] ? `없는 업그레이드 '${r.upgrade}'` : !UPG[r.upgrade].levels[r.level] ? `'${r.upgrade}'에 ${r.level}단계가 없습니다` : null,
  },
  {
    key: 'stars',
    ok: (r, s) => totalStars(s) >= r.stars,
    text: r => `별 ${r.stars}개 모으기 (지금 ${totalStars()}개)`,
    check: r => r.stars > 0 ? null : '별 개수가 잘못되었습니다',
  },
];

const kindOf = req => REQUIREMENTS.find(k => k.key in req);

/** Requirements of contract `idx` (the default "previous contract cleared" when it has none). */
export function requirementsOf(idx) {
  const c = CONTRACTS[idx];
  if (c.unlock) return c.unlock;
  return idx > 0 ? [{ cleared: CONTRACTS[idx - 1].id }] : [];
}

/** { open, reqs: [{ text, ok }] } for any requirement list (contracts, garage cosmetics). */
export function reqsState(list = [], s = save) {
  const reqs = list.map(r => { const k = kindOf(r); return k ? { text: k.text(r), ok: k.ok(r, s) } : { text: '?', ok: false }; });
  return { open: reqs.every(r => r.ok), reqs };
}
/** { open, reqs } for the contract at `idx`. */
export const lockState = (idx, s = save) => reqsState(requirementsOf(idx), s);

/** Problem with one requirement's data (string) or null. */
export function reqProblem(r) { const k = kindOf(r); return k ? k.check(r) : `알 수 없는 해금 조건 ${JSON.stringify(r)}`; }
export const isUnlocked = idx => lockState(idx).open;

/** Log broken unlock data once at startup. */
export function checkUnlocks() {
  CONTRACTS.forEach((c, i) => {
    for (const r of requirementsOf(i)) {
      const e = reqProblem(r);
      if (e) console.warn(`[계약 ${c.id} ${c.title}] 해금 조건: ${e}`);
    }
  });
}
checkUnlocks();
