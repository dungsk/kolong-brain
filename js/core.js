// Pure helpers shared by every brain game: seeded random, KST dates, the practice log reducer, unlock rules, stats.
// No DOM, storage or network. Screens pass values in and save what comes back.
// Assumptions (plan.md 0): one device, one localStorage key; dates are KST (UTC+9) 'YYYY-MM-DD'.

export const LEVELS = ['easy', 'normal', 'hard'];
export const LEVEL_NAME = { easy: '쉬움', normal: '보통', hard: '어려움' };
export const MAX_RECORDS = 300;

// mulberry32: small, fast, and the same sequence in every browser for the same seed
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const randInt = (rng, n) => Math.floor(rng() * n);
export function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = randInt(rng, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// a new seed from a time value (screens use Date.now(); tests pass fixed numbers)
export const seedFrom = n => (Math.imul(Math.floor(n) ^ 0x5bd1e995, 2654435761) >>> 0) || 1;

// KST calendar
const KST = 9 * 3600 * 1000;
export const kstDate = ms => new Date(ms + KST).toISOString().slice(0, 10);
export const dayIndex = dateKey => Math.floor(Date.parse(dateKey + 'T00:00:00Z') / 86400000);

// ---- practice log ----
// save = { v, records: [rec], unlocked: { gameId: [level] }, quiz: { date: { set, answers: { id: { choice, ok, ms } } } } }
// rec  = { gameId, level, seed, opts, moves, result: 'win'|'draw'|'loss', stats, timer, date, at }
export const emptySave = () => ({ v: 1, records: [], unlocked: {}, quiz: {}, mind: {}, cases: {} });

export function parseSave(text) {
  try {
    const s = JSON.parse(text);
    if (!s || typeof s !== 'object' || !Array.isArray(s.records)) return emptySave();
    const out = { ...emptySave(), ...s };
    // games played before the drawers existed still count
    return s.mind ? out : s.records.reduce((a, r) => logMind(a, r.gameId, LEVELS.indexOf(r.level), r.result === 'win'), out);
  } catch (e) { return emptySave(); }
}

export const openLevels = (save, gameId) => {
  const won = (save.unlocked || {})[gameId] || [];
  return LEVELS.filter((lv, i) => i === 0 || won.includes(LEVELS[i - 1]));
};

// winner from the game's point of view ('me'|'ai'|'draw') -> the record's result
export const resultOf = winner => (winner === 'me' ? 'win' : winner === 'draw' ? 'draw' : 'loss');

export function addRecord(save, rec) {
  const records = [...save.records, rec].slice(-MAX_RECORDS);
  let unlocked = save.unlocked || {};
  if (rec.result === 'win') {
    const have = unlocked[rec.gameId] || [];
    if (!have.includes(rec.level)) unlocked = { ...unlocked, [rec.gameId]: [...have, rec.level] };
  }
  return { ...save, records, unlocked };
}

// reward ids (bones.js pays each id once)
export const winRewardId = date => 'brain:win:' + date;
export const quizRewardId = date => 'brain:quiz:' + date;
export const REWARD = 10;

// quiz: only the first answer counts. Returns the same save when the question was already answered.
export function answerQuiz(save, date, set, id, choice, ok, ms) {
  const day = (save.quiz || {})[date] || { set, answers: {} };
  if (day.answers[id]) return save;
  const next = { ...day, answers: { ...day.answers, [id]: { choice, ok: !!ok, ms: Math.round(ms) } } };
  return { ...save, quiz: { ...save.quiz, [date]: next } };
}
export const quizPerfect = (save, date, ids) => {
  const day = (save.quiz || {})[date];
  // the day's set is exactly 3 different questions; fewer or repeated ids must not count as 3/3
  return !!day && ids.length === 3 && new Set(ids).size === 3 && ids.every(id => day.answers[id] && day.answers[id].ok);
};

// ---- stats ----
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const mean = xs => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);

// games: registry list. Per game and level: W/D/L and win rate, kept apart for timer games.
export function gameStats(save, games) {
  return games.map(g => {
    const recs = save.records.filter(r => r.gameId === g.id);
    const rows = [];
    for (const level of g.levels) for (const timer of [false, true]) {
      const rs = recs.filter(r => r.level === level && !!r.timer === timer);
      if (!rs.length && timer) continue;
      const w = rs.filter(r => r.result === 'win').length, d = rs.filter(r => r.result === 'draw').length;
      rows.push({ level, timer, n: rs.length, win: w, draw: d, loss: rs.length - w - d, rate: pct(w, rs.length) });
    }
    const out = { id: g.id, name: g.name, n: recs.length, rows };
    if (g.id === 'baseball') {
      const tries = recs.filter(r => r.stats && r.stats.solved).map(r => r.stats.turns);
      out.tries = { all: mean(tries), last10: mean(tries.slice(-10)), n: tries.length };
    }
    if (g.players.length === 1) {
      const st = recs.map(r => r.stats || {});
      out.memory = {
        best: st.reduce((m, s) => Math.max(m, s.best || 0), 0),
        accuracy: pct(st.reduce((a, s) => a + (s.correct || 0), 0), st.reduce((a, s) => a + (s.total || 0), 0)),
        trend: st.slice(-10).map(s => s.best || 0),
      };
    }
    return out;
  });
}

// items: quiz questions ({ id, type }). Accuracy and mean time of first answers, by type.
export function quizStats(save, items) {
  const byId = Object.fromEntries(items.map(q => [q.id, q]));
  const acc = {};
  for (const day of Object.values(save.quiz || {})) for (const [id, a] of Object.entries(day.answers)) {
    const t = byId[id] ? byId[id].type : '기타';
    const r = acc[t] || (acc[t] = { type: t, n: 0, ok: 0, ms: [] });
    r.n++; if (a.ok) r.ok++; r.ms.push(a.ms);
  }
  return Object.values(acc).map(r => ({ type: r.type, n: r.n, rate: pct(r.ok, r.n), secs: mean(r.ms.map(m => m / 1000)) }));
}

// ---- the three drawers ----
// save.mind = { gameId: { w: [wins at each level], n, last: [1, 0, ...] } }, save.cases = { date: { parts: { 기억: [2, 2], ... }, secs, win } }
export function logMind(save, id, lv, win) {
  const g = save.mind[id] || { w: [], n: 0, last: [] }, w = [...g.w];
  if (win) w[lv] = (w[lv] || 0) + 1;
  return { ...save, mind: { ...save.mind, [id]: { w: Array.from(w, x => x || 0), n: g.n + 1, last: [...g.last, win ? 1 : 0].slice(-10) } } };
}
/** The first try of the day is the one that counts. */
export const logCase = (save, date, rec) => (save.cases[date] ? save : { ...save, cases: Object.fromEntries([...Object.entries(save.cases), [date, rec]].slice(-90)) });
export function streak(save, date) { let n = 0; for (let t = Date.parse(date + 'T00:00:00Z') - (save.cases[date] ? 0 : 864e5); save.cases[new Date(t).toISOString().slice(0, 10)]; t -= 864e5) n++; return n; }
/** A win is worth its level (1, 2, 3), five times at most for each level, so one easy game cannot carry a drawer. */
export const points = (save, ids, part) => ids.reduce((sum, id) => sum + (save.mind[id]?.w || []).reduce((a, n, lv) => a + Math.min(n, 5) * Math.min(lv + 1, 3), 0), 0)
  + Object.values(save.cases).filter(c => c.parts?.[part] && c.parts[part][0] === c.parts[part][1]).length;
const STEPS = [0, 2, 5, 9, 14, 20, 28, 38, 50, 65, 85, 110], RANKS = ['9급', '8급', '7급', '6급', '5급', '4급', '3급', '2급', '1급', '초단', '2단', '3단'];
export function rank(pts) { let i = 0; while (STEPS[i + 1] <= pts) i++; return { i, name: RANKS[i], next: RANKS[i + 1] || null, left: STEPS[i + 1] ? STEPS[i + 1] - pts : 0, part: STEPS[i + 1] ? (pts - STEPS[i]) / (STEPS[i + 1] - STEPS[i]) : 1 }; }

// replay a record: same seed + moves -> same final state
export function replay(game, rec) {
  let s = game.init(rec.seed, { ...(rec.opts || {}), level: rec.level });
  for (const m of rec.moves) s = game.apply(s, m);
  return s;
}
