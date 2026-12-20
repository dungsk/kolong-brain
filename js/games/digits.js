// Digit span (plan.md 2-2). Answer = string of N digits; shown N x 0.8 s (hard 0.6 s per digit).
import { randInt } from '../core.js';
import { makeSpan } from './span.js';

// where a wrong answer first breaks: front / middle / back third of the string
export function whereWrong(answer, mine) {
  const s = String(mine || '');
  const bad = [...answer].map((d, i) => (s[i] === d ? -1 : i)).filter(i => i >= 0);
  const third = i => (i < answer.length / 3 ? 'front' : i < (2 * answer.length) / 3 ? 'middle' : 'back');
  return { bad, first: bad.length ? third(bad[0]) : null, parts: [...new Set(bad.map(third))] };
}

export default makeSpan({
  id: 'digits', name: '숫자 기억', blurb: '잠깐 보인 숫자 다시 대기',
  want: (a, level) => (level === 'hard' ? [...a].reverse().join('') : a), // backwards keeps the digits working, not just stored
  start: { easy: 4, normal: 5, hard: 4 }, goal: { easy: 6, normal: 8, hard: 7 },
  maxSize: () => 16, // a cap well past every goal (stated in the rules text and plan.md 2-2)
  showMs: (level, n) => n * (level === 'hard' ? 600 : 800),
  make(rng, n) { // no digit right after itself, so a run never hides the length
    let out = '';
    while (out.length < n) { const d = String(randInt(rng, 10)); if (d !== out.slice(-1)) out += d; }
    return out;
  },
  same: (a, b) => typeof b === 'string' && a === b,
  sample: s => Array.from({ length: 10 }, (_, d) => String(d).repeat(s.size)),
  diagnose: (r) => whereWrong(r.answer, r.mine),
});
