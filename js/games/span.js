// Shared round loop of the two memory games (plan.md 2-2). Pure; the screen times the "show" phase, rules never see time.
// Round: show -> (screen waits) -> apply 'seen' -> recall -> apply answer. Right: size + 1. Wrong: same size again;
// two misses in a row end the game. Win = best size reached the level goal ('ai' means Korong wins).
import { mulberry32 } from '../core.js';

export function makeSpan(cfg) {
  // cfg: { id, name, blurb, start: {level: n}, goal: {level: n}, maxSize(level), make(rng, size, level), same(a, b), sample(state), showMs(level, size), want(answer, level)? }  want: the answer to give, when it is not what was shown
  const target = (s, round, size) => cfg.make(mulberry32((s.seed + Math.imul(round + 1, 1000003)) >>> 0), size, s.level);
  const want = s => (cfg.want ? cfg.want(s.answer, s.level) : s.answer);
  const winnerOf = s => (!s.over ? null : s.best >= cfg.goal[s.level] ? 'me' : 'ai');
  return {
    id: cfg.id, name: cfg.name, blurb: cfg.blurb, players: ['me'], levels: ['easy', 'normal', 'hard'],
    init(seed, opts = {}) {
      const level = opts.level || 'easy', size = cfg.start[level];
      const s = { seed, level, size, phase: 'show', fails: 0, best: 0, rounds: [], over: false };
      return { ...s, answer: target(s, 0, size) };
    },
    toMove: s => (s.over ? [] : ['me']),
    // the recall answer space is huge, so this returns a fixed sample of well-formed answers; apply accepts any
    legalMoves: s => (s.over ? [] : s.phase === 'show' ? ['seen'] : cfg.sample(s)),
    apply(s, moves) {
      if (s.over) return s;
      const m = moves.me;
      if (s.phase === 'show') return m === 'seen' ? { ...s, phase: 'recall' } : s;
      const ok = cfg.same(want(s), m, s.level);
      const rounds = [...s.rounds, { size: s.size, answer: want(s), mine: m, ok }];
      const best = ok ? Math.max(s.best, s.size) : s.best;
      const fails = ok ? 0 : s.fails + 1;
      const size = ok ? s.size + 1 : s.size;
      const over = fails >= 2 || size > cfg.maxSize(s.level);
      const next = { ...s, rounds, best, fails, size, phase: 'show', over };
      return over ? { ...next, answer: null } : { ...next, answer: target(next, rounds.length, size) };
    },
    view: s => ({
      level: s.level, phase: s.phase, size: s.size, best: s.best, goal: cfg.goal[s.level], fails: s.fails,
      show: s.phase === 'show' && !s.over ? s.answer : null, showMs: cfg.showMs(s.level, s.size),
      rounds: s.rounds, over: s.over, winner: winnerOf(s), ...(cfg.extraView ? cfg.extraView(s) : {}),
    }),
    right: want, // what a perfect player answers
    isOver: s => s.over,
    winner: winnerOf,
    review(s) {
      const miss = s.rounds.find(r => !r.ok);
      const moments = miss ? [{ turn: s.rounds.indexOf(miss) + 1, mine: miss.mine, best: miss.answer, loss: 1, note: cfg.diagnose(miss, s.level) }] : [];
      return { moments, summary: { best: s.best, goal: cfg.goal[s.level], rounds: s.rounds.length } };
    },
    stats: s => ({ turns: s.rounds.length, best: s.best, correct: s.rounds.filter(r => r.ok).length, total: s.rounds.length }),
  };
}
