import test from 'node:test';
import assert from 'node:assert/strict';
import B, { CODES, judge, candidates } from '../js/games/baseball.js';
import A, { belief, marginals } from '../js/games/auction.js';
import D, { whereWrong } from '../js/games/digits.js';
import G, { compareCells } from '../js/games/grid.js';

const freeze = o => { Object.values(o).forEach(v => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };

test('baseball judge: hand-checked samples and whole-table symmetry', () => {
  assert.deepEqual(judge('123', '123'), { s: 3, b: 0 });
  assert.deepEqual(judge('123', '321'), { s: 1, b: 2 });
  assert.deepEqual(judge('123', '456'), { s: 0, b: 0 });
  assert.deepEqual(judge('947', '479'), { s: 0, b: 3 });
  assert.deepEqual(judge('581', '518'), { s: 1, b: 2 });
  assert.equal(CODES.length, 504);
  for (let i = 0; i < CODES.length; i += 7) for (let j = 0; j < CODES.length; j += 11) {
    const a = judge(CODES[i], CODES[j]), b = judge(CODES[j], CODES[i]);
    assert.deepEqual(a, b);
    assert.ok(a.s + a.b <= 3);
  }
  assert.ok(!CODES.some(c => c.includes('0')));
  assert.equal(candidates([{ guess: '123', s: 3, b: 0 }]).length, 1);
});

test('baseball: simultaneous win is a draw, 12 turns end in a draw, null guess is a pass', () => {
  let s = B.init(1, { mySecret: '123' });
  s = { ...s, secret: { me: '123', ai: '456' } };
  const both = B.apply(s, { me: '456', ai: '123' });
  assert.equal(B.winner(both), 'draw');
  let t = s;
  for (let i = 0; i < 12; i++) t = B.apply(t, { me: null, ai: '789' });
  assert.equal(B.winner(t), 'draw');
  assert.equal(t.history[0].res.me, null);
  assert.equal(B.apply(s, { me: '456', ai: '789' }).winner, 'me');
});

test('baseball view hides the other secret until the end; apply never mutates', () => {
  const s = freeze(B.init(9, { mySecret: '987' }));
  const v = B.view(s, 'ai');
  assert.equal(v.theirSecret, null);
  assert.ok(!JSON.stringify(v).includes('"987"'));
  const n = B.apply(s, { me: '123', ai: '456' });
  assert.equal(s.history.length, 0);
  assert.equal(n.history.length, 1);
});

test('auction: higher card wins, ties carry, last tie is lost, cards cannot be reused', () => {
  let s = { ...A.init(3), prizes: [5, 2, 9, 1, 3, 4, 6, 7, 8] };
  s = A.apply(s, { me: 7, ai: 3 });
  assert.equal(s.score.me, 5);
  s = A.apply(s, { me: 4, ai: 4 });
  assert.equal(s.carry, 2);
  assert.deepEqual([s.score.me, s.score.ai], [5, 0]);
  s = A.apply(s, { me: 1, ai: 9 });
  assert.equal(s.score.ai, 11, 'prize 9 plus carried 2');
  assert.equal(s.carry, 0);
  assert.ok(!A.legalMoves(s, 'me').includes(7));
  const again = A.apply(s, { me: 7, ai: 2 }); // 7 is spent: plays the smallest left instead
  assert.equal(again.log.at(-1).me, 2);
  let t = { ...A.init(4), prizes: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
  for (let c = 1; c <= 9; c++) t = A.apply(t, { me: c, ai: c });
  assert.ok(t.over);
  assert.deepEqual(t.score, { me: 0, ai: 0 });
  assert.equal(A.winner(t), 'draw');
});

test('auction view shows only parity and outcome; full cards after the end', () => {
  let s = freeze(A.init(11));
  const n = A.apply(s, { me: 8, ai: 3 });
  assert.equal(s.log.length, 0);
  const v = A.view(n, 'ai');
  assert.deepEqual(v.history[0], { prize: s.prizes[0], stake: s.prizes[0], mine: 3, theirOdd: false, result: 'loss', theirs: null });
  assert.equal(v.theirOrder, null);
  assert.ok(!('prizes' in v) && v.shown.length === 2, 'only revealed prizes');
  // belief: their card was even and above 3 -> 4, 6 or 8 left out of the hand
  const m = marginals(belief(v));
  assert.ok(Math.abs(m[2] - 1) < 1e-9 && m[4] < 1 && m[8] < 1);
  assert.ok(Math.abs([4, 6, 8].reduce((a, c) => a + (1 - m[c]), 0) - 1) < 1e-9);
  let end = n;
  while (!A.isOver(end)) end = A.apply(end, { me: A.legalMoves(end, 'me')[0], ai: A.legalMoves(end, 'ai')[0] });
  assert.equal(A.view(end, 'ai').history[0].theirs, 8);
});

test('memory games: show -> recall, right grows, two misses end, recall view hides the answer', () => {
  let s = D.init(5, { level: 'easy' });
  assert.equal(s.answer.length, 4);
  assert.equal(D.view(s).show, s.answer);
  s = D.apply(s, { me: 'seen' });
  assert.equal(D.view(s).show, null);
  assert.ok(!JSON.stringify(D.view(s)).includes(s.answer));
  const right = D.apply(s, { me: s.answer });
  assert.equal(right.size, 5);
  assert.equal(right.best, 4);
  let w = D.apply(s, { me: '0000' });
  w = D.apply(D.apply(w, { me: 'seen' }), { me: '0000' });
  assert.ok(D.isOver(w));
  assert.equal(D.winner(w), 'ai');
  assert.deepEqual(whereWrong('123456', '123956'), { bad: [3], first: 'middle', parts: ['middle'] });
  assert.equal(D.view(D.init(1, { level: 'hard' })).showMs, 4 * 600);
  let h = D.apply(D.init(1, { level: 'hard' }), { me: 'seen' });
  assert.equal(D.apply(h, { me: h.answer }).best, 0, 'hard is said backwards');
  assert.equal(D.apply(h, { me: [...h.answer].reverse().join('') }).best, 4);
  let g = G.init(2, { level: 'normal' });
  assert.equal(g.answer.length, 4);
  assert.equal(G.view(g).side, 4);
  g = G.apply(g, { me: 'seen' });
  const gr = G.apply(g, { me: [...g.answer].reverse() });
  assert.equal(gr.best, 4, 'order of taps does not matter');
  g = G.apply(G.init(2, { level: 'hard' }), { me: 'seen' });
  assert.equal(G.view(g).side, 5);
  assert.equal(G.apply(g, { me: [...g.answer].reverse() }).best, 0, 'on hard the order counts');
  assert.equal(G.apply(g, { me: g.answer }).best, 3);
  assert.deepEqual(compareCells([1, 2, 3], [2, 3, 7]), { missed: [1], wrong: [7] });
});

test('memory goal: reaching the level goal makes me the winner', () => {
  let s = D.init(8, { level: 'easy' });
  while (!D.isOver(s)) {
    s = D.apply(s, { me: 'seen' });
    s = D.apply(s, { me: s.size < 7 ? s.answer : 'x' });
  }
  assert.equal(s.best, 6);
  assert.equal(D.winner(s), 'me');
  assert.equal(D.review(s).moments[0].turn, 4);
});
