// Daily quiz logic. Pure: no DOM, no storage, no network.
// Assumption (plan A2): the quiz day is the Korean calendar day (UTC+9, no DST).
import { QUESTIONS, DAILY, TYPES } from './data.js';

const KST_MS = 9 * 3600 * 1000;
const DAY_MS = 86400 * 1000;
const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export function getQuestion(id) { return BY_ID.get(id) || null; }

// Days since 1970-01-01 in KST. Same number for the whole Korean day.
export function dayIndex(date = new Date()) {
  return Math.floor((date.getTime() + KST_MS) / DAY_MS);
}

export function todaySet(date = new Date()) {
  const set = ((dayIndex(date) % DAILY.length) + DAILY.length) % DAILY.length;
  const ids = DAILY[set].slice();
  return { set, ids, questions: ids.map(getQuestion) };
}

// answers: [{ id, choice }]. A missing/invalid choice counts as wrong.
export function grade(answers) {
  const results = answers.map(({ id, choice }) => {
    const q = getQuestion(id);
    if (!q) throw new Error('unknown question id: ' + id);
    return { id, type: q.type, choice, answer: q.answer, correct: choice === q.answer };
  });
  const correct = results.filter((r) => r.correct).length;
  return { results, correct, total: results.length, perfect: results.length > 0 && correct === results.length };
}

// attempts in time order. Only the first attempt per id counts; retries are practice.
export function firstAnswerOnly(attempts) {
  const seen = new Set();
  const out = [];
  for (const a of attempts) {
    if (seen.has(a.id)) continue;
    seen.add(a.id);
    out.push(a);
  }
  return out;
}

// records: [{ id, correct }] (already first-answer-only). Every type is listed, even with n = 0.
export function accuracyByType(records) {
  const acc = {};
  for (const t of Object.keys(TYPES)) acc[t] = { name: TYPES[t], n: 0, correct: 0, rate: 0 };
  for (const r of records) {
    const q = getQuestion(r.id);
    if (!q) continue;
    const a = acc[q.type];
    a.n += 1;
    if (r.correct) a.correct += 1;
  }
  for (const a of Object.values(acc)) a.rate = a.n ? a.correct / a.n : 0;
  return acc;
}
