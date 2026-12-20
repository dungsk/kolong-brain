// Indian poker: you see the friend's card, never your own. Twenty cards, one to ten twice, ten rounds through the deck. Pure.
import { shuffle, choose, bend } from './deck.js';
export const ROUNDS = 10, START = 30, FINE = 5, NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const WHO = { hwik: { bet: .42, push: .85, lie: .28, shy: -.05, recalls: true, fears: 0 }, manse: { bet: .72, push: .5, lie: .03, shy: -.12, recalls: false, fears: 0 }, naengi: { bet: .56, push: .85, lie: .12, shy: .04, recalls: true, fears: .07 } };
const left = gone => { const n = NUMS.map(() => 2); for (const c of gone) n[c - 1]--; return n; };
/** How a friend plays after seeing `mine` on my forehead. It never looks at its own card either. */
export function odds(who, mine, s) {
  const w = WHO[who], n = left([...(w.recalls ? s.gone : []), mine]), all = n.reduce((a, b) => a + b, 0); let p = n.reduce((a, k, i) => a + k * (i + 1 > mine ? 1 : i + 1 === mine ? .5 : 0), 0) / all - w.fears * s.mine; const out = {}, can = options(s);
  if (!s.toCall) { const b = Math.min(.96, bend((p - w.bet) * 11) * w.push + (p < .35 ? w.lie : 0)); out.big = b * (p > .75 || p < .3 ? .6 : .25); out.small = b - out.big; out.call = 1 - b; }
  else { const need = s.toCall / (s.pot + s.toCall), stay = bend((p - need - w.shy) * 12), up = Math.min(stay, bend((p - .74) * 15) * w.push) + (p < .25 ? w.lie * .25 : 0); out.big = up * .5; out.small = up * .5; out.call = Math.max(0, stay - Math.min(stay, up)); out.fold = Math.max(0, 1 - up - out.call); }
  if (!can.includes('big')) { const to = can.includes('small') ? 'small' : 'call'; out[to] += out.big; out.big = 0; } if (!can.includes('small')) { out.call += out.small; out.small = 0; } return out;
}
export const BY = { small: 2, big: 5 };
export function options(s) { const me = s.turn, room = Math.min(s.chips[me] - s.toCall, s.chips[me === 'me' ? 'ai' : 'me']), can = s.toCall ? ['fold', 'call'] : ['call']; if (s.raises < 3) for (const k of ['small', 'big']) if (room >= BY[k]) can.push(k); return can; }
const round = (s, i) => { const first = i % 2 ? 'ai' : 'me', mine = s.deck[2 * i], his = s.deck[2 * i + 1], n = left([...s.gone, his]); return { ...s, i, from: s.chips.me, card: { me: mine, ai: his }, pot: 2, chips: { me: s.chips.me - 1, ai: s.chips.ai - 1 }, toCall: 0, raises: 0, mine: 0, passed: false, turn: first, w: n, log: [], end: null }; };
export const deal = (rng, who) => round({ who, deck: shuffle([...NUMS, ...NUMS], rng), gone: [], chips: { me: START, ai: START } }, 0);
/** One step of betting. fold and show end the round; the numbers move, nothing else is known. */
function step(s, k) {
  const me = s.turn, o = me === 'me' ? 'ai' : 'me'; if (k === 'fold') return { ...s, over: 'fold', by: me };
  const pay = s.toCall + (BY[k] || 0), t = { ...s, chips: { ...s.chips, [me]: s.chips[me] - pay }, pot: s.pot + pay, toCall: BY[k] || 0, turn: o }; if (k === 'call') return s.toCall || s.passed ? { ...t, over: 'show' } : { ...t, passed: true };
  t.raises++; if (me === 'me') t.mine++; return t;
}
export function act(s, k) {
  if (s.end) return s; if (!options(s).includes(k)) throw new Error('not allowed: ' + k); const me = s.turn, w = me === 'ai' ? s.w.map((p, i) => p && p * (odds(s.who, i + 1, s)[k] || 0)) : s.w, t = { ...step(s, k), w, log: [...s.log, { who: me, k, toCall: s.toCall }] }; if (!t.over) return t;
  const c = s.card, win = t.over === 'fold' ? (me === 'me' ? 'ai' : 'me') : c.me > c.ai ? 'me' : c.me < c.ai ? 'ai' : null, chips = { ...t.chips }, fine = t.over === 'fold' && c[me] === 10 ? Math.min(FINE, chips[me]) : 0; if (win) chips[win] += t.pot; else { chips.me += t.pot / 2; chips.ai += t.pot / 2; } chips[me] -= fine; if (fine) chips[win] += fine;
  return { ...t, chips, gone: [...s.gone, c.me, c.ai], end: { win, how: t.over, by: me, fine, gain: chips.me - s.from, last: s.i === ROUNDS - 1 || !chips.me || !chips.ai } };
}
export const next = s => round({ who: s.who, deck: s.deck, gone: s.gone, chips: s.chips }, s.i + 1), rival = (s, rng) => act(s, choose(odds(s.who, s.card.me, s), rng));
/** Exact worth of each choice in bones from now on: every card I might hold, weighed by how the friend has been acting, with the friend's habits played out to the end of the round. */
export function coach(s) {
  const his = s.card.ai, end = (t, c, paid) => t.over === 'fold' ? (t.by === 'me' ? -paid - (c === 10 ? Math.min(FINE, t.chips.me) : 0) : t.pot - paid + (his === 10 ? Math.min(FINE, t.chips.ai) : 0)) : (c > his ? t.pot : c === his ? t.pot / 2 : 0) - paid;
  const worth = (t, w, paid) => { if (t.over) return w.reduce((a, p, i) => a + (p ? p * end(t, i + 1, paid) : 0), 0); if (t.turn === 'me') return Math.max(...options(t).map(k => worth(step(t, k), w, paid + cost(t, k)))); const l = w.map((p, i) => p ? odds(s.who, i + 1, t) : null); return options(t).reduce((a, k) => { const x = w.map((p, i) => p ? p * (l[i][k] || 0) : 0); return x.some(Boolean) ? a + worth(step(t, k), x, paid) : a; }, 0); };
  const cost = (t, k) => k === 'fold' ? 0 : t.toCall + (BY[k] || 0), all = s.w.reduce((a, b) => a + b, 0), ev = {}; for (const k of options(s)) ev[k] = worth(step(s, k), s.w, cost(s, k)) / all; const base = s.toCall ? ev.fold : 0;
  return { ev, eq: s.w.reduce((a, p, i) => a + p * (i + 1 > his ? 1 : i + 1 === his ? .5 : 0), 0) / all, guess: s.w.map(p => p / all), need: s.toCall / (s.pot + s.toCall), slack: .5, base };
}
