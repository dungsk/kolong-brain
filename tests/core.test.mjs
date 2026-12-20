import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
import { GAMES } from '../js/games/registry.js';

const rec = (gameId, level, result, extra = {}) => ({ gameId, level, seed: 1, moves: [], result, stats: { turns: 5, solved: result === 'win' }, timer: false, date: '2026-12-06', at: 0, ...extra });

test('mulberry32 is repeatable and KST date flips at 15:00 UTC', () => {
  const a = C.mulberry32(42), b = C.mulberry32(42);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  assert.equal(C.kstDate(Date.parse('2026-12-06T14:59:59Z')), '2026-12-06');
  assert.equal(C.kstDate(Date.parse('2026-12-06T15:00:00Z')), '2026-12-07');
  assert.equal(C.dayIndex('2026-12-07') - C.dayIndex('2026-12-06'), 1);
});

test('levels open one by one after a win at the level below', () => {
  let s = C.emptySave();
  assert.deepEqual(C.openLevels(s, 'baseball'), ['easy']);
  s = C.addRecord(s, rec('baseball', 'easy', 'loss'));
  assert.deepEqual(C.openLevels(s, 'baseball'), ['easy']);
  s = C.addRecord(s, rec('baseball', 'easy', 'win'));
  assert.deepEqual(C.openLevels(s, 'baseball'), ['easy', 'normal']);
  assert.deepEqual(C.openLevels(s, 'auction'), ['easy']);
  s = C.addRecord(s, rec('baseball', 'normal', 'win'));
  assert.deepEqual(C.openLevels(s, 'baseball'), ['easy', 'normal', 'hard']);
});

test('log keeps the newest 300 records, never mutates, and unlocks survive trimming', () => {
  let s = C.addRecord(C.emptySave(), rec('auction', 'easy', 'win'));
  for (let i = 0; i < 320; i++) { const prev = s; s = C.addRecord(s, rec('baseball', 'easy', 'loss', { at: i })); assert.notEqual(prev.records, s.records); }
  assert.equal(s.records.length, 300);
  assert.equal(s.records[299].at, 319);
  assert.deepEqual(C.openLevels(s, 'auction'), ['easy', 'normal']);
});

test('stats: W/D/L and rate per level, timer kept apart, baseball tries, memory best', () => {
  let s = C.emptySave();
  for (const [r, t, timer] of [['win', 4], ['win', 6], ['loss', 9], ['draw', 12], ['win', 5, true]])
    s = C.addRecord(s, rec('baseball', 'easy', r, { stats: { turns: t, solved: r === 'win' }, timer: !!timer }));
  s = C.addRecord(s, rec('digits', 'easy', 'loss', { stats: { best: 5, correct: 2, total: 4 } }));
  s = C.addRecord(s, rec('digits', 'easy', 'win', { stats: { best: 7, correct: 4, total: 5 } }));
  const st = C.gameStats(s, GAMES);
  const bb = st.find(g => g.id === 'baseball');
  assert.deepEqual(bb.rows[0], { level: 'easy', timer: false, n: 4, win: 2, draw: 1, loss: 1, rate: 50 });
  assert.deepEqual(bb.rows[1], { level: 'easy', timer: true, n: 1, win: 1, draw: 0, loss: 0, rate: 100 });
  assert.equal(bb.tries.all, 5);
  const dg = st.find(g => g.id === 'digits');
  assert.deepEqual(dg.memory, { best: 7, accuracy: 67, trend: [5, 7] });
});

test('quiz: first answer only, 3/3 check, accuracy and time by type', () => {
  let s = C.emptySave();
  s = C.answerQuiz(s, '2026-12-06', 3, 'q1', 2, true, 30000);
  const same = C.answerQuiz(s, '2026-12-06', 3, 'q1', 1, false, 1000);
  assert.equal(same, s);
  s = C.answerQuiz(s, '2026-12-06', 3, 'q2', 0, true, 50000);
  assert.equal(C.quizPerfect(s, '2026-12-06', ['q1', 'q2', 'q3']), false);
  s = C.answerQuiz(s, '2026-12-06', 3, 'q3', 4, true, 40000);
  assert.equal(C.quizPerfect(s, '2026-12-06', ['q1', 'q2', 'q3']), true);
  const qs = C.quizStats(s, [{ id: 'q1', type: 'a' }, { id: 'q2', type: 'a' }, { id: 'q3', type: 'b' }]);
  assert.deepEqual(qs, [{ type: 'a', n: 2, rate: 100, secs: 40 }, { type: 'b', n: 1, rate: 100, secs: 40 }]);
});

test('rewards: first win of the day pays once, quiz pays only on 3/3', async () => {
  const mem = {};
  globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
  const { reward } = await import('../js/bones.js');
  assert.equal(reward(C.winRewardId('2026-12-06'), C.REWARD, 'win'), true);
  assert.equal(reward(C.winRewardId('2026-12-06'), C.REWARD, 'win'), false);
  assert.equal(reward(C.winRewardId('2026-12-07'), C.REWARD, 'win'), true);
  assert.equal(JSON.parse(mem['kolong-bones']).pending.length, 2);
  delete globalThis.localStorage;
});

test('parseSave survives junk', () => {
  assert.deepEqual(C.parseSave('nope'), C.emptySave());
  assert.deepEqual(C.parseSave('{"records":5}'), C.emptySave());
});

test('drawers: old wins still count, one easy game cannot carry a drawer, the first case of the day counts', () => {
  const old = C.parseSave(JSON.stringify({ v: 1, records: [rec('digits', 'easy', 'win'), rec('digits', 'normal', 'loss')], unlocked: {}, quiz: {} }));
  assert.deepEqual(old.mind.digits, { w: [1], n: 2, last: [1, 0] });
  let s = C.emptySave(); for (let i = 0; i < 30; i++) s = C.logMind(s, 'liar', 0, true); assert.equal(C.points(s, ['liar'], '추리'), 5); s = C.logMind(s, 'liar', 2, true); assert.equal(C.points(s, ['liar'], '추리'), 8); assert.equal(s.mind.liar.last.length, 10);
  assert.equal(C.rank(0).name, '9급'); assert.deepEqual([C.rank(8).name, C.rank(8).next, C.rank(8).left], ['7급', '6급', 1]); assert.equal(C.rank(999).next, null);
  s = C.logCase(s, '2026-12-20', { parts: { 추리: [2, 2], 기억: [1, 2] }, win: true }); s = C.logCase(s, '2026-12-21', { parts: {}, win: false }); assert.equal(C.logCase(s, '2026-12-21', { win: true }), s); assert.equal(C.points(s, ['liar'], '추리'), 9); assert.equal(C.points(s, [], '기억'), 0);
  assert.equal(C.streak(s, '2026-12-21'), 2); assert.equal(C.streak(s, '2026-12-22'), 2); assert.equal(C.streak(s, '2026-12-23'), 0);
});
