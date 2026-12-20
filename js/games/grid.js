// Lit windows (plan.md 2-2). Answer = cell indexes, sorted on easy and normal; on hard (5x5) they light one by one and the order counts.
import { shuffle } from '../core.js';
import { makeSpan } from './span.js';

export const sideOf = level => (level === 'hard' ? 5 : 4);
const norm = cells => [...new Set(cells)].sort((a, b) => a - b);

export function compareCells(answer, mine) {
  const a = new Set(answer), m = new Set(mine || []);
  return { missed: answer.filter(c => !m.has(c)), wrong: [...m].filter(c => !a.has(c)).sort((x, y) => x - y) };
}

export default makeSpan({
  id: 'grid', name: '불 켜진 창문', blurb: '누구 집에 불이 켜졌더라',
  start: { easy: 3, normal: 4, hard: 3 }, goal: { easy: 5, normal: 7, hard: 6 },
  maxSize: level => sideOf(level) ** 2, // the full board is the last round; clearing it ends the game
  showMs: (level, n) => (level === 'hard' ? n * 700 + 500 : 1500),
  make: (rng, k, level) => { const l = shuffle([...Array(sideOf(level) ** 2).keys()], rng).slice(0, k); return level === 'hard' ? l : norm(l); },
  same: (a, b, level) => Array.isArray(b) && (level === 'hard' ? b : norm(b)).join() === a.join(),
  sample: s => [0, 1, 2].map(o => [...Array(s.size).keys()].map(i => (i + o) % (sideOf(s.level) ** 2))),
  diagnose: (r, level) => ({ ...compareCells(r.answer, r.mine), side: sideOf(level) }),
  extraView: s => ({ side: sideOf(s.level) }),
});
