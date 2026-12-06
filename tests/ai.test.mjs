// AI strength (plan.md 1, 2). Seeds are fixed so the numbers are the same on every run.
// Auction win rate = wins / games (a draw is not a win). Printed numbers are the evidence for the report.
import test from 'node:test';
import assert from 'node:assert/strict';
import B, { CODES, judge } from '../js/games/baseball.js';
import A, { FIXED } from '../js/games/auction.js';
import { mulberry32 } from '../js/core.js';

function baseballRun(level) {
  const rng = mulberry32(7);
  let sum = 0, worst = 0;
  for (const secret of CODES) {
    const mine = [];
    let n = 0;
    while (n < 40) {
      n++;
      const g = B.aiMove({ mine }, level, rng).move, res = judge(secret, g);
      mine.push({ guess: g, res });
      if (res.s === 3) break;
    }
    sum += n; worst = Math.max(worst, n);
  }
  return { mean: sum / CODES.length, worst };
}

test('baseball AI over all 504 secrets: easy > normal > hard, hard mean <= 5.4 and worst <= 7', () => {
  const r = Object.fromEntries(['easy', 'normal', 'hard'].map(l => [l, baseballRun(l)]));
  console.log('baseball attempts', JSON.stringify(Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { mean: +v.mean.toFixed(3), worst: v.worst }]))));
  assert.ok(r.easy.mean > r.normal.mean && r.normal.mean > r.hard.mean);
  assert.ok(r.hard.mean <= 5.4 && r.hard.worst <= 7);
});

const policy = name => FIXED[name] || ((v, _l, rng) => A.aiMove(v, name, rng));
// paired (default): every prize seed is played twice, a in 'me' then a in 'ai', so seat luck cancels on the same prize order.
// Each policy owns its rng stream, and the stream moves with it when seats swap. Unpaired: a always plays 'me'.
function duel(a, b, { games = 500, paired = true } = {}) {
  let w = 0, d = 0, l = 0;
  for (let g = 0; g < games; g++) {
    const k = paired ? g >> 1 : g, sw = paired && g % 2 === 1, P = { me: sw ? b : a, ai: sw ? a : b };
    const rngA = mulberry32(1000 + k), rngB = mulberry32(3000 + k), R = { me: sw ? rngB : rngA, ai: sw ? rngA : rngB };
    let s = A.init(5000 + k);
    while (!A.isOver(s)) s = A.apply(s, { me: policy(P.me)(A.view(s, 'me'), P.me, R.me).move, ai: policy(P.ai)(A.view(s, 'ai'), P.ai, R.ai).move });
    let win = A.winner(s);
    if (sw && win !== 'draw') win = win === 'me' ? 'ai' : 'me';
    if (win === 'me') w++; else if (win === 'draw') d++; else l++;
  }
  return { w, d, l, rate: w / games };
}

test('auction AI strength over 500 seeded games each', () => {
  const pairs = [['hard', 'normal', 0.6], ['normal', 'easy', 0.6], ['hard', 'match', 0.55], ['hard', 'plus1', 0.55], ['hard', 'random', 0.55]];
  for (const [a, b, min] of pairs) {
    const r = duel(a, b);
    console.log(`auction ${a} vs ${b}: W ${r.w} D ${r.d} L ${r.l} rate ${(r.rate * 100).toFixed(1)}%`);
    assert.ok(r.rate >= min, `${a} vs ${b} ${r.rate}`);
  }
});

test('auction balance: same level in fixed seats, win rates within 5 points', () => {
  for (const lv of ['easy', 'normal', 'hard']) {
    const r = duel(lv, lv, { paired: false });
    console.log(`auction seats ${lv}: me ${r.w} ai ${r.l} draw ${r.d}`);
    assert.ok(Math.abs(r.w - r.l) / 500 <= 0.05, lv);
  }
});
