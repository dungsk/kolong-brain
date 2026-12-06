// Lit cells (plan.md 2-2). Answer = sorted cell indexes; order of taps does not matter. 4x4 (hard 5x5), shown 1.5 s.
import { shuffle } from '../core.js';
import { makeSpan } from './span.js';

export const sideOf = level => (level === 'hard' ? 5 : 4);
const norm = cells => [...new Set(cells)].sort((a, b) => a - b);

export function compareCells(answer, mine) {
  const a = new Set(answer), m = new Set(mine || []);
  return { missed: answer.filter(c => !m.has(c)), wrong: [...m].filter(c => !a.has(c)).sort((x, y) => x - y) };
}

export default makeSpan({
  id: 'grid', name: '불 켜진 칸', blurb: '켜졌다 꺼진 칸을 기억해서 다시 누르기',
  start: { easy: 3, normal: 4, hard: 5 }, goal: { easy: 5, normal: 7, hard: 9 },
  maxSize: level => sideOf(level) ** 2, // the full board is the last round; clearing it ends the game
  showMs: () => 1500,
  make: (rng, k, level) => norm(shuffle([...Array(sideOf(level) ** 2).keys()], rng).slice(0, k)),
  same: (a, b) => Array.isArray(b) && norm(b).join() === a.join(),
  sample: s => [0, 1, 2].map(o => [...Array(s.size).keys()].map(i => (i + o) % (sideOf(s.level) ** 2))),
  diagnose: (r, level) => ({ ...compareCells(r.answer, r.mine), side: sideOf(level) }),
  extraView: s => ({ side: sideOf(s.level) }),
});
