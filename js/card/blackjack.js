// Blackjack with every choice worked out exactly. The shoe is shuffled after every card, so each draw has the same odds. Pure.
import { rank } from './deck.js';
const P = [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 4].map(n => n / 13), V = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const value = c => { const r = rank(c); return r === 14 ? 1 : Math.min(10, r); };
/** Total of a hand, and whether an ace is counted as eleven. */
export function total(cards) { let n = 0, ace = false; for (const c of cards) { const v = value(c); n += v; ace ||= v === 1; } const soft = ace && n < 12; return { n: soft ? n + 10 : n, soft }; }
const memo = new Map(), keep = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const add = (n, soft, v) => { let t = n + (v === 1 ? 11 : v), s = soft || v === 1; if (v === 1 && soft) { t -= 10; } if (t > 21 && s) { t -= 10; s = false; } return [t, s]; };
/** Where the dealer ends: { 17..21, bust }. The dealer stops on every 17 and has already looked for a blackjack. */
export const dealer = up => keep('d' + up, () => {
  const out = { 17: 0, 18: 0, 19: 0, 20: 0, 21: 0, bust: 0 }, bad = up === 1 ? 10 : up === 10 ? 1 : 0, go = (n, soft, p, first) => { if (n > 21) { out.bust += p; return; } if (n > 16) { out[n] += p; return; } for (const v of V) if (!(first && v === bad)) go(...add(n, soft, v), p * P[v] / (first && bad ? 1 - P[bad] : 1), false); };
  go(up === 1 ? 11 : up, up === 1, 1, true); return out;
});
export const stand = (n, up) => keep(`s${n},${up}`, () => { if (n > 21) return -1; const d = dealer(up); let e = d.bust; for (let t = 17; t < 22; t++) e += d[t] * Math.sign(n - t); return e; });
export const hit = (n, soft, up) => keep(`h${n},${soft},${up}`, () => V.reduce((e, v) => { const [t, s] = add(n, soft, v); return e + P[v] * (t > 21 ? -1 : Math.max(stand(t, up), hit(t, s, up))); }, 0));
export const double = (n, soft, up) => V.reduce((e, v) => e + P[v] * 2 * stand(add(n, soft, v)[0], up), 0);
/** Two hands from one pair. No doubling or splitting again afterwards, and split aces get one card each. */
export const split = (v, up) => 2 * V.reduce((e, w) => { const [t, s] = add(v === 1 ? 11 : v, v === 1, w); return e + P[w] * (v === 1 ? stand(t, up) : Math.max(stand(t, up), hit(t, s, up))); }, 0);
export function coach(s) { const h = s.hands[s.i], { n, soft } = total(h.cards), up = value(s.up), ev = { stand: stand(n, up), hit: hit(n, soft, up) }; if (moves(s).includes('double')) ev.double = double(n, soft, up); if (moves(s).includes('split')) ev.split = split(value(h.cards[0]), up); return { ev, bust: dealer(up).bust, slack: .015 }; }

const draw = rng => Math.floor(rng() * 52);
/** Only hands with something to think about: no natural 21, nothing already safe, nothing that cannot go wrong. */
export function deal(rng) { let a, b, t; do { a = draw(rng); b = draw(rng); t = total([a, b]); } while (t.n === 21 || (t.n < 9 && value(a) !== value(b)) || (!t.soft && t.n > 17 && value(a) !== value(b)) || (t.n === 20 && !t.soft)); const up = draw(rng); let hole; do hole = draw(rng); while (total([up, hole]).n === 21); return { hands: [{ cards: [a, b], bet: 1 }], i: 0, up, house: [up, hole], split: false, end: null }; }
export const moves = s => { const c = s.hands[s.i].cards; return ['hit', 'stand', ...(c.length === 2 && !s.split ? ['double'] : []), ...(c.length === 2 && !s.split && value(c[0]) === value(c[1]) ? ['split'] : [])]; };
export function act(s, k, rng) {
  if (s.end) return s; const hands = s.hands.map(h => ({ ...h, cards: [...h.cards] })), h = hands[s.i]; let next = k === 'stand';
  if (k === 'hit' || k === 'double') { h.cards.push(draw(rng)); if (k === 'double') { h.bet = 2; next = true; } if (total(h.cards).n > 20) next = true; }
  let t = { ...s, hands }; if (k === 'split') { t.split = true; t.hands = h.cards.map(c => ({ cards: [c, draw(rng)], bet: 1 })); if (value(h.cards[0]) === 1) return finish({ ...t, i: 1 }, rng); while (t.i < 2 && total(t.hands[t.i].cards).n === 21) t.i++; return t.i > 1 ? finish(t, rng) : t; }
  if (!next) return t; t.i++; while (t.hands[t.i] && total(t.hands[t.i].cards).n === 21) t.i++; return t.hands[t.i] ? t : finish(t, rng);
}
function finish(t, rng) { const house = [...t.house]; if (t.hands.some(h => total(h.cards).n < 22)) while (total(house).n < 17) house.push(draw(rng)); const d = total(house).n, gains = t.hands.map(h => { const n = total(h.cards).n; return h.bet * (n > 21 ? -1 : d > 21 ? 1 : Math.sign(n - d)); }); return { ...t, i: t.hands.length - 1, house, end: { gains, gain: gains.reduce((a, b) => a + b, 0), house: d } }; }
