// Number baseball (plan.md 1). Pure: no DOM, storage or network; randomness only from the rng passed in.
// Codes are 3-char strings of distinct digits 1-9 (504 codes). Both players guess at the same time each turn.
// A guess of null means "no question this turn" (the timer ran out).
import { mulberry32, randInt } from '../core.js';

export const CODES = [];
for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) for (let c = 1; c <= 9; c++)
  if (a !== b && b !== c && a !== c) CODES.push(`${a}${b}${c}`);
export const MAX_TURNS = 12;
const FIRST = '123'; // fixed opening for hard: every first guess splits 504 codes the same way up to relabeling

export function judge(secret, guess) {
  let s = 0, b = 0;
  for (let i = 0; i < 3; i++) {
    if (guess[i] === secret[i]) s++;
    else if (secret.includes(guess[i])) b++;
  }
  return { s, b };
}
export const isCode = g => typeof g === 'string' && /^[1-9]{3}$/.test(g) && new Set(g).size === 3;
const fits = (code, clues) => clues.every(c => { const r = judge(code, c.guess); return r.s === c.s && r.b === c.b; });
export const candidates = clues => CODES.filter(code => fits(code, clues));

// expected number of codes left after asking `guess` when the secret is uniform over `cands`
export function expectedLeft(guess, cands) {
  const parts = new Map();
  for (const c of cands) { const r = judge(c, guess), k = r.s * 4 + r.b; parts.set(k, (parts.get(k) || 0) + 1); }
  let sum = 0; for (const n of parts.values()) sum += n * n;
  return sum / cands.length;
}
// every guess ranked by expected codes left; ties: a possible answer first, then dictionary order
export function rankGuesses(cands) {
  const inC = new Set(cands);
  return CODES.map(g => ({ move: g, value: expectedLeft(g, cands), hit: inC.has(g) }))
    .sort((x, y) => x.value - y.value || (y.hit - x.hit) || (x.move < y.move ? -1 : 1));
}
const hardCache = new Map(); // the hard AI is deterministic, so its choice per clue list is memoized
function hardPick(clues) {
  if (!clues.length) return { move: FIRST, top: [{ move: FIRST, value: expectedLeft(FIRST, CODES) }], left: 504 };
  const key = clues.map(c => c.guess + c.s + c.b).join('|');
  if (!hardCache.has(key)) {
    const cands = candidates(clues);
    const ranked = cands.length <= 2 ? cands.map(c => ({ move: c, value: expectedLeft(c, cands) })) : rankGuesses(cands);
    hardCache.set(key, { move: ranked[0].move, top: ranked.slice(0, 5).map(({ move, value }) => ({ move, value })), left: cands.length });
  }
  return hardCache.get(key);
}

function cluesOf(history, who) {
  return history.filter(h => h[who] != null).map(h => ({ guess: h[who], ...h.res[who] }));
}

// "any number" on the setup screen: its own stream off the game seed, so the same seed and clicks give the same codes
export const randomCodes = seed => { const rng = mulberry32((seed ^ 0x85ebca6b) >>> 0); return () => CODES[randInt(rng, CODES.length)]; };

export default {
  id: 'baseball', name: '숫자 야구', blurb: '세 자리 숫자를 먼저 맞히는 추리 대결',
  players: ['me', 'ai'], levels: ['easy', 'normal', 'hard'],
  randomCodes,

  init(seed, opts = {}) {
    const rng = mulberry32(seed);
    const pick = () => CODES[randInt(rng, CODES.length)];
    const ai = pick(), mine = isCode(opts.mySecret) ? opts.mySecret : pick();
    return { seed, secret: { me: mine, ai }, history: [], winner: null };
  },
  toMove: s => (s.winner ? [] : ['me', 'ai']),
  legalMoves: (s, p) => (s.winner ? [] : CODES),
  apply(s, moves) {
    if (s.winner) return s;
    const g = { me: isCode(moves.me) ? moves.me : null, ai: isCode(moves.ai) ? moves.ai : null };
    // me guesses the ai's secret and vice versa
    const res = { me: g.me ? judge(s.secret.ai, g.me) : null, ai: g.ai ? judge(s.secret.me, g.ai) : null };
    const history = [...s.history, { ...g, res }];
    const hitMe = res.me && res.me.s === 3, hitAi = res.ai && res.ai.s === 3;
    const winner = hitMe && hitAi ? 'draw' : hitMe ? 'me' : hitAi ? 'ai' : history.length >= MAX_TURNS ? 'draw' : null;
    return { ...s, history, winner };
  },
  view(s, p) {
    const o = p === 'me' ? 'ai' : 'me';
    return {
      turn: s.history.length, maxTurns: MAX_TURNS, mySecret: s.secret[p],
      mine: s.history.map(h => ({ guess: h[p], res: h.res[p] })),
      theirs: s.history.map(h => ({ guess: h[o], res: h.res[o] })),
      over: !!s.winner, winner: s.winner, theirSecret: s.winner ? s.secret[o] : null,
    };
  },
  isOver: s => !!s.winner,
  winner: s => s.winner,

  aiMove(view, level, rng) {
    const clues = view.mine.filter(m => m.guess).map(m => ({ guess: m.guess, ...m.res }));
    if (level === 'hard') {
      const h = hardPick(clues);
      return { move: h.move, why: { candidates: h.top, note: `남은 후보 ${h.left}개 중 기대 남은 수가 가장 작은 질문` } };
    }
    const use = level === 'easy' ? clues.slice(-2) : clues;
    const cands = candidates(use);
    const move = cands[randInt(rng, cands.length)];
    return { move, why: { candidates: [{ move, value: cands.length }], note: `${level === 'easy' ? '최근 단서 2개' : '모든 단서'}와 맞는 ${cands.length}개 중 무작위` } };
  },

  // my questions one by one: codes left after, the best expected left at that point, contradictions
  review(s) {
    const moments = [];
    const clues = [];
    s.history.forEach((h, i) => {
      if (!h.me) { moments.push({ turn: i + 1, mine: null, best: null, loss: 0, note: 'skip', left: candidates(clues).length }); return; }
      const before = candidates(clues);
      const best = before.length <= 2 ? { move: before[0], value: expectedLeft(before[0], before) } : rankGuesses(before)[0];
      const mineExp = expectedLeft(h.me, before);
      const contradicts = !before.includes(h.me);
      clues.push({ guess: h.me, ...h.res.me });
      const after = candidates(clues).length;
      moments.push({ turn: i + 1, mine: h.me, best: best.move, loss: Math.round((mineExp - best.value) * 10) / 10,
        before: before.length, left: after, mineExp: Math.round(mineExp * 10) / 10, bestExp: Math.round(best.value * 10) / 10,
        note: contradicts ? 'contradiction' : 'ok', res: h.res.me });
    });
    const forks = moments.filter(m => m.mine && (m.loss > 0.05 || m.note === 'contradiction'))
      .sort((a, b) => b.loss - a.loss).slice(0, 2).map(m => m.turn);
    return { moments, summary: { forks, turns: s.history.length } };
  },
  stats(s) {
    const i = s.history.findIndex(h => h.res.me && h.res.me.s === 3);
    return { turns: i >= 0 ? i + 1 : s.history.length, solved: i >= 0 };
  },
};
