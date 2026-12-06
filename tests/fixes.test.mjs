// Regression tests for the Codex game/AI review (_orca/brain/검증-게임.md, medium 1-5 and low 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import B, { CODES } from '../js/games/baseball.js';
import A, { contValue } from '../js/games/auction.js';
import D from '../js/games/digits.js';
import G from '../js/games/grid.js';
import * as C from '../js/core.js';
import * as T from '../js/texts.js';

test('M1 auction: a card that is not an integer 1..9 in hand plays the smallest card', () => {
  const s = A.init(1);
  const r = A.apply(s, { me: 33, ai: 9 });
  assert.equal(r.log[0].me, 1, '33 must not win');
  assert.equal(r.log[0].win, 'ai');
  for (const bad of [0, 10, -1, 1.5, '5', null, undefined, NaN, 2 ** 32 + 5]) {
    assert.equal(A.apply(s, { me: bad, ai: 9 }).log[0].me, 1, String(bad));
  }
  const used = A.apply(s, { me: 4, ai: 9 });
  assert.equal(A.apply(used, { me: 4, ai: 2 }).log[1].me, 1, 'a card already played');
});

test('M2 memory: grid goes up to the full board, digits stop at 16 and the rules say so', () => {
  for (const [level, full] of [['easy', 16], ['hard', 25]]) {
    let s = G.init(3, { level });
    while (!G.isOver(s)) s = G.apply(G.apply(s, { me: 'seen' }), { me: s.answer });
    assert.equal(s.best, full, level);
    assert.equal(G.winner(s), 'me');
  }
  let d = D.init(3, { level: 'easy' });
  while (!D.isOver(d)) d = D.apply(D.apply(d, { me: 'seen' }), { me: d.answer });
  assert.equal(d.best, 16);
  assert.ok(T.RULES.digits.lines.some(l => l.includes('16')), 'digit cap stated in the rules');
});

test('M3 auction rollout: carry-over and prize order are averaged, not ignored', () => {
  const m = cs => cs.reduce((a, c) => a | (1 << (c - 1)), 0);
  // me [5,1], them [5,2], prizes [8,3], no carry: 8 first -> -11, 3 first -> -3, mean -7
  assert.equal(contValue(m([5, 1]), m([5, 2]), m([8, 3]), 0), -7);
  // a single last prize lost on a tie
  assert.equal(contValue(m([4]), m([4]), m([9]), 6), 0);
  assert.equal(contValue(m([5]), m([4]), m([9]), 6), 15);
});

test('M4 auction review never recommends a worse card (seed 1, 6:1 then 5:9)', () => {
  let s = A.init(1);
  s = A.apply(s, { me: 6, ai: 1 });
  s = A.apply(s, { me: 5, ai: 9 });
  while (!A.isOver(s)) s = A.apply(s, { me: A.legalMoves(s, 'me')[0], ai: A.legalMoves(s, 'ai').at(-1) });
  const r = A.review(s);
  for (const m of r.moments) assert.ok(m.loss >= 0, `turn ${m.turn} loss ${m.loss}`);
  for (const t of r.summary.forks) {
    const m = r.moments.find(x => x.turn === t);
    assert.notEqual(m.mine, m.best);
    assert.ok(m.loss > 0);
  }
  for (const m of r.moments) if (m.dist.length) assert.ok(Math.abs(m.dist.reduce((a, d) => a + d.p, 0) - 100) <= 2, 'shown odds add up');
});

test('M5 baseball "any number" comes from the game seed', () => {
  const a = B.randomCodes(42), b = B.randomCodes(42), c = B.randomCodes(43);
  const xa = [a(), a(), a()], xb = [b(), b(), b()], xc = [c(), c(), c()];
  assert.deepEqual(xa, xb);
  assert.notDeepEqual(xa, xc);
  assert.ok(xa.every(x => CODES.includes(x)));
  const play = readFileSync(new URL('../js/play.js', import.meta.url), 'utf8');
  assert.match(play, /randomCode: game\.randomCodes\(seed\)/);
  assert.doesNotMatch(play, /Math\.random/);
});

test('L2 quiz reward: 3 distinct ids, 2/3 no, 3/3 pays once, re-answer pays nothing', async () => {
  const day = '2026-12-06', ids = ['q1', 'q2', 'q3'];
  let s = C.emptySave();
  s = C.answerQuiz(s, day, 3, 'q1', 0, true, 1000);
  assert.equal(C.quizPerfect(s, day, ['q1']), false, 'one id is not 3/3');
  assert.equal(C.quizPerfect(s, day, ['q1', 'q1', 'q1']), false, 'repeated ids');
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const { reward } = await import('../js/bones.js');
  const pay = sv => C.quizPerfect(sv, day, ids) && reward(C.quizRewardId(day), C.REWARD, 'quiz');
  s = C.answerQuiz(s, day, 3, 'q2', 0, true, 1000);
  assert.equal(pay(s), false, '2/3');
  s = C.answerQuiz(s, day, 3, 'q3', 0, true, 1000);
  assert.equal(pay(s), true, '3/3');
  const again = C.answerQuiz(s, day, 3, 'q3', 1, false, 1000);
  assert.equal(again, s);
  assert.equal(pay(again), false, 'paid once');
  let w = C.answerQuiz(C.emptySave(), day, 3, 'q1', 0, true, 1);
  w = C.answerQuiz(C.answerQuiz(w, day, 3, 'q2', 1, false, 1), day, 3, 'q3', 0, true, 1);
  assert.equal(C.quizPerfect(w, day, ids), false, 'a wrong first answer');
  delete globalThis.localStorage;
});
