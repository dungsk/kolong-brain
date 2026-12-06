// Daily quiz tests: format, type split, DAILY, KST day boundary, grading, first-answer-only, unique answers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { QUESTIONS, DAILY, TYPES } from '../js/quiz/data.js';
import { dayIndex, todaySet, grade, firstAnswerOnly, accuracyByType, getQuestion } from '../js/quiz/quiz.js';
import { MODELS } from './quiz-models.mjs';

const ids = QUESTIONS.map((q) => q.id);

test('30 questions, each with the full shape', () => {
  assert.equal(QUESTIONS.length, 30);
  assert.equal(new Set(ids).size, 30, 'question ids must be unique');
  for (const q of QUESTIONS) {
    const where = 'question ' + q.id;
    assert.ok(q.type in TYPES, where + ': type must be one of ' + Object.keys(TYPES));
    assert.ok([1, 2, 3].includes(q.level), where + ': level must be 1..3');
    assert.ok(typeof q.title === 'string' && q.title.length > 0, where + ': title');
    assert.ok(Array.isArray(q.body) && q.body.length >= 2 && q.body.every((s) => typeof s === 'string' && s), where + ': body lines');
    assert.equal(q.choices.length, 5, where + ': needs 5 choices');
    assert.equal(new Set(q.choices).size, 5, where + ': choices must differ');
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 4, where + ': answer 0..4');
    assert.ok(Array.isArray(q.steps) && q.steps.length >= 2, where + ': at least 2 steps');
    assert.ok(typeof q.why === 'string' && q.why.length > 20, where + ': why');
    assert.ok(typeof q.trap === 'string' && q.trap.length > 10, where + ': trap');
  }
});

test('type split 8/7/8/7 and levels spread', () => {
  const count = (k, v) => QUESTIONS.filter((q) => q[k] === v).length;
  assert.deepEqual(
    { cond: count('type', 'cond'), rule: count('type', 'rule'), sched: count('type', 'sched'), truth: count('type', 'truth') },
    { cond: 8, rule: 7, sched: 8, truth: 7 },
  );
  for (const lv of [1, 2, 3]) assert.ok(count('level', lv) >= 8, 'level ' + lv + ' has fewer than 8 questions; rebalance levels');
  for (const a of [0, 1, 2, 3, 4]) assert.ok(count('answer', a) >= 4, 'answer position ' + a + ' used fewer than 4 times; reorder choices');
});

test('DAILY: 10 sets x 3, every question exactly once, types mixed', () => {
  assert.equal(DAILY.length, 10);
  const flat = DAILY.flat();
  assert.equal(flat.length, 30);
  assert.deepEqual([...flat].sort(), [...ids].sort());
  for (const set of DAILY) {
    assert.equal(set.length, 3);
    const types = new Set(set.map((id) => getQuestion(id).type));
    assert.equal(types.size, 3, 'set ' + set + ' must hold three different types');
  }
});

test('dayIndex and todaySet switch at KST midnight', () => {
  const before = new Date('2026-12-06T14:59:59.999Z'); // 23:59:59.999 KST, Dec 6
  const after = new Date('2026-12-06T15:00:00.000Z'); // 00:00 KST, Dec 7
  assert.equal(dayIndex(after) - dayIndex(before), 1);
  assert.equal(dayIndex(new Date('2026-12-06T00:00:00Z')), dayIndex(before), 'same KST day');
  assert.equal(dayIndex(new Date('1970-01-01T00:00:00+09:00')), 0);
  const a = todaySet(before), b = todaySet(after);
  assert.equal((a.set + 1) % 10, b.set);
  assert.deepEqual(a.ids, DAILY[a.set]);
  assert.deepEqual(a.questions.map((q) => q.id), a.ids);
  // fixed: same KST day always gives the same set, and 10 days cycle through all sets
  assert.deepEqual(todaySet(new Date('2026-12-06T03:00:00Z')).ids, a.ids);
  const seen = new Set();
  for (let i = 0; i < 10; i++) seen.add(todaySet(new Date(after.getTime() + i * 86400000)).set);
  assert.equal(seen.size, 10);
  // returned ids are a copy
  b.ids.push('x');
  assert.equal(DAILY[b.set].length, 3);
});

test('grade counts correct answers and perfect only at 3/3', () => {
  const set = DAILY[0].map(getQuestion);
  const all = grade(set.map((q) => ({ id: q.id, choice: q.answer })));
  assert.equal(all.correct, 3);
  assert.equal(all.perfect, true);
  const one = grade(set.map((q, i) => ({ id: q.id, choice: i === 0 ? (q.answer + 1) % 5 : q.answer })));
  assert.equal(one.correct, 2);
  assert.equal(one.perfect, false);
  assert.equal(one.results[0].correct, false);
  assert.equal(grade([{ id: set[0].id, choice: undefined }]).correct, 0);
  assert.equal(grade([]).perfect, false);
  assert.throws(() => grade([{ id: 'nope', choice: 0 }]));
});

test('firstAnswerOnly keeps the first attempt per id', () => {
  const q = getQuestion('c1');
  const attempts = [
    { id: 'c1', choice: (q.answer + 1) % 5 },
    { id: 'r2', choice: 1 },
    { id: 'c1', choice: q.answer },
  ];
  const first = firstAnswerOnly(attempts);
  assert.deepEqual(first.map((a) => a.id), ['c1', 'r2']);
  assert.equal(first[0].choice, (q.answer + 1) % 5);
  assert.equal(grade(first.filter((a) => a.id === 'c1')).correct, 0, 'a later right retry must not count');
});

test('accuracyByType', () => {
  const acc = accuracyByType([
    { id: 'c1', correct: true }, { id: 'c2', correct: false },
    { id: 'r1', correct: true }, { id: 'zz', correct: true },
  ]);
  assert.deepEqual(Object.keys(acc).sort(), Object.keys(TYPES).sort());
  assert.deepEqual([acc.cond.n, acc.cond.correct, acc.cond.rate], [2, 1, 0.5]);
  assert.deepEqual([acc.rule.n, acc.rule.rate], [1, 1]);
  assert.deepEqual([acc.sched.n, acc.sched.rate], [0, 0]);
});

test('every question has a model and exactly its answer is right', () => {
  const missing = ids.filter((id) => !MODELS[id]);
  assert.deepEqual(missing, [], 'add a brute-force model in tests/quiz-models.mjs for these ids');
  for (const q of QUESTIONS) {
    const res = MODELS[q.id](q);
    assert.equal(res.length, 5, q.id + ': model must return 5 booleans');
    const right = res.map((r, i) => (r ? i : -1)).filter((i) => i >= 0);
    assert.deepEqual(right, [q.answer], q.id + ': choices satisfied by the model ' + JSON.stringify(right) + ', data answer ' + q.answer);
  }
});

test('mutation: models follow choice text, so swapped or edited choices are caught', () => {
  const rightOf = (q) => MODELS[q.id](q).map((r, i) => (r ? i : -1)).filter((i) => i >= 0);
  for (const q of QUESTIONS) {
    // swap the answer with its neighbour in memory; answer index stays -> must no longer verify
    const j = (q.answer + 1) % 5;
    const choices = q.choices.slice();
    [choices[q.answer], choices[j]] = [choices[j], choices[q.answer]];
    const swapped = { ...q, choices };
    assert.notDeepEqual(rightOf(swapped), [q.answer], q.id + ': model ignores choice order; key verdicts by choice text');
    assert.deepEqual(rightOf(swapped), [j], q.id + ': after the swap the model should point at the moved answer');
    // reword the answer text -> the model must either throw or stop accepting it
    const edited = { ...q, choices: q.choices.map((c, i) => (i === q.answer ? c + ' (수정)' : c)) };
    let res = null;
    try { res = rightOf(edited); } catch { res = 'threw'; }
    assert.notDeepEqual(res, [q.answer], q.id + ': model accepts an edited answer text');
  }
});

test('quiz modules are pure', () => {
  const dir = new URL('../js/quiz/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const w of ['document', 'window', 'localStorage', 'fetch(']) {
      assert.ok(!src.includes(w), 'js/quiz/' + f + ' uses ' + w + '; move it to the screen file');
    }
  }
});
