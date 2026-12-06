// Bone auction (plan.md 2): Goofspiel (a public 1950s card game) with our twists - ties carry the prize forward,
// and after each round only the winner and the two cards' odd/even are shown. Pure; randomness only from the rng passed in.
// Cards and prizes are 1..9. A hand is a 9-bit mask (bit c-1 = card c).
import { mulberry32, shuffle, randInt } from '../core.js';

const FULL = 0x1ff;
const bit = c => 1 << (c - 1);
export const cardsOf = mask => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => mask & bit(c));
const sum = xs => xs.reduce((a, b) => a + b, 0);

export function init(seed) {
  return { seed, prizes: shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], mulberry32(seed)), round: 0, hands: { me: FULL, ai: FULL },
    carry: 0, score: { me: 0, ai: 0 }, log: [], over: false };
}
const stakeOf = s => s.prizes[s.round] + s.carry;

export function apply(s, moves) {
  if (s.over) return s;
  // anything but an integer 1..9 still in hand plays the smallest (a bare bit test wraps 33 onto card 1)
  const legal = p => { const c = moves[p]; return Number.isInteger(c) && c >= 1 && c <= 9 && (s.hands[p] & bit(c)) ? c : cardsOf(s.hands[p])[0]; };
  const me = legal('me'), ai = legal('ai'), stake = stakeOf(s), last = s.round === 8;
  const win = me > ai ? 'me' : ai > me ? 'ai' : 'tie';
  const score = { ...s.score };
  if (win !== 'tie') score[win] += stake;
  const log = [...s.log, { prize: s.prizes[s.round], stake, me, ai, win }];
  return { ...s, round: s.round + 1, hands: { me: s.hands.me & ~bit(me), ai: s.hands.ai & ~bit(ai) },
    carry: win === 'tie' && !last ? stake : 0, score, log, over: last };
}
const winnerOf = s => (!s.over ? null : s.score.me > s.score.ai ? 'me' : s.score.ai > s.score.me ? 'ai' : 'draw');

// what player p may know: own cards, revealed prizes, and per past round the other card's parity and who won
export function view(s, p) {
  const o = p === 'me' ? 'ai' : 'me';
  const shown = s.prizes.slice(0, s.over ? 9 : s.round + 1);
  return {
    round: s.round, over: s.over, winner: winnerOf(s),
    prize: s.over ? null : s.prizes[s.round], carry: s.carry, stake: s.over ? 0 : stakeOf(s),
    shown, restPrizes: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => !shown.includes(x)),
    hand: cardsOf(s.hands[p]), score: { mine: s.score[p], theirs: s.score[o] },
    history: s.log.map(l => ({ prize: l.prize, stake: l.stake, mine: l[p], theirOdd: l[o] % 2 === 1,
      result: l.win === 'tie' ? 'tie' : l.win === p ? 'win' : 'loss', theirs: s.over ? l[o] : null })),
    theirOrder: s.over ? s.log.map(l => l[o]) : null,
  };
}

// ---- belief: exact weight of every opponent card sequence that fits what was shown ----
// policy(hand, ctx) -> probability of each card in hand (default: any card equally likely, which is a plain count).
// returns { hands: [{ mask (their remaining cards), w }], like (how well the policy explains what was shown) }
const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export function beliefWith(v, policy) {
  let f = new Map([[0, 1]]), shown = [];
  for (const h of v.history) {
    shown = [...shown, h.prize];
    const ctx = { prize: h.prize, stake: h.stake, restPrizes: ALL.filter(x => !shown.includes(x)) };
    const next = new Map();
    for (const [used, n] of f) {
      const hand = cardsOf(FULL & ~used), probs = policy ? policy(hand, ctx) : null;
      hand.forEach((c, i) => {
        if ((c % 2 === 1) !== h.theirOdd) return;
        if (h.result === 'win' ? !(c < h.mine) : h.result === 'loss' ? !(c > h.mine) : c !== h.mine) return;
        const q = probs ? probs[i] : 1 / hand.length;
        next.set(used | bit(c), (next.get(used | bit(c)) || 0) + n * q);
      });
    }
    f = next;
  }
  const total = sum([...f.values()]);
  return { hands: total > 0 ? [...f].map(([used, n]) => ({ mask: FULL & ~used, w: n / total })) : [], like: total };
}
export const belief = v => beliefWith(v).hands;
export function marginals(bel) {
  const p = Array(10).fill(0);
  for (const { mask, w } of bel) for (const c of cardsOf(mask)) p[c] += w;
  return p;
}

// continuation guess: both sides play rank-matching (k-th biggest card on k-th biggest prize) for the rest of the game.
// That fixes which card pair meets which prize; the hidden prize order still decides where ties carry and whether the
// last tie is lost, so the value is the exact mean over every remaining prize order (memo over prize subset and carry).
const contCache = new Map();
export function contValue(myMask, opMask, prizeMask, carry) {
  const key = ((myMask * 512 + opMask) * 512 + prizeMask) * 64 + carry;
  let v = contCache.get(key);
  if (v === undefined) {
    const a = cardsOf(myMask).reverse(), b = cardsOf(opMask).reverse(), pz = cardsOf(prizeMask).reverse();
    const sign = new Map(pz.map((p, i) => [p, Math.sign(a[i] - b[i])])), memo = new Map();
    const ev = (left, c) => {
      const k = left * 64 + c;
      if (memo.has(k)) return memo.get(k);
      const ps = cardsOf(left);
      let t = 0;
      for (const p of ps) {
        const sg = sign.get(p), rest = left & ~bit(p);
        t += sg ? sg * (p + c) + (rest ? ev(rest, 0) : 0) : rest ? ev(rest, Math.min(p + c, 63)) : 0;
      }
      memo.set(k, t / ps.length);
      return t / ps.length;
    };
    v = prizeMask ? ev(prizeMask, carry) : 0;
    contCache.set(key, v);
  }
  return v;
}
const cont = contValue;

// zero-sum matrix game by regret matching (rows maximize). Returns average strategies.
export function solve(M, iters = 300) {
  const R = M.length, C = M[0].length;
  const rr = new Float64Array(R), cr = new Float64Array(C), xs = new Float64Array(R), ys = new Float64Array(C);
  const x = new Float64Array(R), y = new Float64Array(C), rowV = new Float64Array(R), colV = new Float64Array(C);
  const strat = (reg, out) => {
    let t = 0; for (let i = 0; i < reg.length; i++) t += Math.max(reg[i], 0);
    for (let i = 0; i < reg.length; i++) out[i] = t > 0 ? Math.max(reg[i], 0) / t : 1 / reg.length;
  };
  for (let it = 0; it < iters; it++) {
    strat(rr, x); strat(cr, y);
    rowV.fill(0); colV.fill(0);
    let ev = 0;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { rowV[i] += M[i][j] * y[j]; colV[j] += M[i][j] * x[i]; }
    for (let i = 0; i < R; i++) ev += rowV[i] * x[i];
    for (let i = 0; i < R; i++) { rr[i] += rowV[i] - ev; xs[i] += x[i]; }
    for (let j = 0; j < C; j++) { cr[j] += ev - colV[j]; ys[j] += y[j]; }
  }
  return { x: [...xs].map(v => v / iters), y: [...ys].map(v => v / iters) };
}

// ---- reading the opponent: simple bidding styles a person (or a bot) often falls into ----
const stakeRankOf = ctx => (ctx.restPrizes.length ? ctx.restPrizes.filter(p => p < ctx.stake).length / ctx.restPrizes.length : 1);
const near = (hand, t) => hand.reduce((b, c) => (Math.abs(c - t) < Math.abs(b - t) ? c : b), hand[0]);
const sharp = (hand, card) => hand.map(c => (c === card ? 0.94 : 0.06 / Math.max(1, hand.length - 1)));
export const STYLES = {
  match: { prior: 0.15, name: '상품과 같은 카드', policy: (hand, ctx) => sharp(hand, near(hand, ctx.prize)) },
  plus1: { prior: 0.15, name: '상품보다 하나 큰 카드', policy: (hand, ctx) => sharp(hand, near(hand, Math.min(9, ctx.prize + 1))) },
  ranked: { prior: 0.2, name: '상품 크기에 비례', policy: (hand, ctx) => {
    const k = Math.round(stakeRankOf(ctx) * (hand.length - 1));
    const raw = hand.map((_, i) => (i === k ? 0.5 : Math.abs(i - k) === 1 ? 0.22 : 0.06 / hand.length));
    const t = sum(raw); return raw.map(r => r / t);
  } },
};
const UNKNOWN_PRIOR = 0.5;
// posterior over styles + what each style predicts for this round
export function readStyles(v) {
  const ctx = { prize: v.prize, stake: v.stake, restPrizes: v.restPrizes };
  const out = Object.entries(STYLES).map(([id, st]) => {
    const b = beliefWith(v, st.policy), pred = Array(10).fill(0);
    for (const { mask, w } of b.hands) { const hand = cardsOf(mask); st.policy(hand, ctx).forEach((q, i) => { pred[hand[i]] += w * q; }); }
    return { id, name: st.name, score: st.prior * b.like, pred };
  });
  const unk = UNKNOWN_PRIOR * beliefWith(v).like, tot = unk + sum(out.map(o => o.score));
  return { styles: out.map(o => ({ ...o, post: o.score / tot })), unknown: unk / tot };
}

// the hard AI's thinking for one round: value matrix over (my card, their card), mixed strategy, belief
export function think(v) {
  const bel = belief(v), marg = marginals(bel);
  const mine = v.hand, cols = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(c => marg[c] > 1e-9);
  const myMask = sum(mine.map(bit)), prizeMask = sum(v.restPrizes.map(bit)), last = v.restPrizes.length === 0;
  const M = mine.map(a => cols.map(b => {
    let tot = 0, w = 0;
    for (const { mask, w: q } of bel) {
      if (!(mask & bit(b))) continue;
      const imm = a > b ? v.stake : a < b ? -v.stake : 0;
      tot += q * (imm + (last ? 0 : cont(myMask & ~bit(a), mask & ~bit(b), prizeMask, a === b ? Math.min(v.stake, 63) : 0)));
      w += q;
    }
    return tot / w;
  }));
  const eq = solve(M);
  // blend the cautious equilibrium guess of their card with what the styles predict, weighted by how well each explains the past
  const rd = readStyles(v);
  const y = cols.map((b, j) => rd.unknown * eq.y[j] + sum(rd.styles.map(st => st.post * st.pred[b])));
  const values = mine.map((a, i) => sum(M[i].map((m, j) => m * y[j])));
  let x = eq.x;
  if (rd.unknown < 0.5) { const best = values.indexOf(Math.max(...values)); x = mine.map((_, i) => (i === best ? 1 : 0)); }
  return { mine, cols, M, x, y, values, marg, hands: bel.length, read: rd };
}

function sample(cards, probs, rng) {
  const keep = probs.map(p => (p >= 0.05 ? p : 0)), t = sum(keep);
  let r = rng() * t;
  for (let i = 0; i < cards.length; i++) { r -= keep[i]; if (r < 0 && keep[i] > 0) return cards[i]; }
  return cards[probs.indexOf(Math.max(...probs))];
}
// where the stake sits among the prizes still to come (0 = smallest, 1 = biggest)
const stakeRank = v => (v.restPrizes.length ? v.restPrizes.filter(p => p < v.stake).length / v.restPrizes.length : 1);

export function aiMove(v, level, rng) {
  const hand = v.hand;
  if (hand.length === 1) return { move: hand[0], why: { candidates: [{ move: hand[0], value: 0, p: 1 }], note: '마지막 한 장' } };
  if (level === 'hard') {
    const t = think(v);
    const move = sample(t.mine, t.x, rng);
    return { move, why: { candidates: t.mine.map((c, i) => ({ move: c, value: Math.round(t.values[i] * 100) / 100, p: Math.round(t.x[i] * 1000) / 1000 })),
      theirs: t.cols.map(c => ({ card: c, held: Math.round(t.marg[c] * 1000) / 1000 })), hands: t.hands,
      note: `상대 손패 경우 ${t.hands}가지, 혼합 전략에서 뽑기` } };
  }
  const frac = stakeRank(v);
  if (level === 'easy') {
    const i = Math.max(0, Math.min(hand.length - 1, Math.round(frac * (hand.length - 1) + (rng() * 3 - 1.5))));
    return { move: hand[i], why: { candidates: [{ move: hand[i], value: frac }], note: '상품 크기에 맞춘 카드 + 흔들기' } };
  }
  // normal: their possible hands from parity and wins, and the guess that they bid in proportion to the prize
  const ctx = { prize: v.prize, stake: v.stake, restPrizes: v.restPrizes }, pred = Array(10).fill(0);
  for (const { mask, w } of belief(v)) { const h = cardsOf(mask); STYLES.ranked.policy(h, ctx).forEach((q, i) => { pred[h[i]] += w * q; }); }
  const winP = a => sum(pred.slice(0, a));
  const cands = hand.map(a => ({ move: a, value: Math.round(winP(a) * 1000) / 1000 }));
  if (frac < 1 / 3) return { move: hand[0], why: { candidates: cands, note: '작은 상품이라 가장 작은 카드 버리기' } };
  const need = 0.45 + 0.5 * frac;
  const pick = cands.find(c => c.value >= need) || cands[cands.length - 1];
  return { move: pick.move, why: { candidates: cands, note: `이길 확률 ${Math.round(need * 100)}% 넘는 가장 싼 카드` } };
}

// fixed strategies (used by the strength tests): bid the prize, bid prize+1, bid at random
const nearest = (hand, t) => hand.reduce((b, c) => (Math.abs(c - t) < Math.abs(b - t) ? c : b), hand[0]);
export const FIXED = {
  match: v => ({ move: nearest(v.hand, v.prize) }),
  plus1: v => ({ move: nearest(v.hand, Math.min(9, v.prize + 1)) }),
  random: (v, _l, rng) => ({ move: v.hand[randInt(rng, v.hand.length)] }),
};

export function review(s) {
  let st = init(s.seed);
  const moments = s.log.map((l, i) => {
    const v = view(st, 'me');
    st = apply(st, { me: l.me, ai: l.ai });
    if (v.hand.length === 1) return { turn: i + 1, mine: l.me, best: l.me, loss: 0, note: 'last', stake: l.stake, dist: [] };
    const t = think(v);
    // best and loss use the same evaluator as my card, so loss >= 0; dist is what sample() really draws from
    const bi = t.values.indexOf(Math.max(...t.values)), mi = t.mine.indexOf(l.me);
    const keep = t.x.map(p => (p >= 0.05 ? p : 0)), kt = sum(keep);
    return { turn: i + 1, mine: l.me, best: t.mine[bi], loss: Math.round((t.values[bi] - t.values[mi]) * 10) / 10,
      stake: l.stake, win: l.win, note: 'ok', dist: t.mine.map((c, k) => ({ card: c, p: Math.round((keep[k] / kt) * 100) })) };
  });
  const forks = moments.filter(m => m.loss >= 0.5 && m.mine !== m.best).sort((a, b) => b.loss - a.loss).slice(0, 2).map(m => m.turn);
  return { moments, summary: { forks, score: s.score } };
}

export default {
  id: 'auction', name: '뼈다귀 경매', blurb: '숫자 카드로 뼈다귀를 따내는 눈치 싸움',
  players: ['me', 'ai'], levels: ['easy', 'normal', 'hard'],
  init, apply, view, aiMove, review,
  toMove: s => (s.over ? [] : ['me', 'ai']),
  legalMoves: (s, p) => (s.over ? [] : cardsOf(s.hands[p])),
  isOver: s => s.over,
  winner: winnerOf,
  stats: s => ({ turns: s.log.length, mine: s.score.me, theirs: s.score.ai, ties: s.log.filter(l => l.win === 'tie').length }),
};
