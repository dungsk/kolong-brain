// Texas hold'em for two. Pure: the rules, three friends with habits, and a coach that knows those habits but never peeks at the cards.
import { rank, suit, rankName, shuffle, deck, choose, bend } from './deck.js';
import { PRE } from './pre.js';

const CAT = ['하이카드', '원페어', '투페어', '트리플', '스트레이트', '플러시', '풀하우스', '포카드', '스트레이트 플러시'], B = 15, cnt = new Uint8Array(15);
const pack = (cat, l) => { let n = cat; for (let i = 0; i < 5; i++) n = n * B + (l[i] || 0); return n; };
const run = m => { if (m & 1 << 14) m |= 2; for (let h = 14; h > 4; h--) if ((m >> (h - 4) & 31) === 31) return h; return 0; };
const tops = (m, n) => { const l = []; for (let r = 14; r > 1 && l.length < n; r--) if (m & 1 << r) l.push(r); return l; };
/** Best five of five to seven cards as one number. Bigger wins, equal splits. */
export function score(cs) {
  cnt.fill(0); const of = [0, 0, 0, 0], many = [0, 0, 0, 0]; let all = 0;
  for (const c of cs) { const r = c % 13 + 2, s = c / 13 | 0; cnt[r]++; many[s]++; of[s] |= 1 << r; all |= 1 << r; }
  const f = many.findIndex(n => n > 4), sf = f < 0 ? 0 : run(of[f]); if (sf) return pack(8, [sf]);
  let four = 0; const three = [], two = []; for (let r = 14; r > 1; r--) if (cnt[r] === 4) four ||= r; else if (cnt[r] === 3) three.push(r); else if (cnt[r] === 2) two.push(r);
  if (four) return pack(7, [four, ...tops(all & ~(1 << four), 1)]);
  if (three.length && (three[1] || two.length)) return pack(6, [three[0], Math.max(three[1] || 0, two[0] || 0)]);
  if (f >= 0) return pack(5, tops(of[f], 5)); const st = run(all); if (st) return pack(4, [st]);
  if (three.length) return pack(3, [three[0], ...tops(all & ~(1 << three[0]), 2)]);
  if (two.length > 1) return pack(2, [two[0], two[1], ...tops(all & ~(1 << two[0] | 1 << two[1]), 1)]);
  if (two.length) return pack(1, [two[0], ...tops(all & ~(1 << two[0]), 3)]); return pack(0, tops(all, 5));
}
export const category = n => Math.floor(n / B ** 5);
export function handName(n) { const c = category(n), r = Math.floor(n / B ** 4) % B, q = Math.floor(n / B ** 3) % B; return c === 8 && r === 14 ? '로열 플러시' : c === 2 ? `${rankName(r)}, ${rankName(q)} 투페어` : c === 6 ? `${rankName(r)} 풀하우스` : `${rankName(r)} ${CAT[c]}`; }

/* ---------- how good every pair of hole cards looks on this board, 0 to 1 ---------- */
export const at = (a, b) => a < b ? a * 52 + b : b * 52 + a, PAIRS = []; for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) PAIRS.push([a, b]);
export const preflop = (a, b) => { const x = Math.max(rank(a), rank(b)) - 2, y = Math.min(rank(a), rank(b)) - 2; return PRE[suit(a) === suit(b) ? y * 13 + x : x * 13 + y]; };
const looks = new Map();
export function strength(board) {
  const key = board.join(); if (looks.has(key)) return looks.get(key); const live = PAIRS.filter(([a, b]) => !board.includes(a) && !board.includes(b)), raw = live.map(([a, b]) => board.length ? score([a, b, ...board]) : preflop(a, b)), sorted = Float64Array.from(raw).sort(), t = new Float64Array(52 * 52);
  const low = v => { let a = 0, b = sorted.length; while (a < b) { const m = a + b >> 1; if (sorted[m] < v) a = m + 1; else b = m; } return a; };
  live.forEach(([a, b], i) => { const p = (low(raw[i]) + low(raw[i] + 1e-7)) / 2 / sorted.length; t[at(a, b)] = p + (1 - p) * draw([a, b], board); });
  if (looks.size > 40) looks.clear(); looks.set(key, t); return t;
}
/** Extra worth of a hand that is one card away from a flush or an open straight. */
function draw(h, board) {
  if (board.length < 3 || board.length > 4) return 0; const cs = [...h, ...board], more = board.length === 3 ? 1 : .5; let x = 0;
  for (const s of [0, 1, 2, 3]) if (cs.filter(c => suit(c) === s).length === 4 && h.some(c => suit(c) === s)) x = .36;
  let m = 0, b = 0; for (const c of cs) m |= 1 << rank(c); for (const c of board) b |= 1 << rank(c); for (let l = 2; l < 11; l++) if ((m >> l & 15) === 15 && (b >> l & 15) !== 15) x = Math.max(x, .28); return x * more;
}

/* ---------- three friends ---------- */
export const WHO = { hwik: { bet: .5, push: .9, lie: .3, shy: -.04 }, manse: { bet: .78, push: .45, lie: .02, shy: -.14 }, naengi: { bet: .62, push: .8, lie: .12, shy: .08 } };
/** What a friend would do with a hand that looks this good. The coach reads the same table, so it can guess the hand from the action. */
export function odds(who, look, o) {
  const w = WHO[who], p = {}; if (!o.toCall) { const b = Math.min(.97, bend((look - w.bet) * 13) * w.push + (look < .35 ? w.lie : 0)), big = look > .86 || look < .35 ? .6 : .25; p.pot = b * big; p.half = b * (1 - big); p.call = 1 - b; }
  else { const need = o.toCall / (o.pot + o.toCall), stay = bend((look - need * 1.15 - w.shy) * 13), up = Math.min(stay, bend((look - .88) * 26) * w.push) + (look < .3 ? w.lie * .25 : 0); p.pot = up * .6; p.half = up * .4; p.call = Math.max(0, stay - Math.min(stay, up)); p.fold = Math.max(0, 1 - p.pot - p.half - p.call); }
  if (!o.can.includes('half')) { if (o.can.includes('pot')) p.pot += p.half; else p.call += p.half; p.half = 0; } if (!o.can.includes('pot')) { p.call += p.pot; p.pot = 0; } return p;
}

/* ---------- the table ---------- */
export const STACK = 100, other = w => w === 'me' ? 'ai' : 'me';
export function deal(rng, who, btn = 'me') {
  const d = shuffle(deck(), rng), w = new Float64Array(52 * 52); for (const [a, b] of PAIRS) w[at(a, b)] = 1;
  return { who, btn, me: d.slice(0, 2), ai: d.slice(2, 4), all: d.slice(4, 9), street: 0, put: { [btn]: 1, [other(btn)]: 2 }, bet: { [btn]: 1, [other(btn)]: 2 }, acted: {}, raises: 0, turn: btn, w, log: [], end: null };
}
export const board = s => s.all.slice(0, [0, 3, 4, 5][s.street]), pot = s => s.put.me + s.put.ai;
export function options(s) {
  const me = s.turn, o = other(me), toCall = s.bet[o] - s.bet[me], left = STACK - s.put[me], all = pot(s), can = toCall ? ['fold', 'call'] : ['call'], room = left - toCall, big = Math.min(room, all + toCall), half = Math.min(room, Math.max(2, Math.round((all + toCall) / 2)));
  if (room > 0 && s.raises < 3) { if (half < big) can.push('half'); can.push('pot'); } return { toCall, pot: all, can, by: { half, pot: big }, allin: big === room };
}
export function act(s, k) {
  if (s.end) return s; const me = s.turn, o = options(s); if (!o.can.includes(k)) throw new Error('not allowed: ' + k);
  let t = { ...s, put: { ...s.put }, bet: { ...s.bet }, acted: { ...s.acted, [me]: true }, log: [...s.log, { street: s.street, who: me, k, toCall: o.toCall, by: o.by[k] || 0 }], turn: other(me) };
  if (me === 'ai') { const look = strength(board(s)); t.w = Float64Array.from(s.w); for (const [a, b] of PAIRS) { const i = at(a, b); if (t.w[i]) t.w[i] *= odds(s.who, look[i], o)[k] || 0; } }
  if (k === 'fold') return { ...t, end: { fold: me, gain: me === 'me' ? -s.put.me : s.put.ai } };
  const add = o.toCall + (o.by[k] || 0); t.put[me] += add; t.bet[me] += add; if (k !== 'call') { t.raises++; return t; } if (!t.acted[other(me)]) return t;
  const done = t.put.me >= STACK; if (done || t.street === 3) { t.street = 3; const a = score([...t.me, ...t.all]), b = score([...t.ai, ...t.all]); return { ...t, end: { me: a, ai: b, gain: a > b ? t.put.ai : a < b ? -t.put.me : 0 } }; }
  return { ...t, street: t.street + 1, bet: { me: 0, ai: 0 }, acted: {}, raises: 0, turn: other(t.btn) };
}
export const rival = (s, rng) => act(s, choose(odds(s.who, strength(board(s))[at(...s.ai)], options(s)), rng));
/** Chance to win against the hands this friend would have played this way, and what each choice is worth from here (folding is 0). Later bets are left out. */
export function coach(s, rng, n = 900) {
  const b = board(s), o = options(s), gone = new Set([...s.me, ...b]), l = PAIRS.filter(([x, y]) => !gone.has(x) && !gone.has(y) && s.w[at(x, y)] > 0), sum = []; let t = 0; for (const [x, y] of l) sum.push(t += s.w[at(x, y)]);
  const look = strength(b), ev = {}, size = {}; for (const k of o.can) { ev[k] = 0; if (o.by[k]) size[k] = { cost: o.toCall + o.by[k], more: o.by[k], view: { toCall: o.by[k], pot: o.pot + o.toCall + o.by[k], can: s.raises < 2 && !o.allin ? ['fold', 'call', 'half', 'pot'] : ['fold', 'call'] } }; }
  let eq = 0; const rest = deck().filter(c => !gone.has(c)), need = 5 - b.length;
  for (let i = 0; i < n; i++) {
    const r = rng() * t; let lo = 0, hi = l.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < r) lo = m + 1; else hi = m; }
    const h = l[lo], more = []; while (more.length < need) { const c = rest[Math.floor(rng() * rest.length)]; if (c !== h[0] && c !== h[1] && !more.includes(c)) more.push(c); }
    const mine = score([...s.me, ...b, ...more]), his = score([...h, ...b, ...more]), win = mine > his ? 1 : mine === his ? .5 : 0; eq += win; ev.call += win * (o.pot + o.toCall) - o.toCall;
    for (const k in size) { const z = size[k], f = odds(s.who, look[at(...h)], z.view).fold || 0; ev[k] += f * o.pot + (1 - f) * (win * (o.pot + z.cost + z.more) - z.cost); }
  }
  for (const k in ev) ev[k] /= n; eq /= n; return { ev, eq, need: o.toCall / (o.pot + o.toCall), slack: 1 + o.pot * .04 };
}
