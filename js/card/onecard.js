// 원카드 for three. 2 gives two cards, A three, the jokers five and seven. J skips, Q turns around, K plays again, 7 changes the suit. Pure.
import { rank, suit, shuffle, deck } from './deck.js';
export const HIT = c => c === 53 ? 7 : c === 52 ? 5 : rank(c) === 14 ? 3 : rank(c) === 2 ? 2 : 0, joker = c => c > 51;
export function deal(rng) { const d = shuffle(deck(54), rng), hands = [0, 1, 2].map(i => d.slice(i * 5, i * 5 + 5)), rest = d.slice(15), i = rest.findIndex(c => !joker(c) && ![2, 7, 11, 12, 13, 14].includes(rank(c))), [top] = rest.splice(i, 1); return { hands, deck: rest, used: [], top, suit: suit(top), any: false, atk: 0, turn: 0, dir: 1, n: 0, end: null }; }
export function fits(s, c) {
  const t = s.top; if (s.atk) return joker(c) ? !(t === 53) : !joker(t) && HIT(c) > 0 && (rank(c) === rank(t) || (rank(c) === 14 && suit(c) === s.suit));
  return s.any || joker(c) || suit(c) === s.suit || (!joker(t) && rank(c) === rank(t));
}
/** Keys: "draw", a card number, or "card:suit" for a seven. */
export const moves = s => [...s.hands[s.turn].filter(c => fits(s, c)).flatMap(c => !joker(c) && rank(c) === 7 && s.hands[s.turn].length > 1 ? [0, 1, 2, 3].map(q => `${c}:${q}`) : [String(c)]), 'draw'];
const go = (s, n = 1) => (s.turn + s.dir * n + 6) % 3;
// plays on the state it is given (rollouts need thousands of these); act() hands it a copy
function play(s, k, rng) {
  s.n++; const h = s.hands[s.turn];
  if (k === 'draw') { for (let i = Math.max(1, s.atk); i > 0; i--) { if (!s.deck.length) { s.deck = shuffle(s.used, rng); s.used = []; } if (s.deck.length) h.push(s.deck.pop()); } if (s.atk && joker(s.top)) s.any = true; s.atk = 0; s.turn = go(s); }
  else { const [c, q] = k.split(':').map(Number), r = joker(c) ? 0 : rank(c); h.splice(h.indexOf(c), 1); s.used.push(s.top); s.top = c; s.any = false; if (!joker(c)) s.suit = q ?? suit(c); s.atk = HIT(c) ? s.atk + HIT(c) : 0; if (!h.length) { s.end = { win: s.turn }; return s; } if (r === 12) s.dir *= -1; s.turn = r === 13 ? s.turn : go(s, r === 11 ? 2 : 1); }
  if (s.n > 240) { const l = s.hands.map(x => x.length); s.end = { win: l.indexOf(Math.min(...l)), long: true }; } return s;
}
const copy = s => ({ ...s, hands: s.hands.map(h => [...h]), deck: [...s.deck], used: [...s.used] });
export const act = (s, k, rng) => s.end ? s : play(copy(s), k, rng);
/** A sensible friend: hits whoever is about to finish, otherwise saves the jokers and drops what it can follow up. */
export function pick(s, rng) {
  const h = s.hands[s.turn], l = h.filter(c => fits(s, c)); if (!l.length) return 'draw'; const near = s.hands[go(s)].length < 3, have = [0, 0, 0, 0]; for (const c of h) if (!joker(c)) have[suit(c)]++;
  let best = -1, to = l[0]; for (const c of l) { const r = joker(c) ? 0 : rank(c), v = (HIT(c) ? (near ? 6 : s.atk ? 3 : -2 - HIT(c) / 4) : r === 11 ? (near ? 5 : 1) : r === 13 ? (h.length === 2 || h.some(x => x !== c && !joker(x) && (suit(x) === suit(c) || rank(x) === 13)) ? 4 : 0) : r === 7 ? -.5 : 1) + (joker(c) ? 0 : have[suit(c)] * .4) + rng() * 1.2 + 10; if (v > best) { best = v; to = c; } }
  return !joker(to) && rank(to) === 7 && h.length > 1 ? (have[suit(to)]--, `${to}:${have.indexOf(Math.max(...have))}`) : String(to);
}
export const rival = (s, rng) => act(s, pick(s, rng), rng);
/** Deal the cards I cannot see again and again, play every choice to the end against sensible friends, count the wins. The same deals are used for every choice. */
export function coach(s, rng, n = 400) {
  const me = s.turn, l = moves(s), ev = Object.fromEntries(l.map(k => [k, 0])), hid = [...s.deck, ...s.hands.flatMap((h, i) => i === me ? [] : h)];
  for (let i = 0; i < n; i++) { const d = shuffle(hid, rng), base = copy(s); for (let p = 0; p < 3; p++) if (p !== me) base.hands[p] = d.splice(0, s.hands[p].length); base.deck = d; for (const k of l) { const t = play(copy(base), k, rng); while (!t.end) play(t, pick(t, rng), rng); if (t.end.win === me) ev[k] += 100 / n; } }
  return { ev, slack: 8 };
}
